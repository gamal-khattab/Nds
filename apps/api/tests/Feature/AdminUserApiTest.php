<?php

namespace Tests\Feature;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminUserApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_user_administration(): void
    {
        $this->getJson('/api/v1/admin/users')->assertUnauthorized();
    }

    public function test_user_without_user_management_permission_is_forbidden(): void
    {
        $user = User::query()->create([
            'name' => 'No Access',
            'email' => 'no-user-admin@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);

        $this->withToken($user->createToken('test')->plainTextToken)
            ->getJson('/api/v1/admin/users')
            ->assertForbidden();
    }

    public function test_authorized_admin_can_create_user_and_assign_roles(): void
    {
        $actor = $this->actorWithPermissions(['users.view', 'users.create', 'users.assign_roles']);
        $role = Role::query()->create(['name' => 'Content Editor', 'slug' => 'content-editor']);

        $this->withToken($actor)->postJson('/api/v1/admin/users', [
            'name' => 'New Editor',
            'email' => 'EDITOR@example.test',
            'password' => 'A-Very-Strong-Test-Password',
            'role_ids' => [$role->id],
        ])->assertCreated()
            ->assertJsonPath('data.email', 'editor@example.test')
            ->assertJsonPath('data.roles.0.slug', 'content-editor');

        $this->assertDatabaseHas('users', ['email' => 'editor@example.test']);
    }

    public function test_admin_cannot_remove_the_last_super_admin_role(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.update', 'users.assign_roles']);
        $superAdmin = Role::query()->create(['name' => 'Super Admin', 'slug' => 'super-admin']);
        $target = User::query()->create([
            'name' => 'Only Super Admin',
            'email' => 'only-super-admin@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $target->roles()->attach($superAdmin);
        $otherRole = Role::query()->create(['name' => 'Editor', 'slug' => 'editor-last-admin']);

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$target->id, [
            'role_ids' => [$otherRole->id],
        ])->assertUnprocessable()->assertJsonValidationErrors(['role_ids']);
    }

    public function test_non_super_admin_can_update_own_role_without_super_admin_role(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.update', 'users.assign_roles']);
        $actor = User::query()->where('email', 'user-admin@example.test')->firstOrFail();
        $editor = Role::query()->create(['name' => 'Editor', 'slug' => 'editor-self-update']);

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$actor->id, [
            'role_ids' => [$editor->id],
        ])->assertOk()->assertJsonPath('data.roles.0.slug', 'editor-self-update');
    }

    public function test_super_admin_cannot_remove_own_super_admin_access(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.update', 'users.assign_roles']);
        $actor = User::query()->where('email', 'user-admin@example.test')->firstOrFail();
        $superAdmin = Role::query()->create(['name' => 'Super Admin', 'slug' => 'super-admin']);
        $actor->roles()->attach($superAdmin);
        $editor = Role::query()->create(['name' => 'Editor', 'slug' => 'editor-self-demotion']);

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$actor->id, [
            'role_ids' => [$editor->id],
        ])->assertUnprocessable()->assertJsonValidationErrors(['role_ids']);
    }

    public function test_one_of_two_super_admins_can_be_demoted_but_the_last_one_cannot(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.update', 'users.assign_roles']);
        $superAdmin = Role::query()->create(['name' => 'Super Admin', 'slug' => 'super-admin']);
        $firstAdmin = User::query()->create([
            'name' => 'First Super Admin',
            'email' => 'first-super-admin@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $lastAdmin = User::query()->create([
            'name' => 'Last Super Admin',
            'email' => 'last-super-admin@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $firstAdmin->roles()->attach($superAdmin);
        $lastAdmin->roles()->attach($superAdmin);
        $editor = Role::query()->create(['name' => 'Editor', 'slug' => 'editor-last-admin-test']);

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$firstAdmin->id, [
            'role_ids' => [$editor->id],
        ])->assertOk();

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$lastAdmin->id, [
            'role_ids' => [$editor->id],
        ])->assertUnprocessable()->assertJsonValidationErrors(['role_ids']);
    }


    public function test_admin_with_role_assignment_permission_cannot_grant_super_admin_role(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.create', 'users.assign_roles']);
        $superAdmin = Role::query()->create(['name' => 'Super Admin', 'slug' => 'super-admin']);

        $this->withToken($token)->postJson('/api/v1/admin/users', [
            'name' => 'Escalated User',
            'email' => 'escalated@example.test',
            'password' => 'A-Very-Strong-Test-Password',
            'role_ids' => [$superAdmin->id],
        ])->assertForbidden();

        $this->assertDatabaseMissing('users', ['email' => 'escalated@example.test']);
    }

    public function test_admin_cannot_escalate_an_existing_user_to_super_admin(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.update', 'users.assign_roles']);
        $superAdmin = Role::query()->create(['name' => 'Super Admin', 'slug' => 'super-admin']);
        $target = User::query()->create([
            'name' => 'Target User',
            'email' => 'target-user@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$target->id, [
            'role_ids' => [$superAdmin->id],
        ])->assertForbidden();

        $this->assertDatabaseMissing('role_user', ['user_id' => $target->id, 'role_id' => $superAdmin->id]);
    }

    private function actorWithPermissions(array $slugs): string
    {
        $user = User::query()->create([
            'name' => 'User Administrator',
            'email' => 'user-admin@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'User Admin Role', 'slug' => 'user-admin-role']);

        foreach ($slugs as $slug) {
            $permission = Permission::query()->create([
                'name' => $slug,
                'slug' => $slug,
                'module' => 'users',
            ]);
            $role->permissions()->attach($permission);
        }

        $user->roles()->attach($role);

        return $user->createToken('user-admin-test')->plainTextToken;
    }
}
