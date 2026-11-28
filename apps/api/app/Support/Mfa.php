<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class Mfa
{
    /** Accepts an authenticator code or an unused recovery code, and burns it. */
    public static function consume(User $user, string $input): bool
    {
        return DB::transaction(function () use ($user, $input): bool {
            // Locked so two parallel requests cannot spend the same code.
            $current = User::query()->lockForUpdate()->findOrFail($user->id);
            if (! $current->hasMfa()) {
                return false;
            }

            if (preg_match('/^\d{6}$/', $input)) {
                $step = Totp::match($current->mfa_secret, $input, $current->mfa_last_step);
                if ($step === null) {
                    return false;
                }
                $current->forceFill(['mfa_last_step' => $step])->save();

                return true;
            }

            $codes = $current->mfa_recovery_codes ?? [];
            foreach ($codes as $index => $hash) {
                if (Hash::check(Str::lower($input), $hash)) {
                    unset($codes[$index]);
                    $current->forceFill(['mfa_recovery_codes' => array_values($codes)])->save();

                    return true;
                }
            }

            return false;
        });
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
