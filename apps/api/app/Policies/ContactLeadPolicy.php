<?php

namespace App\Policies;

use App\Models\ContactLead;
use App\Models\User;

class ContactLeadPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('leads.view');
    }

    public function view(User $user, ContactLead $lead): bool
    {
        return $user->hasPermission('leads.view') && $user->coversMarkets([$lead->market]);
    }

    public function update(User $user, ContactLead $lead): bool
    {
        return $user->hasPermission('leads.manage') && $user->coversMarkets([$lead->market]);
    }
}
