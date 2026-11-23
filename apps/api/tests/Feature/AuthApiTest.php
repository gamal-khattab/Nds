<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_user_can_sign_in_and_read_their_profile(): void
    {
        User::query()->create([
            'name' => 'NDS Admin',
            'email' => 'admin@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);

        $login = $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@example.test',
            'password' => 'Local-Test-Password-123!',
            'device_name' => 'feature-test',
        ])->assertOk()->assertJsonPath('token_type', 'Bearer');

        $token = $login->json('access_token');

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'admin@example.test');
    }

    public function test_invalid_credentials_are_rejected(): void
    {
        $this->postJson('/api/v1/auth/login', [
            'email' => 'nobody@example.test',
            'password' => 'incorrect-password',
        ])->assertUnprocessable()
          ->assertJsonValidationErrors(['email']);
    }
}
