<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ContentEntry extends Model
{
    protected $fillable = [
        'kind',
        'slug',
        'status',
        'market_scope',
        'featured',
        'sort_order',
        'published_at',
        'created_by',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'market_scope' => 'array',
            'featured' => 'boolean',
            'published_at' => 'datetime',
        ];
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
