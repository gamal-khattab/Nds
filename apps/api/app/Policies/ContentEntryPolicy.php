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
        return $user->hasPermission('content.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('content.create');
    }

    public function update(User $user, ContentEntry $entry): bool
    {
        return $user->hasPermission('content.update');
    }

    public function submitForReview(User $user, ContentEntry $entry): bool
    {
        return $user->hasPermission('content.submit_review');
    }

    public function approve(User $user, ContentEntry $entry): bool
    {
        return $user->hasPermission('content.approve');
    }

    public function publish(User $user, ContentEntry $entry): bool
    {
        return $user->hasPermission('content.publish');
    }

    public function archive(User $user, ContentEntry $entry): bool
    {
        return $user->hasPermission('content.archive');
    }
}
