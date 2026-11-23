<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContactLead extends Model
{
    protected $fillable = [
        'name',
        'email',
        'phone',
        'company',
        'market',
        'locale',
        'service_interest',
        'message',
        'status',
        'assigned_to',
        'consent_at',
        'source',
    ];

    protected function casts(): array
    {
        return ['consent_at' => 'datetime'];
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }
}
