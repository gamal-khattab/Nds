<?php

namespace Tests\Feature;

use App\Models\ContentEntry;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Gate;
use Tests\TestCase;

class ContentDraftApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_published_content_can_be_copied_and_promoted_without_changing_the_live_slug(): void
    {
        $token = $this->tokenWithPermissions([
            'content.create',
            'content.view',
            'content.submit_review',
            'content.approve',
            'content.publish',
        ]);

        $actor = User::query()->where('email', 'content-draft-manager@example.test')->firstOrFail();
        $this->assertTrue($actor->hasPermission('content.create'));
        $this->assertTrue(Gate::forUser($actor)->allows('create', ContentEntry::class));

        $source = ContentEntry::query()->create([
            'kind' => 'service',
            'slug' => 'digital-transformation',
            'status' => 'published',
            'market_scope' => ['sa', 'eg'],
            'published_at' => now()->subDay(),
        ]);
        $source->translations()->create(['locale' => 'ar', 'title' => 'التحول الرقمي', 'summary' => 'ملخص عربي']);
        $source->translations()->create(['locale' => 'en', 'title' => 'Digital transformation', 'summary' => 'English summary']);

        $created = $this->withToken($token)
            ->postJson('/api/v1/admin/content/'.$source->id.'/create-draft')
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.publish_slug', 'digital-transformation');
        $draftId = $created->json('data.id');

        $this->postJson('/api/v1/admin/content/'.$draftId.'/submit-review')->assertOk();
        $this->postJson('/api/v1/admin/content/'.$draftId.'/approve')->assertOk();
        $this->postJson('/api/v1/admin/content/'.$draftId.'/publish')
            ->assertOk()
            ->assertJsonPath('data.slug', 'digital-transformation')
            ->assertJsonPath('data.status', 'published');

        $this->assertDatabaseHas('content_entries', ['id' => $source->id, 'status' => 'archived']);
        $this->assertDatabaseHas('content_entries', ['id' => $draftId, 'slug' => 'digital-transformation', 'status' => 'published']);
    }

    private function tokenWithPermissions(array $slugs): string
    {
        $user = User::query()->create([
            'name' => 'Content Manager',
            'email' => 'content-draft-manager@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'Content Test Role', 'slug' => 'content-draft-test-role']);

        foreach ($slugs as $slug) {
            $permission = Permission::query()->create([
                'name' => $slug,
                'slug' => $slug,
                'module' => 'content',
            ]);
            $role->permissions()->attach($permission);
        }

        $user->roles()->attach($role);

        return $user->createToken('content-draft-test')->plainTextToken;
    }

    public function test_published_content_revision_can_be_restored_as_a_new_draft(): void
    {
        $token = $this->tokenWithPermissions(['content.create', 'content.view']);
        $source = ContentEntry::query()->create([
            'kind' => 'service',
            'slug' => 'consulting',
            'status' => 'published',
            'market_scope' => ['sa'],
            'published_at' => now(),
        ]);
        $source->translations()->create(['locale' => 'ar', 'title' => 'Current service', 'summary' => 'Current summary']);
        $source->translations()->create(['locale' => 'en', 'title' => 'Current service EN', 'summary' => 'Current summary EN']);

        $revision = $source->revisions()->create([
            'version' => 1,
            'status' => 'published',
            'snapshot' => [
                'kind' => 'service',
                'market_scope' => ['sa', 'eg'],
                'translations' => [
                    ['locale' => 'ar', 'title' => 'Older service', 'summary' => 'Older Arabic summary'],
                    ['locale' => 'en', 'title' => 'Older service EN', 'summary' => 'Older English summary'],
                ],
            ],
            'created_by' => null,
            'created_at' => now()->subDay(),
        ]);

        $response = $this->withToken($token)
            ->postJson('/api/v1/admin/content/'.$source->id.'/revisions/'.$revision->id.'/restore')
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.publish_slug', 'consulting');

        $this->assertDatabaseHas('content_entries', ['id' => $source->id, 'slug' => 'consulting', 'status' => 'published']);
        $this->assertDatabaseHas('content_entry_translations', ['content_entry_id' => $response->json('data.id'), 'locale' => 'en', 'title' => 'Older service EN']);
    }



    public function test_content_revision_restore_rejects_a_revision_owned_by_another_entry(): void
    {
        $token = $this->tokenWithPermissions(['content.create', 'content.view']);
        $entry = ContentEntry::query()->create([
            'kind' => 'service',
            'slug' => 'live-service',
            'status' => 'published',
            'market_scope' => ['sa'],
        ]);
        $otherEntry = ContentEntry::query()->create([
            'kind' => 'service',
            'slug' => 'other-service',
            'status' => 'published',
            'market_scope' => ['sa'],
        ]);
        $revision = $otherEntry->revisions()->create([
            'version' => 1,
            'status' => 'published',
            'snapshot' => ['translations' => [['locale' => 'ar', 'title' => 'Wrong owner']]],
            'created_at' => now(),
        ]);

        $this->withToken($token)
            ->postJson('/api/v1/admin/content/'.$entry->id.'/revisions/'.$revision->id.'/restore')
            ->assertNotFound();

        $this->assertDatabaseCount('content_entries', 2);
    }


}
