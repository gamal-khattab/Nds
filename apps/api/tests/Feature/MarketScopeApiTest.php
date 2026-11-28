<?php

namespace Tests\Feature;

use App\Models\ContactLead;
use App\Models\ContentEntry;
use App\Models\Page;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MarketScopeApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_lists_and_records_are_limited_to_the_accounts_market(): void
    {
        $sa = $this->entry('saudi', ['sa']);
        $eg = $this->entry('egypt', ['eg']);
        $shared = $this->entry('shared', ['sa', 'eg']);
        $this->actingWith($this->user(['sa']));

        $slugs = collect($this->getJson('/api/v1/admin/content?kind=service')->assertOk()->json('data'))->pluck('slug');
        $this->assertEqualsCanonicalizing(['saudi', 'shared'], $slugs->all());

        $this->getJson('/api/v1/admin/content/'.$sa->id)->assertOk();
        $this->getJson('/api/v1/admin/content/'.$eg->id)->assertForbidden();
        $this->getJson('/api/v1/admin/content/'.$shared->id)->assertOk();
        $this->postJson('/api/v1/admin/content/'.$shared->id.'/archive')->assertForbidden();
        $this->postJson('/api/v1/admin/content/'.$eg->id.'/archive')->assertForbidden();
        $this->postJson('/api/v1/admin/content/'.$sa->id.'/archive')->assertOk();
    }

    public function test_content_cannot_be_created_or_moved_into_another_market(): void
    {
        $this->actingWith($this->user(['sa']));
        $payload = ['kind' => 'service', 'slug' => 'new-one', 'market_scope' => ['sa', 'eg'], 'translations' => ['en' => ['title' => 'New']]];

        $this->postJson('/api/v1/admin/content', $payload)->assertForbidden();
        $id = $this->postJson('/api/v1/admin/content', ['market_scope' => ['sa']] + $payload)->assertCreated()->json('data.id');
        $this->patchJson('/api/v1/admin/content/'.$id, ['market_scope' => ['eg']])->assertForbidden();
        $this->postJson('/api/v1/admin/pages', [
            'slug' => 'eg-page', 'market_scope' => ['eg'], 'translations' => ['en' => ['title' => 'Egypt']],
        ])->assertForbidden();
    }

    public function test_a_narrowed_draft_cannot_replace_a_page_shared_with_another_market(): void
    {
        $live = Page::query()->create(['slug' => 'about', 'type' => 'page', 'status' => 'published', 'market_scope' => ['sa', 'eg'], 'published_at' => now()]);
        $draft = Page::query()->create([
            'slug' => 'about-draft', 'type' => 'page', 'status' => 'approved', 'market_scope' => ['sa'],
            'source_page_id' => $live->id, 'publish_slug' => 'about',
        ]);
        $this->actingWith($this->user(['sa']));

        $this->postJson('/api/v1/admin/pages/'.$live->id.'/create-draft')->assertForbidden();
        $this->postJson('/api/v1/admin/pages/'.$draft->id.'/publish')->assertForbidden();
        $this->postJson('/api/v1/admin/pages/'.$draft->id.'/schedule', ['publish_at' => now()->addDay()->toIso8601String()])->assertForbidden();
        $this->assertSame('published', $live->fresh()->status);
    }

    public function test_leads_settings_and_dashboard_are_limited_to_the_market(): void
    {
        $this->entry('egypt', ['eg']);
        $sa = $this->lead('sa');
        $eg = $this->lead('eg');
        $this->actingWith($this->user(['sa']));

        $this->getJson('/api/v1/admin/leads')->assertOk()->assertJsonPath('total', 1)->assertJsonPath('data.0.id', $sa->id);
        $this->patchJson('/api/v1/admin/leads/'.$eg->id, ['status' => 'closed'])->assertForbidden();
        $this->getJson('/api/v1/admin/settings?market=eg&locale=ar')->assertForbidden();
        $this->putJson('/api/v1/admin/settings', ['market' => 'eg', 'locale' => 'ar', 'settings' => ['brand_name' => 'X']])->assertForbidden();
        $this->putJson('/api/v1/admin/settings', ['market' => 'sa', 'locale' => 'ar', 'settings' => ['brand_name' => 'X']])->assertOk();
        $this->getJson('/api/v1/admin/dashboard/overview')->assertOk()
            ->assertJsonPath('data.leads.total', 1)
            ->assertJsonPath('data.content.total', 0)
            ->assertJsonPath('data.activity', []);
    }

    public function test_a_restricted_account_loses_global_permissions(): void
    {
        $user = $this->user(['eg']);
        $this->actingWith($user);

        $permissions = $this->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('data.markets', ['eg'])->json('data.permissions');
        $this->assertEmpty(array_intersect($permissions, User::GLOBAL_PERMISSIONS));

        $this->patchJson('/api/v1/admin/users/'.$user->id, ['markets' => null])->assertForbidden();
        $this->getJson('/api/v1/admin/activity')->assertForbidden();
        $this->postJson('/api/v1/admin/redirects', ['source_path' => '/a', 'destination_path' => '/b', 'status_code' => 301])->assertForbidden();
    }

    public function test_only_unrestricted_accounts_assign_markets_and_not_to_themselves(): void
    {
        $admin = $this->user(null);
        $other = $this->user(null, 'other@example.test');
        $this->actingWith($admin);

        $this->patchJson('/api/v1/admin/users/'.$admin->id, ['markets' => ['sa']])
            ->assertUnprocessable()->assertJsonValidationErrors(['markets']);
        $this->patchJson('/api/v1/admin/users/'.$other->id, ['markets' => ['sa']])
            ->assertOk()->assertJsonPath('data.markets', ['sa']);
        $this->patchJson('/api/v1/admin/users/'.$other->id, ['markets' => null])
            ->assertOk()->assertJsonPath('data.markets', null);
    }

    public function test_a_scheduled_publication_is_refused_when_it_would_now_affect_another_market(): void
    {
        $live = Page::query()->create(['slug' => 'about', 'type' => 'page', 'status' => 'published', 'market_scope' => ['sa'], 'published_at' => now()]);
        $draft = Page::query()->create([
            'slug' => 'about-draft', 'type' => 'page', 'status' => 'approved', 'market_scope' => ['sa'],
            'source_page_id' => $live->id, 'publish_slug' => 'about',
        ]);
        $draft->translations()->create(['locale' => 'ar', 'title' => 'عنوان', 'summary' => 'ملخص']);
        $draft->translations()->create(['locale' => 'en', 'title' => 'Title', 'summary' => 'Summary']);
        $this->actingWith($this->user(['sa']));
        $this->postJson('/api/v1/admin/pages/'.$draft->id.'/schedule', ['publish_at' => now()->addHour()->toIso8601String()])->assertOk();

        $live->update(['market_scope' => ['sa', 'eg']]);
        $this->travel(2)->hours();
        $this->artisan('nds:publish-scheduled')->assertFailed();

        $this->assertSame('published', $live->fresh()->status);
        $this->assertSame('approved', $draft->fresh()->status);
    }

    public function test_archive_slugs_are_reserved(): void
    {
        $this->actingWith($this->user(null));

        $this->postJson('/api/v1/admin/content', [
            'kind' => 'service', 'slug' => 'archived-7-erp', 'market_scope' => ['sa'], 'translations' => ['en' => ['title' => 'X']],
        ])->assertUnprocessable()->assertJsonValidationErrors(['slug']);
    }

    private function user(?array $markets, string $email = 'scoped@example.test'): User
    {
        $user = User::query()->create([
            'name' => 'Scoped', 'email' => $email, 'password' => 'Local-Test-Password-123!', 'markets' => $markets,
        ]);
        $user->roles()->attach(Role::query()->where('slug', 'website-administrator')->firstOrFail());

        return $user;
    }

    private function actingWith(User $user): void
    {
        $this->withToken($user->createToken('test')->plainTextToken);
    }

    private function entry(string $slug, array $markets): ContentEntry
    {
        return ContentEntry::query()->create(['kind' => 'service', 'slug' => $slug, 'status' => 'draft', 'market_scope' => $markets]);
    }

    private function lead(string $market): ContactLead
    {
        return ContactLead::query()->create([
            'name' => 'Lead', 'email' => $market.'@example.test', 'market' => $market, 'locale' => 'ar',
            'message' => 'A test inquiry message.', 'status' => 'new', 'consent_at' => now(), 'source' => 'website',
        ]);
    }
}
