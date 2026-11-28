<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use App\Support\Mfa;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'max:255'],
            'device_name' => ['nullable', 'string', 'max:100'],
            'otp' => ['nullable', 'string', 'max:20'],
        ]);

        $user = User::query()->where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password) || $user->disabled_at) {
            $this->logAuthentication($request, 'LOGIN_FAILED', $user, $credentials['email']);

            throw ValidationException::withMessages([
                'email' => ['The supplied credentials are invalid.'],
            ]);
        }

        if ($user->hasMfa()) {
            $otp = trim((string) ($credentials['otp'] ?? ''));
            if ($otp === '') {
                return response()->json([
                    'message' => 'Enter the verification code from your authenticator app.',
                    'mfa_required' => true,
                ], 422);
            }

            // Counted only after a correct password, so outsiders cannot lock an account.
            $limiter = 'mfa-login:'.$user->id;
            abort_if(RateLimiter::tooManyAttempts($limiter, 10), 429, 'Too many verification attempts. Try again later.');

            if (! Mfa::consume($user, $otp)) {
                RateLimiter::hit($limiter, 900);
                $this->logAuthentication($request, 'LOGIN_FAILED', $user, $credentials['email']);

                return response()->json([
                    'message' => 'The verification code is invalid.',
                    'mfa_required' => true,
                    'errors' => ['otp' => ['The verification code is invalid.']],
                ], 422);
            }

            RateLimiter::clear($limiter);
        }

        $this->logAuthentication($request, 'LOGIN', $user, $credentials['email']);

        $token = $user->createToken($credentials['device_name'] ?? 'nds-admin')->plainTextToken;

        return response()->json([
            'token_type' => 'Bearer',
            'access_token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        $user->load('roles.permissions');
        $permissions = $user->roles
            ->flatMap(fn ($role) => $role->permissions->pluck('slug'))
            ->unique()
            ->values();

        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'roles' => $user->roles->pluck('slug')->values(),
                'permissions' => $permissions
                    ->filter(fn (string $permission) => $user->marketRestriction() === null
                        || ! in_array($permission, User::GLOBAL_PERMISSIONS, true))
                    ->values(),
                'markets' => $user->marketRestriction(),
                'mfa_enabled' => $user->hasMfa(),
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Signed out successfully.']);
    }

    private function logAuthentication(Request $request, string $action, ?User $user, string $email): void
    {
        ActivityLog::query()->create([
            'actor_id' => $action === 'LOGIN' ? $user?->id : null,
            'action' => $action,
            'subject_type' => 'users',
            'subject_id' => $user ? (string) $user->id : null,
            'description' => mb_substr($action.' '.$email, 0, 500),
            'metadata' => ['ip' => $request->ip()],
            'created_at' => now(),
        ]);
    }
}
