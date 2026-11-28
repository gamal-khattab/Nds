<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\ContactLead;
use App\Models\ContentEntry;
use App\Models\MediaAsset;
use App\Models\Page;
use App\Models\User;
use App\Support\MarketVisibility;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminDashboardController extends Controller
{
    public function overview(Request $request): JsonResponse
    {
        $user = $request->user();
        $canPages = $user->hasPermission('pages.view');
        $canContent = $user->hasPermission('content.view');
        $canLeads = $user->hasPermission('leads.view');
        $canMedia = $user->hasPermission('media.view');
        $canUsers = $user->hasPermission('users.view');
        $canActivity = $user->hasPermission('activity.view');

        $pageStatuses = $canPages
            ? MarketVisibility::apply(Page::query(), $user)->selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status')
            : collect();
        $contentStatuses = $canContent
            ? MarketVisibility::apply(ContentEntry::query(), $user)->selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status')
            : collect();

        $pagesTotal = $canPages ? (int) $pageStatuses->sum() : 0;
        $contentTotal = $canContent ? (int) $contentStatuses->sum() : 0;
        $translated = 0;
        if ($canPages) {
            $translated += MarketVisibility::apply(Page::query(), $user)
                ->whereHas('translations', fn ($query) => $query->where('locale', 'ar'))
                ->whereHas('translations', fn ($query) => $query->where('locale', 'en'))
                ->count();
        }
        if ($canContent) {
            $translated += MarketVisibility::apply(ContentEntry::query(), $user)
                ->whereHas('translations', fn ($query) => $query->where('locale', 'ar'))
                ->whereHas('translations', fn ($query) => $query->where('locale', 'en'))
                ->count();
        }
        $translationTotal = $pagesTotal + $contentTotal;

        $scheduled = collect();
        if ($canPages) {
            MarketVisibility::apply(Page::query(), $user)->where('status', 'scheduled')->with('translations')->orderBy('published_at')->limit(8)->get()
                ->each(fn (Page $page) => $scheduled->push([
                    'id' => 'page-'.$page->id,
                    'kind' => 'page',
                    'title' => $page->translations->firstWhere('locale', 'ar')?->title
                        ?? $page->translations->firstWhere('locale', 'en')?->title
                        ?? $page->slug,
                    'publish_at' => $page->published_at?->toIso8601String(),
                    'status' => $page->status,
                ]));
        }
        if ($canContent) {
            MarketVisibility::apply(ContentEntry::query(), $user)->where('status', 'scheduled')->with('translations')->orderBy('published_at')->limit(8)->get()
                ->each(fn (ContentEntry $entry) => $scheduled->push([
                    'id' => 'content-'.$entry->id,
                    'kind' => $entry->kind,
                    'title' => $entry->translations->firstWhere('locale', 'ar')?->title
                        ?? $entry->translations->firstWhere('locale', 'en')?->title
                        ?? $entry->slug,
                    'publish_at' => $entry->published_at?->toIso8601String(),
                    'status' => $entry->status,
                ]));
        }

        $activity = $canActivity
            ? ActivityLog::query()->with('actor:id,name')->latest('created_at')->limit(6)->get()
                ->map(fn (ActivityLog $log) => [
                    'id' => $log->id,
                    'description' => $log->description,
                    'actor' => $log->actor?->name ?? 'النظام',
                    'action' => $log->action,
                    'created_at' => $log->created_at?->toIso8601String(),
                ])->values()
            : collect();

        return response()->json([
            'data' => [
                'pages' => $canPages ? [
                    'total' => $pagesTotal,
                    'draft' => (int) ($pageStatuses['draft'] ?? 0),
                    'in_review' => (int) ($pageStatuses['in_review'] ?? 0),
                    'approved' => (int) ($pageStatuses['approved'] ?? 0),
                    'published' => (int) ($pageStatuses['published'] ?? 0),
                    'scheduled' => (int) ($pageStatuses['scheduled'] ?? 0),
                ] : null,
                'content' => $canContent ? [
                    'total' => $contentTotal,
                    'draft' => (int) ($contentStatuses['draft'] ?? 0),
                    'in_review' => (int) ($contentStatuses['in_review'] ?? 0),
                    'approved' => (int) ($contentStatuses['approved'] ?? 0),
                    'published' => (int) ($contentStatuses['published'] ?? 0),
                    'scheduled' => (int) ($contentStatuses['scheduled'] ?? 0),
                ] : null,
                'leads' => $canLeads ? [
                    'total' => $this->leads($user)->count(),
                    'new' => $this->leads($user)->where('status', 'new')->count(),
                ] : null,
                'media' => $canMedia ? ['total' => MediaAsset::query()->count()] : null,
                'users' => $canUsers ? ['total' => User::query()->count()] : null,
                'translation_completion' => $translationTotal > 0 ? (int) round(($translated / $translationTotal) * 100) : 0,
                'pending_review' => (int) ($pageStatuses['in_review'] ?? 0) + (int) ($contentStatuses['in_review'] ?? 0),
                'scheduled' => $scheduled->sortBy('publish_at')->values(),
                'activity' => $activity,
            ],
        ]);
    }

    private function leads(User $user): Builder
    {
        return ContactLead::query()
            ->when($user->marketRestriction(), fn (Builder $query, array $markets) => $query->whereIn('market', $markets));
    }
}
