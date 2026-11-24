<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Page extends Model
{
    protected $fillable = [
        'slug',
        'type',
        'status',
        'market_scope',
        'published_at',
        'created_by',
        'updated_by',
        'source_page_id',
        'publish_slug',
    ];

    protected function casts(): array
    {
        return [
            'market_scope' => 'array',
            'published_at' => 'datetime',
        ];
    }

    public function translations(): HasMany
    {
        return $this->hasMany(PageTranslation::class);
    }

    public function sourcePage(): BelongsTo
    {
        return $this->belongsTo(self::class, 'source_page_id');
    }

    public function revisions(): HasMany
    {
        return $this->hasMany(PageRevision::class)->orderByDesc('version');
    }
}
