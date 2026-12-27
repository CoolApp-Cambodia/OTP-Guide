package com.example.otp;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.io.Serializable;
import java.util.Map;
import java.util.UUID;
import kh.com.coolapp.otp.ApiException;
import kh.com.coolapp.otp.Client;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.WebUtils;

/**
 * Passwordless sign-in with CoolApp OTP.
 *
 * POST /otp/start {"phone":"012345678"}  -> sends a code in CoolApp
 * POST /otp/check {"code":"000000"}      -> signs the person in when approved
 *
 * The verification ID never leaves the server: it lives in the session, bound to
 * one phone number and one purpose, and is consumed once.
 */
@RestController
@RequestMapping("/otp")
public class OtpController {
  private static final String CHALLENGE = "otp.challenge";

  /** What the server remembers between the two calls. */
  record Challenge(String verificationId, String phone, String purpose, String requestKey)
      implements Serializable {}

  record StartRequest(String phone) {}
  record CheckRequest(String code) {}

  private final Client otp;

  public OtpController(Client otp) {
    this.otp = otp;
  }

  @PostMapping("/start")
  public ResponseEntity<Map<String, Object>> start(@RequestBody StartRequest body, HttpSession session)
      throws InterruptedException {
    String phone = Phones.toE164(body.phone());
    if (phone == null) return error(400, "invalid_phone");

    synchronized (WebUtils.getSessionMutex(session)) {
      // Reuse the request key when the same number is retried, so a network retry
      // never sends a second code. A different number gets a fresh key.
      Challenge old = (Challenge) session.getAttribute(CHALLENGE);
      String requestKey = old != null && old.phone().equals(phone) ? old.requestKey() : UUID.randomUUID().toString();
      session.setAttribute(CHALLENGE, new Challenge(null, phone, "sign_in", requestKey));

      try {
        var v = otp.sendOtp(phone, requestKey);
        if (!"pending".equals(v.status())) {
          session.removeAttribute(CHALLENGE);
          return error(422, "cannot_send"); // e.g. the number is not on CoolApp
        }
        session.setAttribute(CHALLENGE, new Challenge(v.id(), phone, "sign_in", requestKey));
        return ResponseEntity.ok(Map.of("to", Phones.mask(phone), "expiresAt", v.expiresAt()));
      } catch (ApiException e) {
        // Don't pass the response body to the browser or your logs: it can hold personal data.
        return error(e.statusCode() == 429 ? 429 : 502, e.statusCode() == 429 ? "too_many_codes" : "otp_unavailable");
      } catch (IOException e) {
        return error(502, "otp_unavailable");
      }
    }
  }

  @PostMapping("/check")
  public ResponseEntity<Map<String, Object>> check(@RequestBody CheckRequest body, HttpSession session,
                                                   HttpServletRequest request) throws InterruptedException {
    String code = body.code() == null ? "" : body.code().trim();
    if (!code.matches("[0-9]{6}")) return error(400, "invalid_code");

    // One check at a time per session, so an approval is consumed exactly once.
    synchronized (WebUtils.getSessionMutex(session)) {
      Challenge c = (Challenge) session.getAttribute(CHALLENGE);
      if (c == null || c.verificationId() == null) return error(409, "start_again");

      Client.CheckResult r;
      try {
        r = otp.verifyOtp(c.verificationId(), code);
      } catch (IOException e) {
        // After an unclear failure, don't retry the same ID: ask for a new code.
        session.removeAttribute(CHALLENGE);
        return error(502, "start_again");
      }

      switch (r.status()) {
        case "approved" -> {
          session.removeAttribute(CHALLENGE);  // consume once
          request.changeSessionId();           // new session ID after sign-in
          session.setAttribute("user.phone", c.phone());
          return ResponseEntity.ok(Map.of("status", "approved"));
        }
        case "pending" -> {
          return ResponseEntity.ok(Map.of("status", "pending",
              "attemptsLeft", r.attemptsLeft() == null ? 0 : r.attemptsLeft()));
        }
        default -> { // expired, failed, canceled, max_attempts_reached
          session.removeAttribute(CHALLENGE);
          return ResponseEntity.ok(Map.of("status", r.status()));
        }
      }
    }
  }

  private static ResponseEntity<Map<String, Object>> error(int status, String code) {
    return ResponseEntity.status(status).body(Map.of("error", code));
  }
}
