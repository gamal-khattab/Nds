<?php

namespace App\Providers;

use App\Models\ContactLead;
use App\Models\Page;
use App\Policies\ContactLeadPolicy;
use App\Policies\PagePolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Gate::policy(Page::class, PagePolicy::class);
        Gate::policy(ContactLead::class, ContactLeadPolicy::class);
    }
}
