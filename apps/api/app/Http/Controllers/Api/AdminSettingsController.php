<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminSettingsController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasPermission('settings.view'), 403);
        $validated = $request->validate([
            'market' => ['required', 'string', 'in:sa,eg'],
            'locale' => ['required', 'string', 'in:ar,en'],
        ]);
        abort_unless($request->user()->coversMarkets([$validated['market']]), 403);

        $record = SiteSetting::query()
            ->where('market', $validated['market'])
            ->where('locale', $validated['locale'])
            ->first();

        return response()->json([
            'data' => [
                'market' => $validated['market'],
                'locale' => $validated['locale'],
                'settings' => $record?->settings ?? [],
            ],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasPermission('settings.manage'), 403);
        $validated = $request->validate([
            'market' => ['required', 'string', 'in:sa,eg'],
            'locale' => ['required', 'string', 'in:ar,en'],
            'settings' => ['required', 'array'],
            'settings.brand_name' => ['nullable', 'string', 'max:120'],
            'settings.tagline' => ['nullable', 'string', 'max:220'],
            'settings.contact_email' => ['nullable', 'email', 'max:255'],
            'settings.contact_phone' => ['nullable', 'string', 'max:40'],
            'settings.address' => ['nullable', 'string', 'max:500'],
            'settings.whatsapp_url' => ['nullable', 'url', 'max:500'],
            'settings.linkedin_url' => ['nullable', 'url', 'max:500'],
            'settings.instagram_url' => ['nullable', 'url', 'max:500'],
        ]);
        abort_unless($request->user()->coversMarkets([$validated['market']]), 403);

        $record = SiteSetting::query()->updateOrCreate(
            ['market' => $validated['market'], 'locale' => $validated['locale']],
            ['settings' => $validated['settings'], 'updated_by' => $request->user()->id]
        );

        return response()->json(['data' => [
            'market' => $record->market,
            'locale' => $record->locale,
            'settings' => $record->settings,
        ]]);
    }
}
