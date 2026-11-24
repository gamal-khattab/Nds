<?php

namespace Tests\Feature;

use App\Models\Permission;
use App\Models\Role;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SiteSettingsApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_market_settings_are_isolated_by_market_and_locale(): void
    {
        SiteSetting::query()->create([
            'market' => 'sa',
            'locale' => 'ar',
            'settings' => ['brand_name' => 'NDS السعودية'],
        ]);

        $this->getJson('/api/v1/public/site-settings?market=sa&locale=ar')
            ->assertOk()
            ->assertJsonPath('data.settings.brand_name', 'NDS السعودية');

        $this->getJson('/api/v1/public/site-settings?market=eg&locale=ar')
            ->assertOk()
            ->assertJsonPath('data.settings', []);
    }

    public function test_authorized_settings_manager_can_update_market_configuration(): void
    {
        $user = User::query()->create([
            'name' => 'Settings Manager',
            'email' => 'settings-manager@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'Settings Manager', 'slug' => 'settings-manager-test']);
        $view = Permission::query()->create(['name' => 'View settings', 'slug' => 'settings.view', 'module' => 'settings']);
        $manage = Permission::query()->create(['name' => 'Manage settings', 'slug' => 'settings.manage', 'module' => 'settings']);
        $role->permissions()->attach([$view->id, $manage->id]);
        $user->roles()->attach($role);

        $this->withToken($user->createToken('settings-test')->plainTextToken)
            ->putJson('/api/v1/admin/settings', [
                'market' => 'eg',
                'locale' => 'en',
                'settings' => [
                    'brand_name' => 'NDS Technology Egypt',
                    'contact_email' => 'egypt@example.test',
                    'contact_phone' => '+201000000000',
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.settings.brand_name', 'NDS Technology Egypt');

        $this->assertDatabaseHas('site_settings', ['market' => 'eg', 'locale' => 'en']);
    }

    public function test_user_without_settings_permission_is_forbidden(): void
    {
        $user = User::query()->create([
            'name' => 'No Settings Access',
            'email' => 'no-settings@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);

        $this->withToken($user->createToken('test')->plainTextToken)
            ->getJson('/api/v1/admin/settings?market=sa&locale=ar')
            ->assertForbidden();
    }
}
