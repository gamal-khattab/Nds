<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ContentEntry;
use App\Models\Page;
use Illuminate\Http\JsonResponse;

class PublicSitemapController extends Controller
{
    public function index(): JsonResponse
    {
        $items = collect();

        $pages = Page::query()
            ->where('status', 'published')
            ->where(fn ($query) => $query->whereNull('published_at')->orWhere('published_at', '<=', now()))
            ->with(['translations' => fn ($query) => $query->whereIn('locale', ['ar', 'en'])])
            ->get();

        foreach ($pages as $page) {
            foreach ($page->market_scope ?? [] as $market) {
                foreach ($page->translations as $translation) {
                    $path = $page->slug === 'home'
                        ? '/'.$market.'/'.$translation->locale
                        : '/'.$market.'/'.$translation->locale.'/'.$page->slug;
                    $items->push([
                        'path' => $path,
                        'last_modified' => $page->updated_at?->toAtomString(),
                    ]);
                }
            }
        }

        $collections = [
            'service' => 'services',
            'industry' => 'industries',
            'project' => 'projects',
            'article' => 'articles',
        ];

        $entries = ContentEntry::query()
            ->where('status', 'published')
            ->where(fn ($query) => $query->whereNull('published_at')->orWhere('published_at', '<=', now()))
            ->with(['translations' => fn ($query) => $query->whereIn('locale', ['ar', 'en'])])
            ->get();

        foreach ($entries as $entry) {
            $collection = $collections[$entry->kind] ?? null;
            if (! $collection) {
                continue;
            }

            foreach ($entry->market_scope ?? [] as $market) {
                foreach ($entry->translations as $translation) {
                    $items->push([
                        'path' => '/'.$market.'/'.$translation->locale.'/'.$collection,
                        'last_modified' => null,
                    ]);
                    $items->push([
                        'path' => '/'.$market.'/'.$translation->locale.'/'.$collection.'/'.$entry->slug,
                        'last_modified' => $entry->updated_at?->toAtomString(),
                    ]);
                }
            }
        }

        return response()->json(['data' => $items->unique('path')->values()]);
    }
}
