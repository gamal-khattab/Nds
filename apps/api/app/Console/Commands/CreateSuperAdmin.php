<?php

namespace App\Console\Commands;

use App\Models\Role;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class CreateSuperAdmin extends Command
{
    protected $signature = 'nds:create-super-admin {email} {--name=NDS Administrator}';

    protected $description = 'Create the first super-admin. Run it once, from a trusted terminal.';

    public function handle(): int
    {
        $role = Role::query()->where('slug', 'super-admin')->first();
        if (! $role) {
            $this->error('The super-admin role is missing. Run "php artisan db:seed" first.');

            return self::FAILURE;
        }

        if ($role->users()->whereNull('disabled_at')->exists()) {
            $this->error('An active super-admin already exists. Manage accounts from the dashboard.');

            return self::FAILURE;
        }

        $data = [
            'name' => $this->option('name'),
            'email' => mb_strtolower((string) $this->argument('email')),
            'password' => (string) $this->secret('Password (14 characters minimum)'),
            'password_confirmation' => (string) $this->secret('Confirm password'),
        ];
        $validator = Validator::make($data, [
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:14', 'max:128', 'confirmed'],
        ]);

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $message) {
                $this->error($message);
            }

            return self::FAILURE;
        }

        DB::transaction(function () use ($data, $role): void {
            $user = User::query()->create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
            ]);
            $user->roles()->attach($role);
        });

        $this->info('Super-admin created: '.$data['email']);

        return self::SUCCESS;
    }
}
