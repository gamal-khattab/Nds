<?php

namespace App\Console\Commands;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Console\Command;

class ResetMfa extends Command
{
    protected $signature = 'nds:reset-mfa {email}';

    protected $description = 'Turn off two-step verification for a locked-out account. Run from a trusted terminal.';

    public function handle(): int
    {
        $user = User::query()->where('email', mb_strtolower((string) $this->argument('email')))->first();
        if (! $user) {
            $this->error('No account uses this email address.');

            return self::FAILURE;
        }

        $user->clearMfa();
        $user->tokens()->delete();
        ActivityLog::query()->create([
            'actor_id' => null,
            'action' => 'MFA_RESET',
            'subject_type' => 'users',
            'subject_id' => (string) $user->id,
            'description' => 'MFA_RESET '.$user->email,
            'metadata' => [],
            'created_at' => now(),
        ]);
        $this->info('Two-step verification is off for '.$user->email);

        return self::SUCCESS;
    }
}
