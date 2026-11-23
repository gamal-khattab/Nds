<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContentEntryTranslation extends Model
{
    protected $fillable = [
        'content_entry_id',
        'locale',
        'title',
        'summary',
        'body',
        'seo_title',
        'seo_description',
    ];

    protected function casts(): array
    {
        return ['body' => 'array'];
    }

    public function entry(): BelongsTo
    {
        return $this->belongsTo(ContentEntry::class, 'content_entry_id');
    }
}
