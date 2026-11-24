<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Page;
use Illuminate\Http\JsonResponse;

class PublicSitemapController extends Controller
{
    public function index(): JsonResponse
    {
        $pages = Page::query()
            ->where('slug', 'home')
            ->where('status', 'published')
            ->where(fn ($query) => $query->whereNull('published_at')->orWhere('published_at', '<=', now()))
            ->with(['translations' => fn ($query) => $query->whereIn('locale', ['ar', 'en'])])
            ->get();

        $items = collect();
        foreach ($pages as $page) {
            foreach ($page->market_scope ?? [] as $market) {
                foreach ($page->translations as $translation) {
                    $items->push([
                        'path' => '/'.$market.'/'.$translation->locale,
                        'last_modified' => $page->updated_at?->toAtomString(),
                    ]);
                }
            }
        }

        return response()->json(['data' => $items->unique('path')->values()]);
    }
}
