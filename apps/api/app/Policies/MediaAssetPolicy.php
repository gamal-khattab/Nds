<?php

namespace App\Policies;

use App\Models\MediaAsset;
use App\Models\User;

class MediaAssetPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('media.view');
    }

    public function upload(User $user): bool
    {
        return $user->hasPermission('media.upload');
    }

    public function delete(User $user, MediaAsset $asset): bool
    {
        return $user->hasPermission('media.delete');
    }
}
