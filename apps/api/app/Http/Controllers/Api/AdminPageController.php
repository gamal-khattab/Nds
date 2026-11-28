<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\DraftLink;
use App\Support\MarketVisibility;
use App\Models\Page;
use App\Models\PageRevision;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

class AdminPageController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Page::class);
        $filters = $request->validate([
            'market' => ['sometimes', 'string', 'in:sa,eg'],
            'status' => ['sometimes', 'string', 'in:draft,in_review,approved,scheduled,published,archived'],
            'q' => ['sometimes', 'string', 'max:120'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $pages = MarketVisibility::apply(Page::query(), $request->user())
            ->with('translations')
            ->when($filters['market'] ?? null, fn (Builder $query, string $market) => $query->whereJsonContains('market_scope', $market))
            ->when($filters['status'] ?? null, fn (Builder $query, string $status) => $query->where('status', $status))
            ->when($filters['q'] ?? null, function (Builder $query, string $term): void {
                $needle = '%'.mb_strtolower($term).'%';
                $query->where(function (Builder $nested) use ($needle): void {
                    $nested->whereRaw('LOWER(slug) LIKE ?', [$needle])
                        ->orWhereHas('translations', fn (Builder $translations) => $translations->whereRaw('LOWER(title) LIKE ?', [$needle]));
                });
            })
            ->latest('updated_at')
            ->paginate($filters['per_page'] ?? 20);

        return response()->json($pages);
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('create', Page::class);
        $validated = $this->validatePage($request, true);
        $this->assertCovers($request, $validated['market_scope']);

        $page = DB::transaction(function () use ($validated, $request): Page {
            $page = Page::query()->create([
                'slug' => $validated['slug'],
                'type' => $validated['type'] ?? 'page',
                'status' => 'draft',
                'market_scope' => $validated['market_scope'],
                'created_by' => $request->user()->id,
                'updated_by' => $request->user()->id,
            ]);
            $this->syncTranslations($page, $validated['translations']);
            $this->createRevision($page, $request->user()->id);

            return $page->load('translations');
        });

        return response()->json(['data' => $page], 201);
    }

    public function show(Page $page): JsonResponse
    {
        Gate::authorize('view', $page);

        $page->load(['translations', 'revisions']);
        $page->setRelation('revisions', $this->visibleRevisions(request(), $page->revisions));

        return response()->json(['data' => $page]);
    }

    public function update(Request $request, Page $page): JsonResponse
    {
        Gate::authorize('update', $page);

        if ($page->status !== 'draft') {
            throw new ConflictHttpException('Only draft pages can be edited. Create a new draft revision before changing reviewed or published content.');
        }

        $validated = $this->validatePage($request, false);
        $this->assertCovers($request, $validated['market_scope'] ?? $page->market_scope);
        $page = DB::transaction(function () use ($page, $validated, $request): Page {
            $page->fill([
                'slug' => $validated['slug'] ?? $page->slug,
                'type' => $validated['type'] ?? $page->type,
                'market_scope' => $validated['market_scope'] ?? $page->market_scope,
                'updated_by' => $request->user()->id,
            ])->save();

            if (isset($validated['translations'])) {
                $this->syncTranslations($page, $validated['translations']);
            }

            $this->createRevision($page, $request->user()->id);

            return $page->load('translations');
        });

        return response()->json(['data' => $page]);
    }

    public function createDraft(Request $request, Page $page): JsonResponse
    {
        Gate::authorize('create', Page::class);
        $this->assertCovers($request, $page->market_scope ?? []);

        if ($page->status !== 'published') {
            throw new ConflictHttpException('Only a published page can be copied into a new draft.');
        }

        $draft = DB::transaction(function () use ($page, $request): Page {
            $source = Page::query()->lockForUpdate()->with('translations')->findOrFail($page->id);
            if ($source->status !== 'published') {
                throw new ConflictHttpException('The source page is no longer published.');
            }

            $draftSlug = mb_substr($source->slug, 0, 115).'-draft-'.$source->id.'-'.now()->format('YmdHis');
            $draft = Page::query()->create([
                'slug' => $draftSlug,
                'type' => $source->type,
                'status' => 'draft',
                'market_scope' => $source->market_scope,
                'source_page_id' => $source->id,
                'publish_slug' => $source->slug,
                'created_by' => $request->user()->id,
                'updated_by' => $request->user()->id,
            ]);

            foreach ($source->translations as $translation) {
                $draft->translations()->create([
                    'locale' => $translation->locale,
                    'title' => $translation->title,
                    'summary' => $translation->summary,
                    'body' => $translation->body,
                    'seo_title' => $translation->seo_title,
                    'seo_description' => $translation->seo_description,
                ]);
            }

            $this->createRevision($draft, $request->user()->id);

            return $draft->load('translations');
        });

        return response()->json(['data' => $draft], 201);
    }

    public function submitForReview(Request $request, Page $page): JsonResponse
    {
        Gate::authorize('submitForReview', $page);
        $this->assertStatus($page, 'draft');
        $page->update(['status' => 'in_review', 'updated_by' => $request->user()->id]);
        $this->createRevision($page, $request->user()->id);

        return response()->json(['data' => $page->fresh('translations')]);
    }

    public function approve(Request $request, Page $page): JsonResponse
    {
        Gate::authorize('approve', $page);
        $this->assertStatus($page, 'in_review');
        $page->update(['status' => 'approved', 'updated_by' => $request->user()->id]);
        $this->createRevision($page, $request->user()->id);

        return response()->json(['data' => $page->fresh('translations')]);
    }

    public function publish(Request $request, Page $page): JsonResponse
    {
        Gate::authorize('publish', $page);
        $this->assertStatus($page, 'approved');

        $completeLocales = $page->translations()
            ->whereIn('locale', ['ar', 'en'])
            ->whereNotNull('title')
            ->where('title', '!=', '')
            ->whereNotNull('summary')
            ->where('summary', '!=', '')
            ->pluck('locale')
            ->all();
        $missingLocales = array_values(array_diff(['ar', 'en'], $completeLocales));

        if ($missingLocales !== []) {
            throw ValidationException::withMessages([
                'translations' => ['Publishing requires a title and summary in Arabic and English. Missing or incomplete: '.implode(', ', $missingLocales)],
            ]);
        }

        $publishedPage = DB::transaction(function () use ($page, $request): Page {
            $draft = Page::query()->lockForUpdate()->findOrFail($page->id);
            $this->assertStatus($draft, 'approved');

            if ($draft->source_page_id) {
                $source = Page::query()->lockForUpdate()->findOrFail($draft->source_page_id);
                if ($source->status !== 'published' || $source->slug !== $draft->publish_slug) {
                    throw new ConflictHttpException('The published source has changed. Create a fresh draft before publishing.');
                }

                $archivedSlug = mb_substr('archived-'.$source->id.'-'.$source->slug, 0, 160);
                $source->update([
                    'slug' => $archivedSlug,
                    'status' => 'archived',
                    'updated_by' => $request->user()->id,
                ]);
                $this->createRevision($source, $request->user()->id);
                $draft->update(['slug' => $draft->publish_slug]);
            }

            $draft->update([
                'status' => 'published',
                'published_at' => now(),
                'updated_by' => $request->user()->id,
            ]);
            $this->createRevision($draft, $request->user()->id);

            return $draft->fresh('translations');
        });

        return response()->json(['data' => $publishedPage]);
    }

    public function schedule(Request $request, Page $page): JsonResponse
    {
        Gate::authorize('publish', $page);
        $this->assertStatus($page, 'approved');
        $validated = $request->validate([
            'publish_at' => ['required', 'date', 'after:now'],
        ]);

        $locales = $page->translations()
            ->whereIn('locale', ['ar', 'en'])
            ->whereNotNull('title')->where('title', '!=', '')
            ->whereNotNull('summary')->where('summary', '!=', '')
            ->pluck('locale')->all();
        $missing = array_values(array_diff(['ar', 'en'], $locales));
        if ($missing !== []) {
            throw ValidationException::withMessages([
                'translations' => ['Scheduling requires complete Arabic and English titles and summaries. Missing: '.implode(', ', $missing)],
            ]);
        }

        $page->update([
            'status' => 'scheduled',
            'published_at' => \Illuminate\Support\Carbon::parse($validated['publish_at']),
            'updated_by' => $request->user()->id,
        ]);
        $this->createRevision($page, $request->user()->id);

        return response()->json(['data' => $page->fresh('translations')]);
    }

    public function archive(Request $request, Page $page): JsonResponse
    {
        Gate::authorize('archive', $page);

        return $this->moveTo($request, $page, ['draft', 'in_review', 'approved', 'scheduled', 'published'], fn () => ['status' => 'archived']);
    }

    public function returnToDraft(Request $request, Page $page): JsonResponse
    {
        Gate::authorize('approve', $page);

        return $this->moveTo($request, $page, ['in_review', 'approved'], fn (Page $current) => ['status' => 'draft']
            + DraftLink::attributes($current, 'type', 'source_page_id'));
    }

    public function unschedule(Request $request, Page $page): JsonResponse
    {
        Gate::authorize('publish', $page);

        return $this->moveTo($request, $page, ['scheduled'], fn () => ['status' => 'approved', 'published_at' => null]);
    }

    public function unarchive(Request $request, Page $page): JsonResponse
    {
        Gate::authorize('archive', $page);

        return $this->moveTo($request, $page, ['archived'], fn (Page $current) => ['status' => 'draft', 'published_at' => null]
            + DraftLink::attributes($current, 'type', 'source_page_id'));
    }

    /** Rechecks the status under a row lock so a concurrent publish cannot be overwritten. */
    private function moveTo(Request $request, Page $page, array $from, Closure $attributes): JsonResponse
    {
        $moved = DB::transaction(function () use ($request, $page, $from, $attributes): Page {
            $current = Page::query()->lockForUpdate()->findOrFail($page->id);
            if (! in_array($current->status, $from, true)) {
                throw new ConflictHttpException("This action is not available while the status is '{$current->status}'.");
            }

            $current->update($attributes($current) + ['updated_by' => $request->user()->id]);
            $this->createRevision($current, $request->user()->id);

            return $current->fresh('translations');
        });

        return response()->json(['data' => $moved]);
    }

    public function revisions(Page $page): JsonResponse
    {
        Gate::authorize('viewRevisions', $page);

        return response()->json(['data' => $this->visibleRevisions(request(), $page->revisions()->get())]);
    }


    public function restoreRevision(Request $request, Page $page, PageRevision $revision): JsonResponse
    {
        Gate::authorize('viewRevisions', $page);
        Gate::authorize('create', Page::class);

        if ($revision->page_id !== $page->id) {
            abort(404);
        }
        if ($page->status !== 'published') {
            throw new ConflictHttpException('Restore a revision from the currently published page so the live URL can be preserved.');
        }

        $snapshot = $revision->snapshot ?? [];
        $this->assertCovers($request, $page->market_scope ?? []);
        $this->assertCovers($request, $snapshot['market_scope'] ?? []);
        $translations = $snapshot['translations'] ?? [];
        if (! is_array($translations) || $translations === []) {
            throw ValidationException::withMessages([
                'revision' => ['The selected revision does not contain restorable translations.'],
            ]);
        }

        $draft = DB::transaction(function () use ($page, $request, $snapshot, $translations): Page {
            $source = Page::query()->lockForUpdate()->findOrFail($page->id);
            if ($source->status !== 'published') {
                throw new ConflictHttpException('The live page changed while the revision was being restored.');
            }

            $draft = Page::query()->create([
                'slug' => 'restore-'.$source->id.'-'.Str::lower(Str::random(10)),
                'type' => $snapshot['type'] ?? $source->type,
                'status' => 'draft',
                'market_scope' => $snapshot['market_scope'] ?? $source->market_scope,
                'source_page_id' => $source->id,
                'publish_slug' => $source->slug,
                'created_by' => $request->user()->id,
                'updated_by' => $request->user()->id,
            ]);

            foreach ($translations as $translation) {
                if (! is_array($translation) || ! in_array($translation['locale'] ?? null, ['ar', 'en'], true)) {
                    continue;
                }
                $draft->translations()->create([
                    'locale' => $translation['locale'],
                    'title' => $translation['title'] ?? '',
                    'summary' => $translation['summary'] ?? null,
                    'body' => $translation['body'] ?? null,
                    'seo_title' => $translation['seo_title'] ?? null,
                    'seo_description' => $translation['seo_description'] ?? null,
                ]);
            }

            if ($draft->translations()->count() === 0) {
                throw ValidationException::withMessages([
                    'revision' => ['The selected revision does not contain supported translations.'],
                ]);
            }

            $this->createRevision($draft, $request->user()->id);

            return $draft->load('translations');
        });

        return response()->json(['data' => $draft], 201);
    }

    private function validatePage(Request $request, bool $creating): array
    {
        $boundPage = $request->route('page');
        $ignoreId = $boundPage instanceof Page ? $boundPage->id : null;
        $type = $request->input('type', $boundPage instanceof Page ? $boundPage->type : 'page');

        $validated = $request->validate([
            'slug' => [
                $creating ? 'required' : 'sometimes',
                'string',
                'max:160',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                function (string $attribute, mixed $value, Closure $fail) use ($boundPage): void {
                    // Reserved for the versions that publishing moves aside.
                    if ($value !== ($boundPage instanceof Page ? $boundPage->slug : null) && preg_match('/^archived-\d+-/', (string) $value)) {
                        $fail('Slugs starting with "archived-<number>-" are reserved.');
                    }
                },
                Rule::unique('pages', 'slug')->where(fn ($query) => $query->where('type', $type))->ignore($ignoreId),
            ],
            'type' => ['sometimes', 'string', 'max:40'],
            'market_scope' => [$creating ? 'required' : 'sometimes', 'array', 'min:1'],
            'market_scope.*' => ['required', 'string', 'in:sa,eg', 'distinct'],
            'translations' => [$creating ? 'required' : 'sometimes', 'array', 'min:1'],
            'translations.*' => ['array'],
            'translations.*.title' => ['required_with:translations.*', 'string', 'max:180'],
            'translations.*.summary' => ['nullable', 'string', 'max:2000'],
            'translations.*.body' => ['nullable', 'array'],
            'translations.*.seo_title' => ['nullable', 'string', 'max:180'],
            'translations.*.seo_description' => ['nullable', 'string', 'max:500'],
        ]);

        foreach (array_keys($validated['translations'] ?? []) as $locale) {
            if (! in_array($locale, ['ar', 'en'], true)) {
                throw ValidationException::withMessages([
                    'translations' => ['Only ar and en translations are supported.'],
                ]);
            }
        }

        return $validated;
    }

    private function syncTranslations(Page $page, array $translations): void
    {
        foreach ($translations as $locale => $values) {
            $page->translations()->updateOrCreate(
                ['locale' => $locale],
                [
                    'title' => $values['title'],
                    'summary' => $values['summary'] ?? null,
                    'body' => $values['body'] ?? null,
                    'seo_title' => $values['seo_title'] ?? null,
                    'seo_description' => $values['seo_description'] ?? null,
                ]
            );
        }
    }

    private function createRevision(Page $page, int $userId): void
    {
        $page->load('translations');
        $version = ((int) $page->revisions()->max('version')) + 1;
        $page->revisions()->create([
            'version' => $version,
            'status' => $page->status,
            'snapshot' => $page->toArray(),
            'created_by' => $userId,
            'created_at' => now(),
        ]);
    }

    private function assertStatus(Page $page, string $expected): void
    {
        if ($page->status !== $expected) {
            throw new ConflictHttpException("Expected page status '{$expected}', received '{$page->status}'.");
        }
    }

    /** Older versions that belonged only to another market stay hidden from limited accounts. */
    private function visibleRevisions(Request $request, Collection $revisions): Collection
    {
        return $revisions
            ->filter(fn ($revision) => $request->user()->sharesMarket($revision->snapshot['market_scope'] ?? []))
            ->values();
    }

    private function assertCovers(Request $request, array $markets): void
    {
        abort_unless($request->user()->coversMarkets($markets), 403, 'Your account is not allowed to manage one of these markets.');
    }
}
