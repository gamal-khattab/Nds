<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminActivityApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_successful_admin_mutations_are_recorded_with_actor_and_action(): void
    {
        $user = User::query()->create([
            'name' => 'Activity Admin',
            'email' => 'activity-admin@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'Page Creator', 'slug' => 'activity-page-creator']);
        $permission = Permission::query()->create(['name' => 'Create pages', 'slug' => 'pages.create', 'module' => 'pages']);
        $role->permissions()->attach($permission);
        $user->roles()->attach($role);

        $this->withToken($user->createToken('activity-test')->plainTextToken)
            ->postJson('/api/v1/admin/pages', [
                'slug' => 'activity-test-page',
                'market_scope' => ['sa'],
                'translations' => [
                    'ar' => ['title' => 'صفحة اختبار', 'summary' => 'ملخص'],
                ],
            ])->assertCreated();

        $this->assertDatabaseHas('activity_logs', [
            'actor_id' => $user->id,
            'action' => 'POST api/v1/admin/pages',
            'subject_type' => 'pages',
        ]);
    }

    public function test_activity_log_requires_audit_permission(): void
    {
        $user = User::query()->create([
            'name' => 'No Audit Access',
            'email' => 'no-audit@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);

        $this->withToken($user->createToken('test')->plainTextToken)
            ->getJson('/api/v1/admin/activity')
            ->assertForbidden();
    }

    public function test_authorized_auditor_can_list_activity_records(): void
    {
        $user = User::query()->create([
            'name' => 'Auditor',
            'email' => 'auditor@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'Auditor', 'slug' => 'auditor-test']);
        $permission = Permission::query()->create(['name' => 'View activity', 'slug' => 'activity.view', 'module' => 'activity']);
        $role->permissions()->attach($permission);
        $user->roles()->attach($role);
        ActivityLog::query()->create([
            'actor_id' => $user->id,
            'action' => 'PATCH api/v1/admin/pages/{page}',
            'subject_type' => 'pages',
            'description' => 'Updated page',
            'metadata' => ['status_code' => 200],
            'created_at' => now(),
        ]);

        $this->withToken($user->createToken('audit-test')->plainTextToken)
            ->getJson('/api/v1/admin/activity')
            ->assertOk()
            ->assertJsonPath('data.0.action', 'PATCH api/v1/admin/pages/{page}');
    }
}
