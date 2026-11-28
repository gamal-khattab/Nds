<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ContentEntry;
use App\Models\MediaAsset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class AdminMediaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', MediaAsset::class);
        $filters = $request->validate(['type' => ['sometimes', 'string', 'in:image']]);

        $assets = MediaAsset::query()
            ->when(isset($filters['type']), fn ($query) => $query->whereIn('mime_type', MediaAsset::IMAGE_MIME_TYPES))
            ->with('translations')
            ->latest()
            ->latest('id')
            ->paginate(30);
        $assets->getCollection()->transform(fn (MediaAsset $asset) => $this->serializeAsset($asset));

        return response()->json($assets);
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('upload', MediaAsset::class);

        $validated = $request->validate([
            'file' => ['required', 'file', 'max:10240', 'mimes:jpg,jpeg,png,webp,pdf'],
            'translations' => ['sometimes', 'array'],
            'translations.ar.alt_text' => ['nullable', 'string', 'max:250'],
            'translations.en.alt_text' => ['nullable', 'string', 'max:250'],
            'translations.ar.caption' => ['nullable', 'string', 'max:500'],
            'translations.en.caption' => ['nullable', 'string', 'max:500'],
        ]);

        $file = $validated['file'];
        $path = Storage::disk('public')->putFile('media', $file);

        if (! $path) {
            throw ValidationException::withMessages(['file' => ['The file could not be stored.']]);
        }

        $mimeType = $file->getMimeType() ?? 'application/octet-stream';
        $width = null;
        $height = null;
        if (str_starts_with($mimeType, 'image/')) {
            $dimensions = @getimagesize($file->getRealPath());
            if ($dimensions !== false) {
                $width = $dimensions[0];
                $height = $dimensions[1];
            }
        }

        $asset = MediaAsset::query()->create([
            'disk' => 'public',
            'path' => $path,
            'original_name' => mb_substr($file->getClientOriginalName(), 0, 255),
            'mime_type' => $mimeType,
            'file_size' => $file->getSize(),
            'checksum' => hash_file('sha256', $file->getRealPath()),
            'width' => $width,
            'height' => $height,
            'uploaded_by' => $request->user()->id,
        ]);

        foreach (['ar', 'en'] as $locale) {
            $translation = $validated['translations'][$locale] ?? [];
            if (($translation['alt_text'] ?? null) || ($translation['caption'] ?? null)) {
                $asset->translations()->create([
                    'locale' => $locale,
                    'alt_text' => $translation['alt_text'] ?? null,
                    'caption' => $translation['caption'] ?? null,
                ]);
            }
        }

        return response()->json(['data' => $this->serializeAsset($asset->load('translations'))], 201);
    }

    public function destroy(MediaAsset $asset): JsonResponse
    {
        Gate::authorize('delete', $asset);

        $inUse = ContentEntry::query()->where('featured_media_id', $asset->id)->where('status', '!=', 'archived')->count();
        abort_if($inUse > 0, 409, "This image is used by {$inUse} content item(s). Replace it there before deleting it.");

        Storage::disk($asset->disk)->delete($asset->path);
        $asset->delete();

        return response()->json(['message' => 'Media asset deleted.']);
    }

    private function serializeAsset(MediaAsset $asset): array
    {
        return [
            'id' => $asset->id,
            'original_name' => $asset->original_name,
            'mime_type' => $asset->mime_type,
            'file_size' => $asset->file_size,
            'checksum' => $asset->checksum,
            'width' => $asset->width,
            'height' => $asset->height,
            'url' => Storage::disk($asset->disk)->url($asset->path),
            'translations' => $asset->translations,
            'created_at' => $asset->created_at,
        ];
    }
}
