<?php

namespace Tests\Feature;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminPageApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_page_api_rejects_guest_requests(): void
    {
        $this->getJson('/api/v1/admin/pages')->assertUnauthorized();
    }

    public function test_authenticated_user_without_permission_is_forbidden(): void
    {
        $user = User::query()->create([
            'name' => 'No Access',
            'email' => 'no-access@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $token = $user->createToken('test')->plainTextToken;

        $this->withToken($token)->getJson('/api/v1/admin/pages')->assertForbidden();
    }

    public function test_page_manager_can_create_bilingual_draft_and_revision(): void
    {
        $token = $this->tokenWithPermissions(['pages.create', 'pages.view']);
        $response = $this->withToken($token)->postJson('/api/v1/admin/pages', [
            'slug' => 'digital-solutions',
            'type' => 'page',
            'market_scope' => ['sa', 'eg'],
            'translations' => [
                'ar' => ['title' => 'حلول رقمية', 'summary' => 'ملخص عربي'],
                'en' => ['title' => 'Digital solutions', 'summary' => 'English summary'],
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonCount(2, 'data.translations');

        $this->assertDatabaseHas('page_revisions', [
            'page_id' => $response->json('data.id'),
            'version' => 1,
            'status' => 'draft',
        ]);
    }

    public function test_publishing_requires_both_complete_translations(): void
    {
        $token = $this->tokenWithPermissions([
            'pages.create',
            'pages.submit_review',
            'pages.approve',
            'pages.publish',
        ]);

        $created = $this->withToken($token)->postJson('/api/v1/admin/pages', [
            'slug' => 'arabic-only-draft',
            'market_scope' => ['sa'],
            'translations' => [
                'ar' => ['title' => 'صفحة عربية', 'summary' => 'ملخص الصفحة'],
            ],
        ])->assertCreated();

        $pageId = $created->json('data.id');
        $this->postJson("/api/v1/admin/pages/{$pageId}/submit-review")->assertOk();
        $this->postJson("/api/v1/admin/pages/{$pageId}/approve")->assertOk();
        $this->postJson("/api/v1/admin/pages/{$pageId}/publish")
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['translations']);
    }

    private function tokenWithPermissions(array $slugs): string
    {
        $user = User::query()->create([
            'name' => 'Page Manager',
            'email' => 'page-manager@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'Test Role', 'slug' => 'test-role']);

        foreach ($slugs as $slug) {
            $permission = Permission::query()->create([
                'name' => $slug,
                'slug' => $slug,
                'module' => 'pages',
            ]);
            $role->permissions()->attach($permission);
        }

        $user->roles()->attach($role);

        return $user->createToken('feature-test')->plainTextToken;
    }
}
