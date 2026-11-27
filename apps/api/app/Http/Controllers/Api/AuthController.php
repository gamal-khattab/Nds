<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'max:255'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ]);

        $user = User::query()->where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password) || $user->disabled_at) {
            $this->logAuthentication($request, 'LOGIN_FAILED', $user, $credentials['email']);

            throw ValidationException::withMessages([
                'email' => ['The supplied credentials are invalid.'],
            ]);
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
                'permissions' => $permissions,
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
