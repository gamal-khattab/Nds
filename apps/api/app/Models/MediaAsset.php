<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class MediaAsset extends Model
{
    public const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

    protected $fillable = [
        'disk',
        'path',
        'original_name',
        'mime_type',
        'file_size',
        'checksum',
        'width',
        'height',
        'uploaded_by',
    ];

    protected function casts(): array
    {
        return [
            'file_size' => 'integer',
            'width' => 'integer',
            'height' => 'integer',
        ];
    }

    public function publicImage(?string $locale = null): array
    {
        return [
            'id' => $this->id,
            'url' => Storage::disk($this->disk)->url($this->path),
            'alt' => $locale ? (string) $this->translations->firstWhere('locale', $locale)?->alt_text : '',
            'width' => $this->width,
            'height' => $this->height,
        ];
    }

    public function translations(): HasMany
    {
        return $this->hasMany(MediaAssetTranslation::class);
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
