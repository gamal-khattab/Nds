<?php

namespace Tests\Feature;

use App\Models\ContentEntry;
use App\Models\Page;
use App\Models\SiteSetting;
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
            'body' => ['content' => 'تفاصيل الصفحة الرئيسية بالعربية.'],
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
            ->assertJsonPath('data.body_content', 'تفاصيل الصفحة الرئيسية بالعربية.')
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



    public function test_public_sitemap_includes_only_live_localized_content_detail_urls(): void
    {
        $entry = ContentEntry::query()->create([
            'kind' => 'service',
            'slug' => 'digital-transformation',
            'status' => 'published',
            'market_scope' => ['sa', 'eg'],
            'published_at' => now(),
        ]);
        $entry->translations()->create(['locale' => 'ar', 'title' => 'التحول الرقمي', 'summary' => 'خدمة عربية']);
        $entry->translations()->create(['locale' => 'en', 'title' => 'Digital transformation', 'summary' => 'English service']);

        $draft = ContentEntry::query()->create([
            'kind' => 'article',
            'slug' => 'draft-article',
            'status' => 'draft',
            'market_scope' => ['sa'],
        ]);
        $draft->translations()->create(['locale' => 'ar', 'title' => 'مسودة', 'summary' => 'غير منشورة']);

        $response = $this->getJson('/api/v1/public/sitemap')
            ->assertOk()
            ->assertJsonCount(8, 'data');

        foreach ([
            '/sa/ar/services/digital-transformation',
            '/sa/en/services/digital-transformation',
            '/eg/ar/services/digital-transformation',
            '/eg/en/services/digital-transformation',
        ] as $path) {
            $response->assertJsonFragment(['path' => $path]);
        }
        $response->assertJsonFragment(['path' => '/sa/ar/services']);

        $response->assertJsonMissing(['path' => '/sa/ar/articles/draft-article']);
    }


    public function test_public_custom_page_is_resolved_by_slug_market_and_locale(): void
    {
        $page = Page::query()->create([
            'slug' => 'about-us',
            'type' => 'page',
            'status' => 'published',
            'market_scope' => ['sa', 'eg'],
            'published_at' => now(),
        ]);
        $page->translations()->create([
            'locale' => 'ar',
            'title' => 'من نحن',
            'summary' => 'نبذة عن الشركة باللغة العربية.',
            'body' => ['content' => 'محتوى الصفحة العربية.'],
            'seo_title' => 'من نحن | NDS',
        ]);
        $page->translations()->create([
            'locale' => 'en',
            'title' => 'About us',
            'summary' => 'About the company in English.',
            'body' => ['content' => 'English page body.'],
        ]);

        $this->getJson('/api/v1/public/pages/about-us?market=sa&locale=ar')
            ->assertOk()
            ->assertJsonPath('data.title', 'من نحن')
            ->assertJsonPath('data.body.content', 'محتوى الصفحة العربية.')
            ->assertJsonMissing(['title' => 'About us']);

        $this->getJson('/api/v1/public/pages/about-us?market=eg&locale=en')
            ->assertOk()
            ->assertJsonPath('data.title', 'About us');

        $this->getJson('/api/v1/public/pages/about-us?market=sa&locale=fr')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['locale']);
    }

    public function test_public_sitemap_includes_published_custom_page_routes(): void
    {
        $page = Page::query()->create([
            'slug' => 'about-us',
            'type' => 'page',
            'status' => 'published',
            'market_scope' => ['sa'],
            'published_at' => now(),
        ]);
        $page->translations()->create(['locale' => 'ar', 'title' => 'من نحن']);
        $page->translations()->create(['locale' => 'en', 'title' => 'About us']);

        $this->getJson('/api/v1/public/sitemap')
            ->assertOk()
            ->assertJsonFragment(['path' => '/sa/ar/about-us'])
            ->assertJsonFragment(['path' => '/sa/en/about-us']);
    }


    public function test_homepage_resolves_all_four_market_locale_combinations_without_cross_leakage(): void
    {
        $page = Page::query()->create([
            'slug' => 'home',
            'type' => 'home',
            'status' => 'published',
            'market_scope' => ['sa', 'eg'],
            'published_at' => now(),
        ]);
        $page->translations()->create(['locale' => 'ar', 'title' => 'الرئيسية العربية', 'summary' => 'ملخص عربي']);
        $page->translations()->create(['locale' => 'en', 'title' => 'English homepage', 'summary' => 'English summary']);

        foreach ([
            ['market' => 'sa', 'locale' => 'ar', 'brand' => 'NDS Saudi Arabic', 'title' => 'الرئيسية العربية'],
            ['market' => 'sa', 'locale' => 'en', 'brand' => 'NDS Saudi English', 'title' => 'English homepage'],
            ['market' => 'eg', 'locale' => 'ar', 'brand' => 'NDS Egypt Arabic', 'title' => 'الرئيسية العربية'],
            ['market' => 'eg', 'locale' => 'en', 'brand' => 'NDS Egypt English', 'title' => 'English homepage'],
        ] as $case) {
            SiteSetting::query()->create([
                'market' => $case['market'],
                'locale' => $case['locale'],
                'settings' => ['brand_name' => $case['brand']],
            ]);

            $this->getJson('/api/v1/public/site?market='.$case['market'].'&locale='.$case['locale'])
                ->assertOk()
                ->assertJsonPath('data.hero.title', $case['title'])
                ->assertJsonPath('data.brand_name', $case['brand'])
                ->assertJsonPath('meta.market', $case['market'])
                ->assertJsonPath('meta.locale', $case['locale']);
        }
    }

}
