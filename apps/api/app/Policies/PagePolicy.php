<?php

namespace App\Policies;

use App\Models\Page;
use App\Models\User;

class PagePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('pages.view');
    }

    public function view(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.view') && $user->sharesMarket($page->market_scope ?? []);
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('pages.create');
    }

    public function update(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.update') && $this->manages($user, $page);
    }

    public function submitForReview(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.submit_review') && $this->manages($user, $page);
    }

    public function approve(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.approve') && $this->manages($user, $page);
    }

    public function publish(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.publish') && $this->manages($user, $page);
    }

    public function viewRevisions(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.view') && $user->sharesMarket($page->market_scope ?? []);
    }

    public function archive(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.archive') && $this->manages($user, $page);
    }

    /** Changing a record needs all of its markets, including those of the live version a draft would replace. */
    public function manages(User $user, Page $page): bool
    {
        // Queried without loading the relation, which would leak into responses and revision snapshots.
        $source = $page->sourcePage()->first();
        $live = $source?->status === 'published' ? $source->market_scope : [];

        return $user->coversMarkets($page->market_scope ?? []) && $user->coversMarkets($live ?? []);
    }
}
