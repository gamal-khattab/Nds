<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use App\Support\Totp;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class MfaApiTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'Local-Test-Password-123!';

    public function test_totp_matches_the_rfc_6238_vectors(): void
    {
        $secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

        $this->assertSame('287082', Totp::code($secret, intdiv(59, 30)));
        $this->assertSame('081804', Totp::code($secret, intdiv(1111111109, 30)));
        $this->assertSame('005924', Totp::code($secret, intdiv(1234567890, 30)));
    }

    public function test_setup_requires_the_password_and_a_valid_code_before_mfa_is_on(): void
    {
        $user = $this->user();
        $token = $user->createToken('current')->plainTextToken;
        $user->createToken('other');

        $this->withToken($token)->postJson('/api/v1/auth/mfa/setup', ['password' => 'wrong'])
            ->assertUnprocessable()->assertJsonValidationErrors(['password']);
        $secret = $this->postJson('/api/v1/auth/mfa/setup', ['password' => self::PASSWORD])->assertOk()->json('data.secret');
        $this->assertFalse($user->fresh()->hasMfa());

        $this->postJson('/api/v1/auth/mfa/confirm', ['code' => Totp::code($secret, Totp::currentStep() + 20)])
            ->assertUnprocessable();
        $this->postJson('/api/v1/auth/mfa/confirm', ['code' => Totp::code($secret, Totp::currentStep())])
            ->assertOk()->assertJsonCount(8, 'data.recovery_codes');

        $this->assertTrue($user->fresh()->hasMfa());
        $this->assertSame(1, $user->tokens()->count());
        $this->assertNotSame($secret, $user->fresh()->getRawOriginal('mfa_secret'));
    }

    public function test_login_requires_a_code_that_cannot_be_replayed(): void
    {
        $this->freezeTime();
        [$user, $secret] = $this->mfaUser();
        $credentials = ['email' => $user->email, 'password' => self::PASSWORD];

        $this->postJson('/api/v1/auth/login', $credentials)
            ->assertUnprocessable()->assertJsonPath('mfa_required', true)->assertJsonMissingPath('access_token');

        $code = Totp::code($secret, Totp::currentStep());
        $this->postJson('/api/v1/auth/login', $credentials + ['otp' => $code])->assertOk()->assertJsonStructure(['access_token']);
        $this->postJson('/api/v1/auth/login', $credentials + ['otp' => $code])->assertUnprocessable();
    }

    public function test_a_recovery_code_works_once(): void
    {
        [$user] = $this->mfaUser();
        $user->forceFill(['mfa_recovery_codes' => [Hash::make('aaaaaaaaaa-bbbbbbbbbb')]])->save();
        $credentials = ['email' => $user->email, 'password' => self::PASSWORD, 'otp' => 'AAAAAAAAAA-BBBBBBBBBB'];

        $this->postJson('/api/v1/auth/login', $credentials)->assertOk();
        $this->postJson('/api/v1/auth/login', $credentials)->assertUnprocessable();
    }

    public function test_code_guessing_is_limited_across_client_addresses(): void
    {
        [$user] = $this->mfaUser();

        foreach (range(1, 10) as $attempt) {
            $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.'.$attempt])
                ->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => self::PASSWORD, 'otp' => 'aaaaaaaaaa-aaaaaaaaaa'])
                ->assertUnprocessable();
        }

        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.99'])
            ->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => self::PASSWORD, 'otp' => 'aaaaaaaaaa-aaaaaaaaaa'])
            ->assertTooManyRequests();
    }

    public function test_disabling_needs_password_and_code_and_the_command_resets_a_locked_account(): void
    {
        $this->freezeTime();
        [$user, $secret] = $this->mfaUser();

        $this->withToken($user->createToken('t')->plainTextToken)
            ->postJson('/api/v1/auth/mfa/disable', ['password' => self::PASSWORD, 'code' => 'wrong-code'])
            ->assertUnprocessable();
        $this->postJson('/api/v1/auth/mfa/disable', ['password' => self::PASSWORD, 'code' => Totp::code($secret, Totp::currentStep())])
            ->assertOk();
        $this->assertFalse($user->fresh()->hasMfa());

        $user->forceFill(['mfa_secret' => $secret, 'mfa_enabled_at' => now()])->save();
        $this->assertSame(0, Artisan::call('nds:reset-mfa', ['email' => $user->email]));
        $this->assertFalse($user->fresh()->hasMfa());
        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_only_a_super_admin_can_reset_a_super_admins_mfa(): void
    {
        $this->seed();
        [$target] = $this->mfaUser();
        $target->roles()->attach(Role::query()->where('slug', 'super-admin')->firstOrFail());
        $actor = $this->user('actor@example.test');
        $actor->roles()->attach(Role::query()->where('slug', 'website-administrator')->firstOrFail());

        $this->withToken($actor->createToken('t')->plainTextToken)
            ->patchJson('/api/v1/admin/users/'.$target->id, ['reset_mfa' => true])
            ->assertForbidden();
        $this->assertTrue($target->fresh()->hasMfa());
    }

    private function user(string $email = 'mfa@example.test'): User
    {
        return User::query()->create(['name' => 'MFA User', 'email' => $email, 'password' => self::PASSWORD]);
    }

    private function mfaUser(): array
    {
        $user = $this->user();
        $secret = Totp::generateSecret();
        $user->forceFill(['mfa_secret' => $secret, 'mfa_enabled_at' => now()])->save();

        return [$user, $secret];
    }
}
