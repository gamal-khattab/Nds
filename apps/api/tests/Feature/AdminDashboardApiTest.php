<?php

namespace Tests\Feature;

use App\Models\Page;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminDashboardApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_returns_real_counts_and_only_permission_scoped_sections(): void
    {
        $user = User::query()->create([
            'name' => 'Dashboard Viewer',
            'email' => 'dashboard-viewer@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'Dashboard Role', 'slug' => 'dashboard-viewer-role']);
        foreach (['pages.view', 'content.view'] as $slug) {
            $permission = Permission::query()->create(['name' => $slug, 'slug' => $slug, 'module' => 'dashboard']);
            $role->permissions()->attach($permission);
        }
        $user->roles()->attach($role);

        $page = Page::query()->create([
            'slug' => 'home',
            'type' => 'home',
            'status' => 'published',
            'market_scope' => ['sa'],
        ]);
        $page->translations()->create(['locale' => 'ar', 'title' => 'الرئيسية', 'summary' => 'ملخص']);
        $page->translations()->create(['locale' => 'en', 'title' => 'Home', 'summary' => 'Summary']);

        $this->withToken($user->createToken('dashboard-test')->plainTextToken)
            ->getJson('/api/v1/admin/dashboard/overview')
            ->assertOk()
            ->assertJsonPath('data.pages.total', 1)
            ->assertJsonPath('data.translation_completion', 100)
            ->assertJsonPath('data.leads', null)
            ->assertJsonPath('data.media', null);
    }

    public function test_users_only_role_receives_only_user_dashboard_metrics(): void
    {
        $user = User::query()->create([
            'name' => 'Users Only Viewer',
            'email' => 'users-only-dashboard@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'Users Only Role', 'slug' => 'users-only-dashboard-role']);
        $permission = Permission::query()->create([
            'name' => 'users.view',
            'slug' => 'users.view',
            'module' => 'users',
        ]);
        $role->permissions()->attach($permission);
        $user->roles()->attach($role);

        $this->withToken($user->createToken('users-only-dashboard')->plainTextToken)
            ->getJson('/api/v1/admin/dashboard/overview')
            ->assertOk()
            ->assertJsonPath('data.pages', null)
            ->assertJsonPath('data.content', null)
            ->assertJsonPath('data.leads', null)
            ->assertJsonPath('data.media', null)
            ->assertJsonPath('data.users.total', 1)
            ->assertJsonPath('data.activity', []);
    }

}
