<?php

namespace Tests\Feature;

use App\Models\ContentEntry;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ContentDraftApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_published_content_can_be_copied_and_promoted_without_changing_the_live_slug(): void
    {
        $user = User::query()->create([
            'name' => 'Content Publisher',
            'email' => 'content-publisher@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'Content Publisher', 'slug' => 'content-publisher-test']);
        $permissions = [];
        foreach (['content.create', 'content.view', 'content.submit_review', 'content.approve', 'content.publish'] as $slug) {
            $permissions[] = Permission::query()->create(['name' => $slug, 'slug' => $slug, 'module' => 'content'])->id;
        }
        $role->permissions()->attach($permissions);
        $token = $user->createToken('content-draft-test')->plainTextToken;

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
}
