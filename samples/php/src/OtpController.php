<?php
declare(strict_types=1);

namespace App;

use CoolApp\Otp\ApiException;
use CoolApp\Otp\Client;

/**
 * Passwordless sign-in with CoolApp OTP.
 *
 * POST /otp/start {"phone":"012345678"} -> sends a code in CoolApp
 * POST /otp/check {"code":"000000"}     -> signs the person in when approved
 *
 * The verification ID never leaves the server: it lives in $_SESSION, bound to one
 * phone number and one purpose, and is consumed once. PHP's default session handler
 * locks the session for each request, so two checks can't run at the same time.
 */
final class OtpController
{
    public function __construct(private readonly Client $otp)
    {
    }

    public function start(array $body): array
    {
        $phone = Phones::toE164((string) ($body['phone'] ?? ''));
        if ($phone === null) {
            return [400, ['error' => 'invalid_phone']];
        }

        // Reuse the request key when the same number is retried, so a network retry
        // never sends a second code. Save it before sending.
        $old = $_SESSION['otp'] ?? null;
        $requestKey = ($old['phone'] ?? null) === $phone ? $old['request_key'] : bin2hex(random_bytes(16));
        $_SESSION['otp'] = ['id' => null, 'phone' => $phone, 'purpose' => 'sign_in', 'request_key' => $requestKey];

        try {
            $v = $this->otp->sendOtp($phone, $requestKey);
        } catch (ApiException $e) {
            // Don't pass $e->response to the browser or your logs: it can hold personal data.
            return $e->getCode() === 429 ? [429, ['error' => 'too_many_codes']] : [502, ['error' => 'otp_unavailable']];
        } catch (\RuntimeException | \UnexpectedValueException $e) {
            return [502, ['error' => 'otp_unavailable']];
        }

        if ($v['status'] !== 'pending') {
            unset($_SESSION['otp']);
            return [422, ['error' => 'cannot_send']]; // e.g. the number is not on CoolApp
        }
        $_SESSION['otp']['id'] = $v['id'];
        return [200, ['to' => Phones::mask($phone), 'expiresAt' => $v['expires_at'] ?? null]];
    }

    public function check(array $body): array
    {
        $code = trim((string) ($body['code'] ?? '')); // keep it a string: "012345"
        if (!preg_match('/\A[0-9]{6}\z/', $code)) {
            return [400, ['error' => 'invalid_code']];
        }
        $challenge = $_SESSION['otp'] ?? null;
        if (!is_array($challenge) || $challenge['id'] === null) {
            return [409, ['error' => 'start_again']];
        }

        try {
            $r = $this->otp->verifyOtp($challenge['id'], $code);
        } catch (\Throwable $e) {
            // After an unclear failure, don't retry the same ID: ask for a new code.
            unset($_SESSION['otp']);
            return [502, ['error' => 'start_again']];
        }

        switch ($r['status']) {
            case 'approved':
                unset($_SESSION['otp']);         // consume once
                session_regenerate_id(true);     // new session ID after sign-in
                $_SESSION['user_phone'] = $challenge['phone'];
                return [200, ['status' => 'approved']];
            case 'pending':
                return [200, ['status' => 'pending', 'attemptsLeft' => $r['attempts_left'] ?? 0]];
            default: // expired, failed, canceled, max_attempts_reached
                unset($_SESSION['otp']);
                return [200, ['status' => $r['status']]];
        }
    }
}
