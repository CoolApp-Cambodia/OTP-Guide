<?php

// app/Http/Controllers/OtpController.php
//
// 1. composer require coolapp/otp-php-sdk
// 2. config/services.php:
//      'coolapp_otp' => [
//          'key_id' => env('COOLAPP_KEY_ID'),
//          'secret' => env('COOLAPP_SECRET'),
//          'url'    => env('COOLAPP_URL', 'https://otp.coolapp.com.kh'),
//      ],
// 3. app/Providers/AppServiceProvider.php, in register():
//      $this->app->singleton(\CoolApp\Otp\Client::class, fn () => new \CoolApp\Otp\Client(
//          config('services.coolapp_otp.key_id'),
//          config('services.coolapp_otp.secret'),
//          config('services.coolapp_otp.url'),
//      ));
// 4. routes/web.php:
//      Route::post('/otp/start', [OtpController::class, 'start'])->middleware('throttle:5,1');
//      Route::post('/otp/check', [OtpController::class, 'check'])->middleware('throttle:10,1');

namespace App\Http\Controllers;

use App\Models\User;
use CoolApp\Otp\ApiException;
use CoolApp\Otp\Client;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class OtpController extends Controller
{
    public function __construct(private readonly Client $otp)
    {
    }

    public function start(Request $request): JsonResponse
    {
        $phone = self::toE164((string) $request->input('phone'));
        if ($phone === null) {
            return response()->json(['error' => 'invalid_phone'], 422);
        }

        $old = $request->session()->get('otp');
        $requestKey = ($old['phone'] ?? null) === $phone ? $old['request_key'] : (string) Str::uuid();
        $request->session()->put('otp', ['id' => null, 'phone' => $phone, 'purpose' => 'sign_in', 'request_key' => $requestKey]);
        $request->session()->save(); // persist the request key before sending

        try {
            $v = $this->otp->sendOtp($phone, $requestKey);
        } catch (ApiException $e) {
            report($e->getMessage()); // the message has the HTTP status only; never log $e->response
            return response()->json(['error' => $e->getCode() === 429 ? 'too_many_codes' : 'otp_unavailable'], $e->getCode() === 429 ? 429 : 502);
        } catch (\RuntimeException | \UnexpectedValueException) {
            return response()->json(['error' => 'otp_unavailable'], 502);
        }

        if ($v['status'] !== 'pending') {
            $request->session()->forget('otp');
            return response()->json(['error' => 'cannot_send'], 422);
        }
        $request->session()->put('otp.id', $v['id']);

        return response()->json(['to' => self::mask($phone), 'expiresAt' => $v['expires_at'] ?? null]);
    }

    public function check(Request $request): JsonResponse
    {
        $code = trim((string) $request->input('code'));
        if (!preg_match('/\A[0-9]{6}\z/', $code)) {
            return response()->json(['error' => 'invalid_code'], 422);
        }
        $challenge = $request->session()->get('otp');
        if (!is_array($challenge) || $challenge['id'] === null) {
            return response()->json(['error' => 'start_again'], 409);
        }

        // Laravel sessions are not locked by default: take a lock so two checks for
        // the same ID can't run at the same time.
        $lock = Cache::lock('otp-check:' . $challenge['id'], 20);
        if (!$lock->get()) {
            return response()->json(['error' => 'busy'], 409);
        }
        try {
            try {
                $r = $this->otp->verifyOtp($challenge['id'], $code);
            } catch (\Throwable) {
                $request->session()->forget('otp');
                return response()->json(['error' => 'start_again'], 502);
            }

            if ($r['status'] === 'approved') {
                $request->session()->forget('otp');
                // An approved ID stays approved, so consume it exactly once across requests.
                if (!Cache::add('otp-used:' . $challenge['id'], true, now()->addHour())) {
                    return response()->json(['error' => 'start_again'], 409);
                }
                $user = User::firstOrCreate(['phone' => $challenge['phone']]);
                Auth::login($user);
                $request->session()->regenerate();
                return response()->json(['status' => 'approved']);
            }
            if ($r['status'] === 'pending') {
                return response()->json(['status' => 'pending', 'attemptsLeft' => $r['attempts_left'] ?? 0]);
            }
            $request->session()->forget('otp'); // expired, failed, canceled, max_attempts_reached
            return response()->json(['status' => $r['status']]);
        } finally {
            $lock->release();
        }
    }

    private static function toE164(string $input): ?string
    {
        $s = preg_replace('/[\s().-]/', '', $input) ?? '';
        if (str_starts_with($s, '00')) {
            $s = '+' . substr($s, 2);
        }
        if (str_starts_with($s, '0')) {
            $s = '+855' . substr($s, 1);
        }
        return preg_match('/\A\+[1-9][0-9]{7,14}\z/', $s) ? $s : null;
    }

    private static function mask(string $e164): string
    {
        return substr($e164, 0, 4) . ' ' . substr($e164, 4, 2) . ' *** ' . substr($e164, -3);
    }
}
