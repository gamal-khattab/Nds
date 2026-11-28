<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\DraftLink;
use App\Support\MarketVisibility;
use App\Models\ContentEntry;
use App\Models\ContentEntryRevision;
use App\Models\MediaAsset;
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

class AdminContentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', ContentEntry::class);
        $filters = $request->validate([
            'kind' => ['required', 'string', 'in:service,industry,project,article'],
            'market' => ['sometimes', 'string', 'in:sa,eg'],
            'status' => ['sometimes', 'string', 'in:draft,in_review,approved,scheduled,published,archived'],
            'q' => ['sometimes', 'string', 'max:120'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $entries = MarketVisibility::apply(ContentEntry::query(), $request->user())
            ->where('kind', $filters['kind'])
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
            ->orderBy('sort_order')
            ->latest('updated_at')
            ->paginate($filters['per_page'] ?? 20);

        return response()->json($entries);
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('create', ContentEntry::class);
        $validated = $this->validateEntry($request, true);
        $this->assertCovers($request, $validated['market_scope']);

        $entry = DB::transaction(function () use ($validated, $request): ContentEntry {
            $entry = ContentEntry::query()->create([
                'kind' => $validated['kind'],
                'slug' => $validated['slug'],
                'status' => 'draft',
                'market_scope' => $validated['market_scope'],
                'featured' => $validated['featured'] ?? false,
                'featured_media_id' => $validated['featured_media_id'] ?? null,
                'sort_order' => $validated['sort_order'] ?? 0,
                'created_by' => $request->user()->id,
                'updated_by' => $request->user()->id,
            ]);
            $this->syncTranslations($entry, $validated['translations']);
            $this->createRevision($entry, $request->user()->id);

            return $entry->load('translations');
        });

        return response()->json(['data' => $this->present($entry)], 201);
    }

    public function show(ContentEntry $entry): JsonResponse
    {
        Gate::authorize('view', $entry);

        $entry->load(['translations', 'revisions']);
        $entry->setRelation('revisions', $this->visibleRevisions(request(), $entry->revisions));

        return response()->json(['data' => $this->present($entry)]);
    }

    public function revisions(ContentEntry $entry): JsonResponse
    {
        Gate::authorize('view', $entry);

        $revisions = $entry->revisions()
            ->with('creator:id,name')
            ->get(['id', 'content_entry_id', 'version', 'status', 'snapshot', 'created_by', 'created_at']);

        return response()->json(['data' => $this->visibleRevisions(request(), $revisions)]);
    }

    public function update(Request $request, ContentEntry $entry): JsonResponse
    {
        Gate::authorize('update', $entry);
        if ($entry->status !== 'draft') {
            throw new ConflictHttpException('Only draft content can be edited. Reviewed and published content is locked.');
        }

        $validated = $this->validateEntry($request, false, $entry);
        $this->assertCovers($request, $validated['market_scope'] ?? $entry->market_scope);
        $entry = DB::transaction(function () use ($entry, $validated, $request): ContentEntry {
            $entry->fill([
                'slug' => $validated['slug'] ?? $entry->slug,
                'market_scope' => $validated['market_scope'] ?? $entry->market_scope,
                'featured' => $validated['featured'] ?? $entry->featured,
                // An explicit null removes the image.
                'featured_media_id' => array_key_exists('featured_media_id', $validated) ? $validated['featured_media_id'] : $entry->featured_media_id,
                'sort_order' => $validated['sort_order'] ?? $entry->sort_order,
                'updated_by' => $request->user()->id,
            ])->save();

            if (isset($validated['translations'])) {
                $this->syncTranslations($entry, $validated['translations']);
            }
            $this->createRevision($entry, $request->user()->id);

            return $entry->load('translations');
        });

        return response()->json(['data' => $this->present($entry)]);
    }

    public function createDraft(Request $request, ContentEntry $entry): JsonResponse
    {
        Gate::authorize('create', ContentEntry::class);
        $this->assertCovers($request, $entry->market_scope ?? []);
        if ($entry->status !== 'published') {
            throw new ConflictHttpException('Only published content can be copied into a new draft.');
        }

        $draft = DB::transaction(function () use ($entry, $request): ContentEntry {
            $source = ContentEntry::query()->lockForUpdate()->with('translations')->findOrFail($entry->id);
            if ($source->status !== 'published') {
                throw new ConflictHttpException('The source content is no longer published.');
            }

            $draftSlug = mb_substr($source->slug, 0, 110).'-draft-'.$source->id.'-'.now()->format('YmdHis');
            $draft = ContentEntry::query()->create([
                'kind' => $source->kind,
                'slug' => $draftSlug,
                'status' => 'draft',
                'market_scope' => $source->market_scope,
                'featured' => $source->featured,
                'featured_media_id' => $source->featured_media_id,
                'sort_order' => $source->sort_order,
                'source_entry_id' => $source->id,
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

        return response()->json(['data' => $this->present($draft)], 201);
    }

    public function submitForReview(Request $request, ContentEntry $entry): JsonResponse
    {
        Gate::authorize('submitForReview', $entry);
        $this->assertStatus($entry, 'draft');
        $entry->update(['status' => 'in_review', 'updated_by' => $request->user()->id]);
        $this->createRevision($entry, $request->user()->id);

        return response()->json(['data' => $entry->fresh('translations')]);
    }

    public function approve(Request $request, ContentEntry $entry): JsonResponse
    {
        Gate::authorize('approve', $entry);
        $this->assertStatus($entry, 'in_review');
        $entry->update(['status' => 'approved', 'updated_by' => $request->user()->id]);
        $this->createRevision($entry, $request->user()->id);

        return response()->json(['data' => $entry->fresh('translations')]);
    }

    public function publish(Request $request, ContentEntry $entry): JsonResponse
    {
        Gate::authorize('publish', $entry);
        $this->assertStatus($entry, 'approved');

        $locales = $entry->translations()
            ->whereIn('locale', ['ar', 'en'])
            ->whereNotNull('title')->where('title', '!=', '')
            ->whereNotNull('summary')->where('summary', '!=', '')
            ->pluck('locale')->all();
        $missing = array_values(array_diff(['ar', 'en'], $locales));

        if ($missing !== []) {
            throw ValidationException::withMessages([
                'translations' => ['Publishing requires complete Arabic and English titles and summaries. Missing: '.implode(', ', $missing)],
            ]);
        }

        $publishedEntry = DB::transaction(function () use ($entry, $request): ContentEntry {
            $draft = ContentEntry::query()->lockForUpdate()->findOrFail($entry->id);
            $this->assertStatus($draft, 'approved');
            if ($draft->source_entry_id) {
                $source = ContentEntry::query()->lockForUpdate()->findOrFail($draft->source_entry_id);
                if ($source->status !== 'published' || $source->slug !== $draft->publish_slug) {
                    throw new ConflictHttpException('The published source has changed. Create a fresh draft before publishing.');
                }
                $source->update([
                    'slug' => mb_substr('archived-'.$source->id.'-'.$source->slug, 0, 160),
                    'status' => 'archived',
                    'updated_by' => $request->user()->id,
                ]);
                $this->createRevision($source, $request->user()->id);
                $draft->slug = $draft->publish_slug;
            }

            $draft->update([
                'status' => 'published',
                'published_at' => now(),
                'updated_by' => $request->user()->id,
            ]);
            $this->createRevision($draft, $request->user()->id);

            return $draft->fresh('translations');
        });

        return response()->json(['data' => $publishedEntry]);
    }

    public function schedule(Request $request, ContentEntry $entry): JsonResponse
    {
        Gate::authorize('publish', $entry);
        $this->assertStatus($entry, 'approved');
        $validated = $request->validate([
            'publish_at' => ['required', 'date', 'after:now'],
        ]);

        $locales = $entry->translations()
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

        $entry->update([
            'status' => 'scheduled',
            'published_at' => \Illuminate\Support\Carbon::parse($validated['publish_at']),
            'updated_by' => $request->user()->id,
        ]);
        $this->createRevision($entry, $request->user()->id);

        return response()->json(['data' => $entry->fresh('translations')]);
    }


    public function archive(Request $request, ContentEntry $entry): JsonResponse
    {
        Gate::authorize('archive', $entry);

        return $this->moveTo($request, $entry, ['draft', 'in_review', 'approved', 'scheduled', 'published'], fn () => ['status' => 'archived']);
    }

    public function returnToDraft(Request $request, ContentEntry $entry): JsonResponse
    {
        Gate::authorize('approve', $entry);

        return $this->moveTo($request, $entry, ['in_review', 'approved'], fn (ContentEntry $current) => ['status' => 'draft']
            + DraftLink::attributes($current, 'kind', 'source_entry_id'));
    }

    public function unschedule(Request $request, ContentEntry $entry): JsonResponse
    {
        Gate::authorize('publish', $entry);

        return $this->moveTo($request, $entry, ['scheduled'], fn () => ['status' => 'approved', 'published_at' => null]);
    }

    public function unarchive(Request $request, ContentEntry $entry): JsonResponse
    {
        Gate::authorize('archive', $entry);

        return $this->moveTo($request, $entry, ['archived'], fn (ContentEntry $current) => ['status' => 'draft', 'published_at' => null]
            + DraftLink::attributes($current, 'kind', 'source_entry_id'));
    }

    /** Rechecks the status under a row lock so a concurrent publish cannot be overwritten. */
    private function moveTo(Request $request, ContentEntry $entry, array $from, Closure $attributes): JsonResponse
    {
        $moved = DB::transaction(function () use ($request, $entry, $from, $attributes): ContentEntry {
            $current = ContentEntry::query()->lockForUpdate()->findOrFail($entry->id);
            if (! in_array($current->status, $from, true)) {
                throw new ConflictHttpException("This action is not available while the status is '{$current->status}'.");
            }

            $current->update($attributes($current) + ['updated_by' => $request->user()->id]);
            $this->createRevision($current, $request->user()->id);

            return $current->fresh('translations');
        });

        return response()->json(['data' => $moved]);
    }

    public function restoreRevision(Request $request, ContentEntry $entry, ContentEntryRevision $revision): JsonResponse
    {
        Gate::authorize('view', $entry);
        Gate::authorize('create', ContentEntry::class);

        if ($revision->content_entry_id !== $entry->id) {
            abort(404);
        }
        if ($entry->status !== 'published') {
            throw new ConflictHttpException('Restore a revision from the currently published content item so its live URL can be preserved.');
        }

        $snapshot = $revision->snapshot ?? [];
        $this->assertCovers($request, $entry->market_scope ?? []);
        $this->assertCovers($request, $snapshot['market_scope'] ?? []);
        $translations = $snapshot['translations'] ?? [];
        if (! is_array($translations) || $translations === []) {
            throw ValidationException::withMessages([
                'revision' => ['The selected revision does not contain restorable translations.'],
            ]);
        }

        $draft = DB::transaction(function () use ($entry, $request, $snapshot, $translations): ContentEntry {
            $source = ContentEntry::query()->lockForUpdate()->findOrFail($entry->id);
            if ($source->status !== 'published') {
                throw new ConflictHttpException('The published content changed while the revision was being restored.');
            }

            $draft = ContentEntry::query()->create([
                'kind' => $snapshot['kind'] ?? $source->kind,
                'slug' => 'restore-'.$source->id.'-'.Str::lower(Str::random(10)),
                'status' => 'draft',
                'market_scope' => $snapshot['market_scope'] ?? $source->market_scope,
                'featured' => $snapshot['featured'] ?? $source->featured,
                'featured_media_id' => $this->restorableMediaId($snapshot, $source),
                'sort_order' => $snapshot['sort_order'] ?? $source->sort_order,
                'source_entry_id' => $source->id,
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

        return response()->json(['data' => $this->present($draft)], 201);
    }

    private function validateEntry(Request $request, bool $creating, ?ContentEntry $entry = null): array
    {
        $kind = $creating ? $request->input('kind') : $entry?->kind;
        if (! in_array($kind, ['service', 'industry', 'project', 'article'], true)) {
            $kind = 'service';
        }

        $validated = $request->validate([
            'kind' => [$creating ? 'required' : 'sometimes', 'string', 'in:service,industry,project,article'],
            'slug' => [
                $creating ? 'required' : 'sometimes',
                'string',
                'max:160',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                function (string $attribute, mixed $value, Closure $fail) use ($entry): void {
                    // Reserved for the versions that publishing moves aside.
                    if ($value !== $entry?->slug && preg_match('/^archived-\d+-/', (string) $value)) {
                        $fail('Slugs starting with "archived-<number>-" are reserved.');
                    }
                },
                Rule::unique('content_entries', 'slug')->where(fn ($query) => $query->where('kind', $kind))->ignore($entry?->id),
            ],
            'market_scope' => [$creating ? 'required' : 'sometimes', 'array', 'min:1'],
            'market_scope.*' => ['required', 'string', 'in:sa,eg', 'distinct'],
            'featured' => ['sometimes', 'boolean'],
            'featured_media_id' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('media_assets', 'id')->where(fn ($query) => $query->whereIn('mime_type', MediaAsset::IMAGE_MIME_TYPES)),
            ],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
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

    private function syncTranslations(ContentEntry $entry, array $translations): void
    {
        foreach ($translations as $locale => $values) {
            $entry->translations()->updateOrCreate(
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

    /** Adds the image preview to a response without letting it into revision snapshots. */
    private function present(ContentEntry $entry): array
    {
        return $entry->toArray() + ['featured_image' => $entry->featuredMedia()->first()?->publicImage()];
    }

    /** Older snapshots have no image key; a deleted image cannot come back. */
    private function restorableMediaId(array $snapshot, ContentEntry $source): ?int
    {
        if (! array_key_exists('featured_media_id', $snapshot)) {
            return $source->featured_media_id;
        }

        return MediaAsset::query()->whereKey($snapshot['featured_media_id'])->value('id');
    }

    private function createRevision(ContentEntry $entry, int $userId): void
    {
        $entry->load('translations');
        $version = ((int) $entry->revisions()->max('version')) + 1;
        $entry->revisions()->create([
            'version' => $version,
            'status' => $entry->status,
            'snapshot' => $entry->toArray(),
            'created_by' => $userId,
            'created_at' => now(),
        ]);
    }

    private function assertStatus(ContentEntry $entry, string $expected): void
    {
        if ($entry->status !== $expected) {
            throw new ConflictHttpException("Expected content status '{$expected}', received '{$entry->status}'.");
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
