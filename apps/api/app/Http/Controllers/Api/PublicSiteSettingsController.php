<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicSiteSettingsController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'market' => ['required', 'string', 'in:sa,eg'],
            'locale' => ['required', 'string', 'in:ar,en'],
        ]);

        $settings = SiteSetting::query()
            ->where('market', $validated['market'])
            ->where('locale', $validated['locale'])
            ->first()?->settings ?? [];

        return response()->json([
            'data' => [
                'market' => $validated['market'],
                'locale' => $validated['locale'],
                'settings' => $settings,
            ],
        ]);
    }
}
