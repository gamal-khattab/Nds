<?php

namespace App\Providers;

use App\Models\ContactLead;
use App\Models\ContentEntry;
use App\Models\MediaAsset;
use App\Models\Page;
use App\Policies\ContactLeadPolicy;
use App\Policies\ContentEntryPolicy;
use App\Policies\MediaAssetPolicy;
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
        Gate::policy(ContentEntry::class, ContentEntryPolicy::class);
        Gate::policy(MediaAsset::class, MediaAssetPolicy::class);
    }
}
