<?php

namespace App\Policies;

use App\Models\ContentEntry;
use App\Models\User;

class ContentEntryPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('content.view');
    }

    public function view(User $user, ContentEntry $entry): bool
    {
        return $user->hasPermission('content.view') && $user->sharesMarket($entry->market_scope ?? []);
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('content.create');
    }

    public function update(User $user, ContentEntry $entry): bool
    {
        return $user->hasPermission('content.update') && $this->manages($user, $entry);
    }

    public function submitForReview(User $user, ContentEntry $entry): bool
    {
        return $user->hasPermission('content.submit_review') && $this->manages($user, $entry);
    }

    public function approve(User $user, ContentEntry $entry): bool
    {
        return $user->hasPermission('content.approve') && $this->manages($user, $entry);
    }

    public function publish(User $user, ContentEntry $entry): bool
    {
        return $user->hasPermission('content.publish') && $this->manages($user, $entry);
    }

    public function archive(User $user, ContentEntry $entry): bool
    {
        return $user->hasPermission('content.archive') && $this->manages($user, $entry);
    }

    /** Changing a record needs all of its markets, including those of the live version a draft would replace. */
    public function manages(User $user, ContentEntry $entry): bool
    {
        $live = $entry->sourceEntry?->status === 'published' ? $entry->sourceEntry->market_scope : [];

        return $user->coversMarkets($entry->market_scope ?? []) && $user->coversMarkets($live ?? []);
    }
}
