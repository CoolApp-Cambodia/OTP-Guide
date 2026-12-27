package com.example.otp;

/** Phone helpers for Cambodian numbers. Adapt to the countries you serve. */
final class Phones {
  private Phones() {}

  /** "012 345 678" or "+855 12 345 678" -> "+85512345678"; null if it doesn't look valid. */
  static String toE164(String input) {
    if (input == null) return null;
    String s = input.replaceAll("[\\s().-]", "");
    if (s.startsWith("00")) s = "+" + s.substring(2);
    if (s.startsWith("0")) s = "+855" + s.substring(1); // a leading 0 means Cambodia
    return s.matches("\\+[1-9][0-9]{7,14}") ? s : null;
  }

  /** "+85512345678" -> "+855 12 *** 678", safe to show on screen. */
  static String mask(String e164) {
    if (!e164.startsWith("+855") || e164.length() < 11) {
      return e164.substring(0, 4) + " *** " + e164.substring(e164.length() - 3);
    }
    String local = e164.substring(4);
    return "+855 " + local.substring(0, 2) + " *** " + local.substring(local.length() - 3);
  }
}
