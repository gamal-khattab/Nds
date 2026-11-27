<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\RedirectRule;
use App\Support\RedirectPath;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicRedirectController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $path = $request->input('path');
        if (is_string($path)) {
            $request->merge(['path' => RedirectPath::normalize($path)]);
        }

        $validated = $request->validate([
            'path' => ['required', 'string', 'max:2048', 'regex:'.RedirectPath::PATTERN, 'not_regex:/\.\./'],
        ]);

        $redirect = RedirectRule::query()
            ->where('source_path', $validated['path'])
            ->where('is_active', true)
            ->first();

        if (! $redirect) {
            return response()->json(['message' => 'No active redirect exists for this path.'], 404);
        }

        return response()->json([
            'data' => [
                'destination' => $redirect->destination,
                'status_code' => $redirect->status_code,
            ],
        ]);
    }
}
