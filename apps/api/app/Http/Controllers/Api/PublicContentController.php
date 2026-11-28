<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ContentEntry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicContentController extends Controller
{
    public function show(Request $request, string $collection, string $slug): JsonResponse
    {
        $validated = $request->validate([
            'market' => ['required', 'string', 'in:sa,eg'],
            'locale' => ['required', 'string', 'in:ar,en'],
        ]);

        $kind = [
            'services' => 'service',
            'industries' => 'industry',
            'projects' => 'project',
            'articles' => 'article',
        ][$collection] ?? null;

        if (! $kind) {
            return response()->json(['message' => 'Unknown content collection.'], 404);
        }

        $entry = ContentEntry::query()
            ->where('kind', $kind)
            ->where('slug', $slug)
            ->where('status', 'published')
            ->whereJsonContains('market_scope', $validated['market'])
            ->where(fn ($query) => $query->whereNull('published_at')->orWhere('published_at', '<=', now()))
            ->with(['translations' => fn ($query) => $query->where('locale', $validated['locale']), 'featuredMedia.translations'])
            ->first();

        $translation = $entry?->translations->first();
        if (! $entry || ! $translation) {
            return response()->json([
                'message' => 'Published content is not available for the requested market and locale.',
                'market' => $validated['market'],
                'locale' => $validated['locale'],
            ], 404);
        }

        return response()->json([
            'data' => [
                'id' => $entry->id,
                'slug' => $entry->slug,
                'kind' => $entry->kind,
                'featured' => $entry->featured,
                'image' => $entry->featuredMedia?->publicImage($validated['locale']),
                'title' => $translation->title,
                'summary' => $translation->summary,
                'body' => $translation->body,
                'seo_title' => $translation->seo_title,
                'seo_description' => $translation->seo_description,
            ],
            'meta' => [
                'market' => $validated['market'],
                'locale' => $validated['locale'],
            ],
        ]);
    }

    public function index(Request $request, string $collection): JsonResponse
    {
        $validated = $request->validate([
            'market' => ['required', 'string', 'in:sa,eg'],
            'locale' => ['required', 'string', 'in:ar,en'],
        ]);

        $kind = [
            'services' => 'service',
            'industries' => 'industry',
            'projects' => 'project',
            'articles' => 'article',
        ][$collection] ?? null;

        if (! $kind) {
            return response()->json(['message' => 'Unknown content collection.'], 404);
        }

        $entries = ContentEntry::query()
            ->where('kind', $kind)
            ->where('status', 'published')
            ->whereJsonContains('market_scope', $validated['market'])
            ->where(fn ($query) => $query->whereNull('published_at')->orWhere('published_at', '<=', now()))
            ->with(['translations' => fn ($query) => $query->where('locale', $validated['locale']), 'featuredMedia.translations'])
            ->orderBy('sort_order')
            ->latest('published_at')
            ->get()
            ->filter(fn (ContentEntry $entry) => $entry->translations->isNotEmpty())
            ->values()
            ->map(function (ContentEntry $entry) use ($validated): array {
                $translation = $entry->translations->first();

                return [
                    'id' => $entry->id,
                    'slug' => $entry->slug,
                    'kind' => $entry->kind,
                    'featured' => $entry->featured,
                    'image' => $entry->featuredMedia?->publicImage($validated['locale']),
                    'title' => $translation->title,
                    'summary' => $translation->summary,
                    'body' => $translation->body,
                    'seo_title' => $translation->seo_title,
                    'seo_description' => $translation->seo_description,
                ];
            });

        return response()->json([
            'data' => $entries,
            'meta' => [
                'market' => $validated['market'],
                'locale' => $validated['locale'],
                'count' => $entries->count(),
            ],
        ]);
    }
}
