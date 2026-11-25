<?php

namespace Tests\Feature;

use App\Models\ContentEntry;
use App\Models\Page;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ScheduledPublishingTest extends TestCase
{
    use RefreshDatabase;

    public function test_approved_page_can_be_scheduled_only_with_complete_translations(): void
    {
        $token = $this->tokenWithPermission('pages.publish');
        $page = Page::query()->create([
            'slug' => 'scheduled-home',
            'type' => 'home',
            'status' => 'approved',
            'market_scope' => ['sa'],
        ]);
        $page->translations()->create(['locale' => 'ar', 'title' => 'الرئيسية', 'summary' => 'ملخص عربي']);
        $page->translations()->create(['locale' => 'en', 'title' => 'Home', 'summary' => 'English summary']);

        $this->withToken($token)->postJson('/api/v1/admin/pages/'.$page->id.'/schedule', [
            'publish_at' => now()->addHour()->toIso8601String(),
        ])->assertOk()->assertJsonPath('data.status', 'scheduled');

        $this->assertDatabaseHas('pages', ['id' => $page->id, 'status' => 'scheduled']);
    }

    public function test_approved_content_can_be_scheduled(): void
    {
        $token = $this->tokenWithPermission('content.publish');
        $entry = ContentEntry::query()->create([
            'kind' => 'service',
            'slug' => 'scheduled-service',
            'status' => 'approved',
            'market_scope' => ['sa'],
        ]);
        $entry->translations()->create(['locale' => 'ar', 'title' => 'خدمة مجدولة', 'summary' => 'ملخص عربي']);
        $entry->translations()->create(['locale' => 'en', 'title' => 'Scheduled service', 'summary' => 'English summary']);

        $this->withToken($token)->postJson('/api/v1/admin/content/'.$entry->id.'/schedule', [
            'publish_at' => now()->addHour()->toIso8601String(),
        ])->assertOk()->assertJsonPath('data.status', 'scheduled');
    }

    public function test_scheduler_promotes_due_pages_and_content_and_keeps_future_items_scheduled(): void
    {
        $source = Page::query()->create([
            'slug' => 'home',
            'type' => 'home',
            'status' => 'published',
            'market_scope' => ['sa'],
            'published_at' => now()->subDay(),
        ]);
        $scheduledPage = Page::query()->create([
            'slug' => 'home-draft-1',
            'type' => 'home',
            'status' => 'scheduled',
            'market_scope' => ['sa'],
            'source_page_id' => $source->id,
            'publish_slug' => 'home',
            'published_at' => now()->subMinute(),
        ]);
        $scheduledPage->translations()->create(['locale' => 'ar', 'title' => 'الرئيسية الجديدة', 'summary' => 'ملخص عربي']);
        $scheduledPage->translations()->create(['locale' => 'en', 'title' => 'New home', 'summary' => 'English summary']);

        $futurePage = Page::query()->create([
            'slug' => 'future-page',
            'type' => 'page',
            'status' => 'scheduled',
            'market_scope' => ['sa'],
            'published_at' => now()->addDay(),
        ]);

        $sourceEntry = ContentEntry::query()->create([
            'kind' => 'service',
            'slug' => 'due-service',
            'status' => 'published',
            'market_scope' => ['sa'],
            'published_at' => now()->subDay(),
        ]);
        $entry = ContentEntry::query()->create([
            'kind' => 'service',
            'slug' => 'due-service-draft',
            'status' => 'scheduled',
            'market_scope' => ['sa'],
            'source_entry_id' => $sourceEntry->id,
            'publish_slug' => 'due-service',
            'published_at' => now()->subMinute(),
        ]);
        $entry->translations()->create(['locale' => 'ar', 'title' => 'خدمة محدثة', 'summary' => 'ملخص']);
        $entry->translations()->create(['locale' => 'en', 'title' => 'Updated service', 'summary' => 'Summary']);

        Artisan::call('nds:publish-scheduled');

        $this->assertDatabaseHas('pages', ['id' => $source->id, 'status' => 'archived']);
        $this->assertDatabaseHas('pages', ['id' => $scheduledPage->id, 'slug' => 'home', 'status' => 'published']);
        $this->assertDatabaseHas('pages', ['id' => $futurePage->id, 'status' => 'scheduled']);
        $this->assertDatabaseHas('content_entries', ['id' => $sourceEntry->id, 'status' => 'archived']);
        $this->assertDatabaseHas('content_entries', ['id' => $entry->id, 'slug' => 'due-service', 'status' => 'published']);

        $pageSnapshot = $scheduledPage->revisions()->firstOrFail()->snapshot;
        $this->assertSame('الرئيسية الجديدة', $pageSnapshot['translations'][0]['title']);
        $contentSnapshot = $entry->revisions()->firstOrFail()->snapshot;
        $this->assertSame('خدمة محدثة', $contentSnapshot['translations'][0]['title']);

        $this->assertDatabaseHas('activity_logs', ['action' => 'SCHEDULED_PUBLISH', 'subject_type' => 'pages']);
        $this->assertDatabaseHas('activity_logs', ['action' => 'SCHEDULED_PUBLISH', 'subject_type' => 'content']);
    }

    private function tokenWithPermission(string $slug): string
    {
        $user = User::query()->create([
            'name' => 'Scheduler',
            'email' => 'scheduler-'.str_replace('.', '-', $slug).'@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'Scheduler Role', 'slug' => 'scheduler-'.str_replace('.', '-', $slug)]);
        $permission = Permission::query()->create(['name' => $slug, 'slug' => $slug, 'module' => 'publishing']);
        $role->permissions()->attach($permission);
        $user->roles()->attach($role);

        return $user->createToken('scheduler-test')->plainTextToken;
    }
}
