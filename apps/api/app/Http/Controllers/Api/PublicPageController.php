<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Page;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicPageController extends Controller
{
    public function show(Request $request, string $slug): JsonResponse
    {
        $validated = $request->validate([
            'market' => ['required', 'string', 'in:sa,eg'],
            'locale' => ['required', 'string', 'in:ar,en'],
        ]);

        if ($slug === 'home') {
            return response()->json(['message' => 'Use the localized home route.'], 404);
        }

        $page = Page::query()
            ->where('slug', $slug)
            ->where('status', 'published')
            ->whereJsonContains('market_scope', $validated['market'])
            ->where(fn ($query) => $query->whereNull('published_at')->orWhere('published_at', '<=', now()))
            ->with(['translations' => fn ($query) => $query->where('locale', $validated['locale'])])
            ->first();

        $translation = $page?->translations->first();

        if (! $page || ! $translation) {
            return response()->json([
                'message' => 'Published page is not available for the requested market and locale.',
                'market' => $validated['market'],
                'locale' => $validated['locale'],
            ], 404);
        }

        $settings = SiteSetting::query()
            ->where('market', $validated['market'])
            ->where('locale', $validated['locale'])
            ->first()?->settings ?? [];

        return response()->json([
            'data' => [
                'id' => $page->id,
                'slug' => $page->slug,
                'type' => $page->type,
                'brand_name' => data_get($settings, 'brand_name', 'NDS Technology'),
                'site_settings' => $settings,
                'navigation' => data_get($translation->body, 'navigation', []),
                'title' => $translation->title,
                'summary' => $translation->summary,
                'body' => $translation->body,
                'seo_title' => $translation->seo_title,
                'seo_description' => $translation->seo_description,
                'footer_text' => data_get($translation->body, 'footer_text'),
                'updated_at' => $page->updated_at?->toAtomString(),
            ],
            'meta' => [
                'market' => $validated['market'],
                'locale' => $validated['locale'],
            ],
        ]);
    }
}
