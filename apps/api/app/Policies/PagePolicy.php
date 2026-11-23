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
        return $user->hasPermission('pages.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('pages.create');
    }

    public function update(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.update');
    }

    public function submitForReview(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.submit_review');
    }

    public function approve(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.approve');
    }

    public function publish(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.publish');
    }

    public function viewRevisions(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.view');
    }

    public function archive(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.archive');
    }
}
