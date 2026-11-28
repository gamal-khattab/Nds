<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ContentEntry extends Model
{
    protected $fillable = [
        'kind',
        'slug',
        'status',
        'market_scope',
        'featured',
        'featured_media_id',
        'sort_order',
        'published_at',
        'created_by',
        'updated_by',
        'source_entry_id',
        'publish_slug',
    ];

    protected function casts(): array
    {
        return [
            'market_scope' => 'array',
            'featured' => 'boolean',
            'featured_media_id' => 'integer',
            'published_at' => 'datetime',
        ];
    }

    public function sourceEntry(): BelongsTo
    {
        return $this->belongsTo(self::class, 'source_entry_id');
    }

    public function featuredMedia(): BelongsTo
    {
        return $this->belongsTo(MediaAsset::class, 'featured_media_id');
    }

    public function translations(): HasMany
    {
        return $this->hasMany(ContentEntryTranslation::class);
    }

    public function revisions(): HasMany
    {
        return $this->hasMany(ContentEntryRevision::class)->orderByDesc('version');
    }
}
