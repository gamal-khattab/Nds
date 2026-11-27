<?php

namespace Tests\Feature;

use App\Models\Permission;
use App\Models\RedirectRule;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class RedirectApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_redirect_endpoint_returns_only_active_exact_matches(): void
    {
        RedirectRule::query()->create([
            'source_path' => '/sa/en/old-page',
            'destination' => '/sa/en/new-page',
            'status_code' => 301,
            'is_active' => true,
        ]);
        RedirectRule::query()->create([
            'source_path' => '/eg/ar/old-page',
            'destination' => '/eg/ar/new-page',
            'status_code' => 302,
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/public/redirect?path=%2Fsa%2Fen%2Fold-page')
            ->assertOk()
            ->assertJsonPath('data.destination', '/sa/en/new-page')
            ->assertJsonPath('data.status_code', 301);

        $this->getJson('/api/v1/public/redirect?path=%2Feg%2Far%2Fold-page')
            ->assertNotFound();
    }

    public function test_legacy_arabic_and_query_permalinks_can_be_redirected(): void
    {
        $user = User::query()->create([
            'name' => 'SEO Manager',
            'email' => 'seo-legacy@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'SEO Manager', 'slug' => 'seo-manager-legacy']);
        $permission = Permission::query()->create(['name' => 'Manage redirects', 'slug' => 'seo.manage', 'module' => 'seo']);
        $role->permissions()->attach($permission);
        $user->roles()->attach($role);
        $token = $user->createToken('seo-test')->plainTextToken;

        foreach (['/%D9%85%D9%86-%D9%86%D8%AD%D9%86/', '/?p=123'] as $source) {
            $this->withToken($token)->postJson('/api/v1/admin/redirects', [
                'source_path' => $source,
                'destination' => '/sa/ar/about-us',
                'status_code' => 301,
                'is_active' => true,
            ])->assertCreated();
        }

        foreach (['/من-نحن', '/?p=123'] as $path) {
            $this->getJson('/api/v1/public/redirect?path='.rawurlencode($path))
                ->assertOk()
                ->assertJsonPath('data.destination', '/sa/ar/about-us');
        }

        $this->withToken($token)->postJson('/api/v1/admin/redirects', [
            'source_path' => '/%2F%2Fevil.example',
            'destination' => '/sa/ar/about-us',
            'status_code' => 301,
        ])->assertUnprocessable()->assertJsonValidationErrors(['source_path']);
    }

    public function test_redirect_management_requires_server_side_permission(): void
    {
        $user = User::query()->create([
            'name' => 'No SEO Access',
            'email' => 'no-seo@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);

        $this->withToken($user->createToken('test')->plainTextToken)
            ->getJson('/api/v1/admin/redirects')
            ->assertForbidden();
    }

    public function test_seo_manager_can_create_redirect_and_self_redirect_is_rejected(): void
    {
        $user = User::query()->create([
            'name' => 'SEO Manager',
            'email' => 'seo-manager@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'SEO Manager', 'slug' => 'seo-manager-test']);
        $permission = Permission::query()->create(['name' => 'Manage redirects', 'slug' => 'seo.manage', 'module' => 'seo']);
        $view = Permission::query()->create(['name' => 'View redirects', 'slug' => 'seo.view', 'module' => 'seo']);
        $role->permissions()->attach([$permission->id, $view->id]);
        $user->roles()->attach($role);
        $token = $user->createToken('seo-test')->plainTextToken;

        $this->withToken($token)->postJson('/api/v1/admin/redirects', [
            'source_path' => '/sa/en/old-page',
            'destination' => '/sa/en/new-page',
            'status_code' => 301,
            'is_active' => true,
        ])->assertCreated();

        $this->postJson('/api/v1/admin/redirects', [
            'source_path' => '/sa/en/same',
            'destination' => '/sa/en/same',
            'status_code' => 301,
        ])->assertUnprocessable()->assertJsonValidationErrors(['destination']);

        foreach (['/sa/en/same/', '/sa/en/same#team'] as $destination) {
            $this->postJson('/api/v1/admin/redirects', [
                'source_path' => '/sa/en/same',
                'destination' => $destination,
                'status_code' => 301,
            ])->assertUnprocessable()->assertJsonValidationErrors(['destination']);
        }
    }

    public function test_redirect_destination_rejects_unsafe_protocols_and_open_redirects(): void
    {
        $user = User::query()->create([
            'name' => 'SEO Manager',
            'email' => 'seo-manager-2@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'SEO Manager', 'slug' => 'seo-manager-test-2']);
        $permission = Permission::query()->create(['name' => 'Manage redirects', 'slug' => 'seo.manage', 'module' => 'seo']);
        $role->permissions()->attach($permission);
        $user->roles()->attach($role);

        $this->withToken($user->createToken('seo-test')->plainTextToken)
            ->postJson('/api/v1/admin/redirects', [
                'source_path' => '/sa/en/old',
                'destination' => 'javascript:alert(1)',
                'status_code' => 301,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['destination']);
    }
}
