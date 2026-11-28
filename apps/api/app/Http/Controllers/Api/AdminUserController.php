<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminUserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasPermission('users.view'), 403);

        $users = User::query()
            ->with('roles:id,name,slug')
            ->select(['id', 'name', 'email', 'markets', 'mfa_enabled_at', 'disabled_at', 'created_at', 'updated_at'])
            ->when($request->string('q')->trim()->isNotEmpty(), function ($query) use ($request): void {
                $term = '%'.mb_strtolower($request->string('q')->trim()->toString()).'%';
                $query->where(fn ($nested) => $nested
                    ->whereRaw('LOWER(name) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(email) LIKE ?', [$term]));
            })
            ->orderBy('name')
            ->paginate(min(max($request->integer('per_page', 20), 1), 100));

        return response()->json($users);
    }

    public function roles(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasPermission('users.view'), 403);

        return response()->json([
            'data' => Role::query()
                ->with('permissions:id,name,slug,module')
                ->orderBy('name')
                ->get(['id', 'name', 'slug', 'description']),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasPermission('users.create'), 403);
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:14', 'max:128'],
            'role_ids' => ['required', 'array', 'min:1'],
            'role_ids.*' => ['integer', 'distinct', 'exists:roles,id'],
            'markets' => ['sometimes', 'nullable', 'array', 'min:1'],
            'markets.*' => ['required', 'string', 'in:sa,eg', 'distinct'],
        ]);

        abort_unless($request->user()->hasPermission('users.assign_roles'), 403);
        $this->ensureMayAssignSuperAdmin($request, $validated['role_ids']);

        $user = DB::transaction(function () use ($validated): User {
            $user = User::query()->create([
                'name' => $validated['name'],
                'email' => mb_strtolower($validated['email']),
                'password' => $validated['password'],
                'markets' => $this->normalizeMarkets($validated['markets'] ?? null),
            ]);
            $user->roles()->sync($validated['role_ids']);

            return $user->load('roles:id,name,slug');
        });

        return response()->json(['data' => $this->serializeUser($user)], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        abort_unless($request->user()->hasPermission('users.update'), 403);
        $this->ensureMayManage($request, $user);
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['sometimes', 'required', 'string', 'min:14', 'max:128'],
            'role_ids' => ['sometimes', 'array', 'min:1'],
            'role_ids.*' => ['integer', 'distinct', 'exists:roles,id'],
            'is_active' => ['sometimes', 'boolean'],
            'markets' => ['sometimes', 'nullable', 'array', 'min:1'],
            'markets.*' => ['required', 'string', 'in:sa,eg', 'distinct'],
            'reset_mfa' => ['sometimes', 'accepted'],
        ]);

        if (array_key_exists('markets', $validated)) {
            $validated['markets'] = $this->normalizeMarkets($validated['markets']);
        }
        if (isset($validated['email'])) {
            $validated['email'] = mb_strtolower($validated['email']);
        }
        if ($request->user()->is($user) && ! empty($validated['markets'])) {
            throw ValidationException::withMessages([
                'markets' => ['You cannot restrict your own account.'],
            ]);
        }
        if ($request->user()->is($user) && array_key_exists('reset_mfa', $validated)) {
            throw ValidationException::withMessages([
                'reset_mfa' => ['Turn off your own two-step verification from the security page.'],
            ]);
        }

        $disable = array_key_exists('is_active', $validated) && ! $request->boolean('is_active');
        if ($disable && $request->user()->is($user)) {
            throw ValidationException::withMessages([
                'is_active' => ['You cannot disable your own account.'],
            ]);
        }

        if (array_key_exists('role_ids', $validated)) {
            abort_unless($request->user()->hasPermission('users.assign_roles'), 403);
            $this->ensureMayAssignSuperAdmin($request, $validated['role_ids']);
        }

        DB::transaction(function () use ($request, $user, $validated, $disable): void {
            $changesRoles = array_key_exists('role_ids', $validated);
            if ($changesRoles || $disable) {
                // Serialize demotions and disabling so concurrent requests cannot remove the final administrator.
                $superAdminRole = Role::query()
                    ->where('slug', 'super-admin')
                    ->lockForUpdate()
                    ->first();
                $currentlySuperAdmin = $superAdminRole
                    ? $user->roles()->whereKey($superAdminRole->id)->exists()
                    : false;
                $willRemainSuperAdmin = $superAdminRole && $changesRoles
                    ? in_array($superAdminRole->id, $validated['role_ids'], true)
                    : $currentlySuperAdmin;

                if ($request->user()->is($user) && $currentlySuperAdmin && ! $willRemainSuperAdmin) {
                    throw ValidationException::withMessages([
                        'role_ids' => ['You cannot remove your own super-admin access.'],
                    ]);
                }

                if ($currentlySuperAdmin && (! $willRemainSuperAdmin || $disable)
                    && $superAdminRole->users()->whereNull('disabled_at')->whereKeyNot($user->id)->count() === 0) {
                    throw ValidationException::withMessages([
                        $disable ? 'is_active' : 'role_ids' => ['The last super-admin account cannot be demoted or disabled.'],
                    ]);
                }
            }

            $user->fill(collect($validated)->except(['role_ids', 'is_active', 'reset_mfa'])->all());
            if (array_key_exists('is_active', $validated)) {
                $user->disabled_at = $disable ? ($user->disabled_at ?? now()) : null;
            }
            $user->save();
            if (array_key_exists('role_ids', $validated)) {
                $user->roles()->sync($validated['role_ids']);
            }
            $resetMfa = array_key_exists('reset_mfa', $validated);
            if ($resetMfa) {
                $user->clearMfa();
            }
            if ($disable || $resetMfa || array_key_exists('password', $validated)) {
                $this->revokeTokens($request, $user);
            }
        });

        return response()->json(['data' => $this->serializeUser($user->fresh('roles:id,name,slug'))]);
    }

    /** Listing every market is the same as no limit. */
    private function normalizeMarkets(?array $markets): ?array
    {
        return $markets === null || count($markets) === 2 ? null : $markets;
    }

    private function ensureMayManage(Request $request, User $target): void
    {
        if (! $this->isSuperAdmin($target)) {
            return;
        }

        abort_unless(
            $this->isSuperAdmin($request->user()),
            403,
            'Only an existing super-admin can modify a super-admin account.'
        );
    }

    private function isSuperAdmin(User $user): bool
    {
        return $user->roles()->where('slug', 'super-admin')->exists();
    }

    private function revokeTokens(Request $request, User $user): void
    {
        $query = $user->tokens();
        if ($request->user()->is($user)) {
            $query->whereKeyNot($request->user()->currentAccessToken()->getKey());
        }

        $query->delete();
    }

    private function ensureMayAssignSuperAdmin(Request $request, array $roleIds): void
    {
        if (! $this->includesSuperAdmin($roleIds)) {
            return;
        }

        abort_unless(
            $this->isSuperAdmin($request->user()),
            403,
            'Only an existing super-admin can grant the super-admin role.'
        );
    }

    private function includesSuperAdmin(array $roleIds): bool
    {
        return Role::query()->whereIn('id', $roleIds)->where('slug', 'super-admin')->exists();
    }

    private function serializeUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'disabled_at' => $user->disabled_at,
            'markets' => $user->markets,
            'mfa_enabled_at' => $user->mfa_enabled_at,
            'roles' => $user->roles->map(fn (Role $role) => [
                'id' => $role->id,
                'name' => $role->name,
                'slug' => $role->slug,
            ])->values(),
            'created_at' => $user->created_at,
        ];
    }
}
