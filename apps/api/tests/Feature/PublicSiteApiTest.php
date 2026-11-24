<?php

namespace Tests\Feature;

use App\Models\ContentEntry;
use App\Models\Page;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicSiteApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_api_health_endpoint_returns_service_status(): void
    {
        $this->getJson('/api/v1/health')
            ->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('service', 'nds-technology-api');
    }

    public function test_public_site_requires_a_supported_market_and_locale(): void
    {
        $this->getJson('/api/v1/public/site')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['market', 'locale']);
    }

    public function test_public_site_returns_only_the_requested_translation(): void
    {
        $page = Page::query()->create([
            'slug' => 'home',
            'type' => 'home',
            'status' => 'published',
            'market_scope' => ['sa'],
        ]);

        $page->translations()->create([
            'locale' => 'ar',
            'title' => 'حلول تقنية تصنع أثرًا',
            'summary' => 'محتوى الصفحة باللغة العربية.',
            'seo_title' => 'عنوان محركات البحث بالعربية',
            'seo_description' => 'وصف محركات البحث بالعربية',
        ]);
        $page->translations()->create([
            'locale' => 'en',
            'title' => 'Technology that makes an impact',
            'summary' => 'The English page content.',
        ]);

        $this->getJson('/api/v1/public/site?market=sa&locale=ar')
            ->assertOk()
            ->assertJsonPath('data.hero.title', 'حلول تقنية تصنع أثرًا')
            ->assertJsonPath('data.hero.seo_title', 'عنوان محركات البحث بالعربية')
            ->assertJsonPath('data.site_settings', [])
            ->assertJsonMissing(['title' => 'Technology that makes an impact']);

        $this->getJson('/api/v1/public/site?market=sa&locale=en')
            ->assertOk()
            ->assertJsonPath('data.hero.title', 'Technology that makes an impact')
            ->assertJsonMissing(['title' => 'حلول تقنية تصنع أثرًا']);
    }

    public function test_public_site_never_falls_back_when_translation_is_missing(): void
    {
        $page = Page::query()->create([
            'slug' => 'home',
            'type' => 'home',
            'status' => 'published',
            'market_scope' => ['sa'],
        ]);

        $page->translations()->create([
            'locale' => 'ar',
            'title' => 'الصفحة الرئيسية',
            'summary' => 'محتوى عربي فقط.',
        ]);

        $this->getJson('/api/v1/public/site?market=sa&locale=en')
            ->assertNotFound()
            ->assertJsonPath('locale', 'en');
    }

    public function test_public_sitemap_lists_only_published_market_locale_combinations(): void
    {
        $page = \App\Models\Page::query()->create([
            'slug' => 'home',
            'type' => 'home',
            'status' => 'published',
            'market_scope' => ['sa'],
            'published_at' => now(),
        ]);
        $page->translations()->create([
            'locale' => 'ar',
            'title' => 'الرئيسية',
            'summary' => 'محتوى عربي.',
        ]);

        $this->getJson('/api/v1/public/sitemap')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.path', '/sa/ar');
    }


}
