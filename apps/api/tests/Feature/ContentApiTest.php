<?php

namespace Tests\Feature;

use App\Models\ContentEntry;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ContentApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_content_is_resolved_by_market_and_locale(): void
    {
        $entry = ContentEntry::query()->create([
            'kind' => 'service',
            'slug' => 'digital-solutions',
            'status' => 'published',
            'market_scope' => ['sa'],
            'published_at' => now(),
        ]);
        $entry->translations()->create(['locale' => 'ar', 'title' => 'حلول رقمية', 'summary' => 'ملخص عربي']);
        $entry->translations()->create(['locale' => 'en', 'title' => 'Digital solutions', 'summary' => 'English summary']);

        $this->getJson('/api/v1/public/services?market=sa&locale=ar')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'حلول رقمية')
            ->assertJsonMissing(['title' => 'Digital solutions']);

        $this->getJson('/api/v1/public/services?market=eg&locale=ar')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_public_content_does_not_fallback_when_requested_translation_is_missing(): void
    {
        $entry = ContentEntry::query()->create([
            'kind' => 'article',
            'slug' => 'arabic-only',
            'status' => 'published',
            'market_scope' => ['eg'],
            'published_at' => now(),
        ]);
        $entry->translations()->create(['locale' => 'ar', 'title' => 'مقال عربي', 'summary' => 'ملخص عربي']);

        $this->getJson('/api/v1/public/articles?market=eg&locale=en')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_public_content_detail_is_scoped_to_published_market_and_locale(): void
    {
        $entry = ContentEntry::query()->create([
            'kind' => 'project',
            'slug' => 'regional-platform',
            'status' => 'published',
            'market_scope' => ['sa'],
            'published_at' => now(),
        ]);
        $entry->translations()->create([
            'locale' => 'ar',
            'title' => 'منصة إقليمية',
            'summary' => 'ملخص المشروع بالعربية',
            'body' => ['content' => 'تفاصيل المشروع بالعربية'],
        ]);
        $entry->translations()->create([
            'locale' => 'en',
            'title' => 'Regional platform',
            'summary' => 'English project summary',
            'body' => ['content' => 'English project details'],
        ]);

        $this->getJson('/api/v1/public/projects/regional-platform?market=sa&locale=ar')
            ->assertOk()
            ->assertJsonPath('data.title', 'منصة إقليمية')
            ->assertJsonPath('data.body.content', 'تفاصيل المشروع بالعربية')
            ->assertJsonMissing(['title' => 'Regional platform']);

        $this->getJson('/api/v1/public/projects/regional-platform?market=sa&locale=en')
            ->assertOk()
            ->assertJsonPath('data.title', 'Regional platform');

        $this->getJson('/api/v1/public/projects/regional-platform?market=eg&locale=ar')
            ->assertNotFound();

        $this->getJson('/api/v1/public/projects/missing-project?market=sa&locale=ar')
            ->assertNotFound();
    }

    public function test_public_content_detail_hides_scheduled_entries_until_publish_time(): void
    {
        $entry = ContentEntry::query()->create([
            'kind' => 'article',
            'slug' => 'future-announcement',
            'status' => 'published',
            'market_scope' => ['eg'],
            'published_at' => now()->addDay(),
        ]);
        $entry->translations()->create(['locale' => 'en', 'title' => 'Future announcement', 'summary' => 'Not public yet']);

        $this->getJson('/api/v1/public/articles/future-announcement?market=eg&locale=en')
            ->assertNotFound();
    }

    public function test_content_manager_can_create_and_publish_bilingual_service(): void
    {
        $token = $this->tokenWithPermissions([
            'content.view',
            'content.create',
            'content.submit_review',
            'content.approve',
            'content.publish',
        ]);

        $created = $this->withToken($token)->postJson('/api/v1/admin/content', [
            'kind' => 'service',
            'slug' => 'enterprise-platforms',
            'market_scope' => ['sa', 'eg'],
            'translations' => [
                'ar' => ['title' => 'منصات المؤسسات', 'summary' => 'حلول رقمية للمؤسسات.'],
                'en' => ['title' => 'Enterprise platforms', 'summary' => 'Digital platforms for enterprises.'],
            ],
        ])->assertCreated()->assertJsonPath('data.status', 'draft');

        $id = $created->json('data.id');
        $this->postJson("/api/v1/admin/content/{$id}/submit-review")->assertOk();
        $this->postJson("/api/v1/admin/content/{$id}/approve")->assertOk();
        $this->postJson("/api/v1/admin/content/{$id}/publish")->assertOk()->assertJsonPath('data.status', 'published');

        $this->getJson('/api/v1/public/services?market=sa&locale=en')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Enterprise platforms');
    }

    public function test_user_without_content_permission_cannot_list_content(): void
    {
        $user = User::query()->create([
            'name' => 'No Content Access',
            'email' => 'no-content@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);

        $this->withToken($user->createToken('test')->plainTextToken)
            ->getJson('/api/v1/admin/content?kind=service')
            ->assertForbidden();
    }

    public function test_content_manager_can_inspect_entry_revision_history(): void
    {
        $token = $this->tokenWithPermissions(['content.view']);
        $entry = ContentEntry::query()->create([
            'kind' => 'article',
            'slug' => 'revision-history-check',
            'status' => 'draft',
            'market_scope' => ['sa'],
        ]);
        $entry->translations()->create(['locale' => 'ar', 'title' => 'عنوان محفوظ', 'summary' => 'ملخص محفوظ']);
        $entry->revisions()->create([
            'version' => 1,
            'status' => 'draft',
            'snapshot' => ['slug' => $entry->slug, 'translations' => [['locale' => 'ar', 'title' => 'عنوان محفوظ']]],
            'created_at' => now(),
        ]);

        $this->withToken($token)
            ->getJson("/api/v1/admin/content/{$entry->id}/revisions")
            ->assertOk()
            ->assertJsonPath('data.0.version', 1)
            ->assertJsonPath('data.0.snapshot.slug', 'revision-history-check');
    }

    private function tokenWithPermissions(array $slugs): string
    {
        $user = User::query()->create([
            'name' => 'Content Manager',
            'email' => 'content-manager@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'Content Test Role', 'slug' => 'content-test-role']);

        foreach ($slugs as $slug) {
            $permission = Permission::query()->create([
                'name' => $slug,
                'slug' => $slug,
                'module' => 'content',
            ]);
            $role->permissions()->attach($permission);
        }

        $user->roles()->attach($role);

        return $user->createToken('content-test')->plainTextToken;
    }

    public function test_public_content_matrix_returns_the_requested_locale_for_both_markets(): void
    {
        $entry = ContentEntry::query()->create([
            'kind' => 'service',
            'slug' => 'market-aware-service',
            'status' => 'published',
            'market_scope' => ['sa', 'eg'],
            'published_at' => now(),
        ]);
        $entry->translations()->create(['locale' => 'ar', 'title' => 'خدمة إقليمية', 'summary' => 'وصف عربي']);
        $entry->translations()->create(['locale' => 'en', 'title' => 'Regional service', 'summary' => 'English summary']);

        foreach ([
            ['market' => 'sa', 'locale' => 'ar', 'title' => 'خدمة إقليمية'],
            ['market' => 'sa', 'locale' => 'en', 'title' => 'Regional service'],
            ['market' => 'eg', 'locale' => 'ar', 'title' => 'خدمة إقليمية'],
            ['market' => 'eg', 'locale' => 'en', 'title' => 'Regional service'],
        ] as $case) {
            $this->getJson('/api/v1/public/services/market-aware-service?market='.$case['market'].'&locale='.$case['locale'])
                ->assertOk()
                ->assertJsonPath('data.title', $case['title'])
                ->assertJsonPath('meta.market', $case['market'])
                ->assertJsonPath('meta.locale', $case['locale']);
        }

        $saOnly = ContentEntry::query()->create([
            'kind' => 'service',
            'slug' => 'sa-only-service',
            'status' => 'published',
            'market_scope' => ['sa'],
            'published_at' => now(),
        ]);
        $saOnly->translations()->create(['locale' => 'ar', 'title' => 'خدمة سعودية فقط', 'summary' => 'سعودية']);
        $saOnly->translations()->create(['locale' => 'en', 'title' => 'Saudi-only service', 'summary' => 'Saudi']);

        $this->getJson('/api/v1/public/services/sa-only-service?market=eg&locale=ar')->assertNotFound();
    }

}
