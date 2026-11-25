<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Page;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicSiteController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'market' => ['required', 'string', 'in:sa,eg'],
            'locale' => ['required', 'string', 'in:ar,en'],
        ]);

        $page = Page::query()
            ->where('slug', 'home')
            ->where('status', 'published')
            ->whereJsonContains('market_scope', $validated['market'])
            ->where(fn ($query) => $query
                ->whereNull('published_at')
                ->orWhere('published_at', '<=', now()))
            ->with(['translations' => fn ($query) => $query
                ->where('locale', $validated['locale'])])
            ->first();

        $translation = $page?->translations->first();

        if (! $page || ! $translation) {
            return response()->json([
                'message' => 'Published content is not available for the requested market and locale.',
                'market' => $validated['market'],
                'locale' => $validated['locale'],
            ], 404);
        }

        $body = $translation->body ?? [];
        $siteSettings = SiteSetting::query()
            ->where('market', $validated['market'])
            ->where('locale', $validated['locale'])
            ->first()?->settings ?? [];

        return response()->json([
            'data' => [
                'brand_name' => data_get($siteSettings, 'brand_name', data_get($body, 'brand_name', 'NDS Technology')),
                'tagline' => data_get($siteSettings, 'tagline'),
                'site_settings' => $siteSettings,
                'body_content' => data_get($body, 'content', data_get($body, 'text')),
                'navigation' => data_get($body, 'navigation', []),
                'hero' => [
                    'eyebrow' => data_get($body, 'hero.eyebrow'),
                    'title' => $translation->title,
                    'summary' => $translation->summary,
                    'seo_title' => $translation->seo_title,
                    'seo_description' => $translation->seo_description,
                    'primary_cta_label' => data_get($body, 'hero.primary_cta_label'),
                    'primary_cta_url' => data_get($body, 'hero.primary_cta_url'),
                ],
                'footer_text' => data_get($body, 'footer_text'),
            ],
            'meta' => [
                'market' => $validated['market'],
                'locale' => $validated['locale'],
            ],
        ]);
    }
}
