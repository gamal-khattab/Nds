<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class Mfa
{
    /** Failed attempts allowed per account: 10 in 15 minutes and 30 in a day. */
    private const LIMITS = ['mfa-failures:' => [10, 900], 'mfa-failures-day:' => [30, 86400]];

    /** Accepts an authenticator code or an unused recovery code, and burns it. */
    public static function attempt(User $user, string $input): bool
    {
        return DB::transaction(function () use ($user, $input): bool {
            // The row lock serializes attempts, so parallel requests cannot exceed the limits or reuse a code.
            $current = User::query()->lockForUpdate()->findOrFail($user->id);
            foreach (self::LIMITS as $key => [$maximum]) {
                abort_if(RateLimiter::tooManyAttempts($key.$user->id, $maximum), 429, 'Too many verification attempts. Try again later.');
            }

            $accepted = $current->hasMfa() && self::consume($current, $input);
            foreach (self::LIMITS as $key => [, $seconds]) {
                if (! $accepted) {
                    RateLimiter::hit($key.$user->id, $seconds);
                }
            }
            if ($accepted) {
                RateLimiter::clear('mfa-failures:'.$user->id);
            }

            return $accepted;
        });
    }

    private static function consume(User $current, string $input): bool
    {
        if (preg_match('/^\d{6}$/', $input)) {
            $step = Totp::match($current->mfa_secret, $input, $current->mfa_last_step);
            if ($step === null) {
                return false;
            }
            $current->forceFill(['mfa_last_step' => $step])->save();

            return true;
        }

        $input = Str::lower($input);
        if (! preg_match('/^[0-9a-f]{10}-[0-9a-f]{10}$/', $input)) {
            return false;
        }

        $codes = $current->mfa_recovery_codes ?? [];
        foreach ($codes as $index => $hash) {
            if (Hash::check($input, $hash)) {
                unset($codes[$index]);
                $current->forceFill(['mfa_recovery_codes' => array_values($codes)])->save();

                return true;
            }
        }

        return false;
    }

    /** @return array{0: list<string>, 1: list<string>} Plain codes to show once, and their hashes. */
    public static function recoveryCodes(): array
    {
        $codes = [];
        for ($i = 0; $i < 8; $i++) {
            $codes[] = bin2hex(random_bytes(5)).'-'.bin2hex(random_bytes(5));
        }

        return [$codes, array_map(fn (string $code) => Hash::make($code), $codes)];
    }
}
