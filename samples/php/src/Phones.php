<?php
declare(strict_types=1);

namespace App;

/** Phone helpers for Cambodian numbers. Adapt to the countries you serve. */
final class Phones
{
    /** "012 345 678" or "+855 12 345 678" -> "+85512345678"; null if it doesn't look valid. */
    public static function toE164(string $input): ?string
    {
        $s = preg_replace('/[\s().-]/', '', $input) ?? '';
        if (str_starts_with($s, '00')) {
            $s = '+' . substr($s, 2);
        }
        if (str_starts_with($s, '0')) {
            $s = '+855' . substr($s, 1); // a leading 0 means Cambodia
        }
        return preg_match('/\A\+[1-9][0-9]{7,14}\z/', $s) ? $s : null;
    }

    /** "+85512345678" -> "+855 12 *** 678", safe to show on screen. */
    public static function mask(string $e164): string
    {
        if (!str_starts_with($e164, '+855')) {
            return substr($e164, 0, 4) . ' *** ' . substr($e164, -3);
        }
        $local = substr($e164, 4);
        return '+855 ' . substr($local, 0, 2) . ' *** ' . substr($local, -3);
    }
}
