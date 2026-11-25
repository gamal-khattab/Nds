<?php

namespace Tests\Feature;

use App\Models\Page;
use App\Models\PageRevision;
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


    public function test_published_page_can_be_copied_to_a_draft_and_promoted_without_changing_the_live_url(): void
    {
        $token = $this->tokenWithPermissions([
            'pages.create',
            'pages.view',
            'pages.submit_review',
            'pages.approve',
            'pages.publish',
        ]);

        $source = \App\Models\Page::query()->create([
            'slug' => 'home',
            'type' => 'home',
            'status' => 'published',
            'market_scope' => ['sa', 'eg'],
            'published_at' => now(),
        ]);
        foreach (['ar' => ['الصفحة الرئيسية', 'ملخص عربي'], 'en' => ['Home page', 'English summary']] as $locale => [$title, $summary]) {
            $source->translations()->create(['locale' => $locale, 'title' => $title, 'summary' => $summary]);
        }

        $created = $this->withToken($token)->postJson("/api/v1/admin/pages/{$source->id}/create-draft")
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.publish_slug', 'home');
        $draftId = $created->json('data.id');

        $this->postJson("/api/v1/admin/pages/{$draftId}/submit-review")->assertOk();
        $this->postJson("/api/v1/admin/pages/{$draftId}/approve")->assertOk();
        $this->postJson("/api/v1/admin/pages/{$draftId}/publish")
            ->assertOk()
            ->assertJsonPath('data.slug', 'home')
            ->assertJsonPath('data.status', 'published');

        $this->assertDatabaseHas('pages', ['id' => $source->id, 'status' => 'archived']);
        $this->assertDatabaseHas('pages', ['id' => $draftId, 'slug' => 'home', 'status' => 'published']);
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

    public function test_published_page_revision_can_be_restored_as_a_new_draft_without_changing_live_content(): void
    {
        $token = $this->tokenWithPermissions(['pages.create', 'pages.view']);
        $source = Page::query()->create([
            'slug' => 'about-us',
            'type' => 'page',
            'status' => 'published',
            'market_scope' => ['sa'],
            'published_at' => now(),
        ]);
        $source->translations()->create(['locale' => 'ar', 'title' => 'Current title', 'summary' => 'Current summary']);
        $source->translations()->create(['locale' => 'en', 'title' => 'Current title EN', 'summary' => 'Current summary EN']);

        $revision = $source->revisions()->create([
            'version' => 1,
            'status' => 'published',
            'snapshot' => [
                'type' => 'page',
                'market_scope' => ['sa', 'eg'],
                'translations' => [
                    ['locale' => 'ar', 'title' => 'Older title', 'summary' => 'Older Arabic summary'],
                    ['locale' => 'en', 'title' => 'Older title EN', 'summary' => 'Older English summary'],
                ],
            ],
            'created_by' => null,
            'created_at' => now()->subDay(),
        ]);

        $response = $this->withToken($token)
            ->postJson("/api/v1/admin/pages/{$source->id}/revisions/{$revision->id}/restore")
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.publish_slug', 'about-us')
            ->assertJsonPath('data.translations.0.title', 'Older title');

        $this->assertDatabaseHas('pages', ['id' => $source->id, 'slug' => 'about-us', 'status' => 'published']);
        $this->assertDatabaseHas('page_translations', ['page_id' => $source->id, 'locale' => 'ar', 'title' => 'Current title']);
        $this->assertDatabaseHas('page_translations', ['page_id' => $response->json('data.id'), 'locale' => 'ar', 'title' => 'Older title']);
    }



    public function test_revision_restore_rejects_a_revision_owned_by_another_page(): void
    {
        $token = $this->tokenWithPermissions(['pages.create', 'pages.view']);
        $page = Page::query()->create([
            'slug' => 'live-page',
            'type' => 'page',
            'status' => 'published',
            'market_scope' => ['sa'],
        ]);
        $otherPage = Page::query()->create([
            'slug' => 'other-page',
            'type' => 'page',
            'status' => 'published',
            'market_scope' => ['sa'],
        ]);
        $revision = $otherPage->revisions()->create([
            'version' => 1,
            'status' => 'published',
            'snapshot' => ['translations' => [['locale' => 'ar', 'title' => 'Wrong owner']]],
            'created_at' => now(),
        ]);

        $this->withToken($token)
            ->postJson("/api/v1/admin/pages/{$page->id}/revisions/{$revision->id}/restore")
            ->assertNotFound();

        $this->assertDatabaseCount('pages', 2);
    }


}
