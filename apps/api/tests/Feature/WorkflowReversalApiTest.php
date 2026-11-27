<?php

namespace Tests\Feature;

use App\Models\ContentEntry;
use App\Models\Page;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class WorkflowReversalApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_content_can_be_returned_unscheduled_archived_and_unarchived(): void
    {
        $this->seed();
        $token = $this->superAdmin()->createToken('test')->plainTextToken;
        $entry = ContentEntry::query()->create([
            'kind' => 'service', 'slug' => 'reversible', 'status' => 'in_review', 'market_scope' => ['sa'],
        ]);
        $url = '/api/v1/admin/content/'.$entry->id;

        $this->withToken($token)->postJson($url.'/return-to-draft')->assertOk()->assertJsonPath('data.status', 'draft');
        $this->postJson($url.'/return-to-draft')->assertConflict();

        $entry->update(['status' => 'scheduled', 'published_at' => now()->addDay()]);
        $this->postJson($url.'/unschedule')->assertOk()
            ->assertJsonPath('data.status', 'approved')
            ->assertJsonPath('data.published_at', null);

        $this->postJson($url.'/archive')->assertOk()->assertJsonPath('data.status', 'archived');
        $this->postJson($url.'/unarchive')->assertOk()->assertJsonPath('data.status', 'draft');
    }

    public function test_pages_can_be_returned_to_draft_and_unarchived(): void
    {
        $this->seed();
        $token = $this->superAdmin()->createToken('test')->plainTextToken;
        $page = Page::query()->create([
            'slug' => 'reversible', 'type' => 'page', 'status' => 'approved', 'market_scope' => ['sa'],
        ]);
        $url = '/api/v1/admin/pages/'.$page->id;

        $this->withToken($token)->postJson($url.'/return-to-draft')->assertOk()->assertJsonPath('data.status', 'draft');
        $this->postJson($url.'/archive')->assertOk();
        $this->postJson($url.'/unarchive')->assertOk()->assertJsonPath('data.status', 'draft');
    }

    public function test_unarchived_draft_still_replaces_the_live_version(): void
    {
        $this->seed();
        $token = $this->superAdmin()->createToken('test')->plainTextToken;
        $live = ContentEntry::query()->create([
            'kind' => 'service', 'slug' => 'erp', 'status' => 'published', 'market_scope' => ['sa'], 'published_at' => now(),
        ]);
        $draftId = $this->withToken($token)->postJson('/api/v1/admin/content/'.$live->id.'/create-draft')
            ->assertCreated()->json('data.id');

        $this->postJson('/api/v1/admin/content/'.$draftId.'/archive')->assertOk();
        $this->postJson('/api/v1/admin/content/'.$draftId.'/unarchive')->assertOk()
            ->assertJsonPath('data.publish_slug', 'erp')
            ->assertJsonPath('data.source_entry_id', $live->id);
    }

    public function test_unarchiving_a_replaced_version_targets_the_original_url(): void
    {
        $this->seed();
        $token = $this->superAdmin()->createToken('test')->plainTextToken;
        $old = ContentEntry::query()->create([
            'kind' => 'service', 'slug' => 'placeholder', 'status' => 'archived', 'market_scope' => ['sa'],
        ]);
        $old->update(['slug' => 'archived-'.$old->id.'-erp']);
        $live = ContentEntry::query()->create([
            'kind' => 'service', 'slug' => 'erp', 'status' => 'published', 'market_scope' => ['sa'], 'published_at' => now(),
        ]);

        $this->withToken($token)->postJson('/api/v1/admin/content/'.$old->id.'/unarchive')->assertOk()
            ->assertJsonPath('data.publish_slug', 'erp')
            ->assertJsonPath('data.source_entry_id', $live->id);
    }

    public function test_reverse_actions_require_permission(): void
    {
        $user = $this->user('nobody@example.test');
        $entry = ContentEntry::query()->create([
            'kind' => 'service', 'slug' => 'locked', 'status' => 'in_review', 'market_scope' => ['sa'],
        ]);

        $this->withToken($user->createToken('test')->plainTextToken);
        foreach (['return-to-draft', 'unschedule', 'archive', 'unarchive'] as $action) {
            $this->postJson('/api/v1/admin/content/'.$entry->id.'/'.$action)->assertForbidden();
        }
    }

    public function test_one_broken_scheduled_item_does_not_block_the_others(): void
    {
        $source = ContentEntry::query()->create([
            'kind' => 'service', 'slug' => 'moved', 'status' => 'archived', 'market_scope' => ['sa'],
        ]);
        $broken = ContentEntry::query()->create([
            'kind' => 'service', 'slug' => 'broken-draft', 'status' => 'scheduled', 'market_scope' => ['sa'],
            'source_entry_id' => $source->id, 'publish_slug' => 'original', 'published_at' => now()->subMinute(),
        ]);
        $healthy = ContentEntry::query()->create([
            'kind' => 'service', 'slug' => 'healthy', 'status' => 'scheduled', 'market_scope' => ['sa'],
            'published_at' => now()->subMinute(),
        ]);

        Artisan::call('nds:publish-scheduled');

        $this->assertDatabaseHas('content_entries', ['id' => $healthy->id, 'status' => 'published']);
        $this->assertDatabaseHas('content_entries', ['id' => $broken->id, 'status' => 'approved']);
        $this->assertDatabaseHas('activity_logs', ['action' => 'SCHEDULED_PUBLISH_FAILED', 'subject_id' => (string) $broken->id]);
    }

    public function test_disabled_account_loses_its_tokens_and_cannot_sign_in(): void
    {
        $this->seed();
        $admin = $this->superAdmin();
        $target = $this->user('leaver@example.test');
        $target->createToken('open-session');

        $this->withToken($admin->createToken('test')->plainTextToken)
            ->patchJson('/api/v1/admin/users/'.$target->id, ['is_active' => false])
            ->assertOk();

        $this->assertSame(0, $target->tokens()->count());
        $this->postJson('/api/v1/auth/login', [
            'email' => 'leaver@example.test', 'password' => 'Local-Test-Password-123!',
        ])->assertUnprocessable();
        $this->assertDatabaseHas('activity_logs', ['action' => 'LOGIN_FAILED', 'subject_id' => (string) $target->id]);

        $this->patchJson('/api/v1/admin/users/'.$admin->id, ['is_active' => false])
            ->assertUnprocessable()->assertJsonValidationErrors(['is_active']);
    }

    public function test_command_creates_only_the_first_super_admin(): void
    {
        $this->seed();

        $this->artisan('nds:create-super-admin', ['email' => 'Owner@Example.test'])
            ->expectsQuestion('Password (14 characters minimum)', 'A-Very-Strong-Test-Password')
            ->expectsQuestion('Confirm password', 'A-Very-Strong-Test-Password')
            ->assertSuccessful();

        $this->assertDatabaseHas('users', ['email' => 'owner@example.test']);
        $this->artisan('nds:create-super-admin', ['email' => 'second@example.test'])->assertFailed();
    }

    private function superAdmin(): User
    {
        $user = $this->user('workflow-admin@example.test');
        $user->roles()->attach(Role::query()->where('slug', 'super-admin')->firstOrFail());

        return $user;
    }

    private function user(string $email): User
    {
        return User::query()->create([
            'name' => 'Workflow User',
            'email' => $email,
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
    }
}
