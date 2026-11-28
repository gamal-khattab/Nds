<?php

namespace App\Console\Commands;

use App\Exceptions\ScheduledSourceChanged;
use App\Models\ActivityLog;
use App\Models\ContentEntry;
use App\Models\ContentEntryRevision;
use App\Models\Page;
use App\Models\PageRevision;
use Closure;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Throwable;

class PublishScheduledContent extends Command
{
    protected $signature = 'nds:publish-scheduled';

    protected $description = 'Publish approved website content when its scheduled time arrives.';

    public function handle(): int
    {
        $publishedPages = 0;
        $publishedEntries = 0;
        $failed = 0;

        Page::query()->where('status', 'scheduled')->where('published_at', '<=', now())->orderBy('id')->get()->each(function (Page $page) use (&$publishedPages, &$failed): void {
            $this->isolate($page, 'pages', $failed, fn () => DB::transaction(function () use ($page, &$publishedPages): void {
                $scheduled = Page::query()->lockForUpdate()->with('translations')->findOrFail($page->id);
                if ($scheduled->status !== 'scheduled' || $scheduled->published_at?->isFuture()) return;

                $this->assertStillCovered($scheduled, $scheduled->source_page_id ? Page::query()->find($scheduled->source_page_id) : null);

                if ($scheduled->source_page_id) {
                    $source = Page::query()->lockForUpdate()->findOrFail($scheduled->source_page_id);
                    if ($source->status !== 'published' || $source->slug !== $scheduled->publish_slug) {
                        throw new ScheduledSourceChanged('Scheduled page source changed; cannot safely promote page ID '.$scheduled->id);
                    }
                    $source->update([
                        'slug' => mb_substr('archived-'.$source->id.'-'.$source->slug, 0, 160),
                        'status' => 'archived',
                    ]);
                }

                if ($scheduled->publish_slug) {
                    $scheduled->slug = $scheduled->publish_slug;
                }
                $scheduled->status = 'published';
                $scheduled->save();

                $version = (int) $scheduled->revisions()->max('version') + 1;
                PageRevision::query()->create([
                    'page_id' => $scheduled->id,
                    'version' => $version,
                    'status' => 'published',
                    'snapshot' => $scheduled->load('translations')->toArray(),
                    'created_by' => null,
                    'created_at' => now(),
                ]);
                ActivityLog::query()->create([
                    'actor_id' => null,
                    'action' => 'SCHEDULED_PUBLISH',
                    'subject_type' => 'pages',
                    'subject_id' => (string) $scheduled->id,
                    'description' => 'Scheduled page published: '.$scheduled->slug,
                    'metadata' => ['scheduled_at' => $scheduled->published_at?->toIso8601String()],
                    'created_at' => now(),
                ]);
                $publishedPages++;
            }));
        });

        ContentEntry::query()->where('status', 'scheduled')->where('published_at', '<=', now())->orderBy('id')->get()->each(function (ContentEntry $entry) use (&$publishedEntries, &$failed): void {
            $this->isolate($entry, 'content', $failed, fn () => DB::transaction(function () use ($entry, &$publishedEntries): void {
                $scheduled = ContentEntry::query()->lockForUpdate()->with('translations')->findOrFail($entry->id);
                if ($scheduled->status !== 'scheduled' || $scheduled->published_at?->isFuture()) return;

                $this->assertStillCovered($scheduled, $scheduled->source_entry_id ? ContentEntry::query()->find($scheduled->source_entry_id) : null);

                if ($scheduled->source_entry_id) {
                    $source = ContentEntry::query()->lockForUpdate()->findOrFail($scheduled->source_entry_id);
                    if ($source->status !== 'published' || $source->slug !== $scheduled->publish_slug) {
                        throw new ScheduledSourceChanged('Scheduled content source changed; cannot safely promote entry ID '.$scheduled->id);
                    }
                    $source->update([
                        'slug' => mb_substr('archived-'.$source->id.'-'.$source->slug, 0, 160),
                        'status' => 'archived',
                    ]);
                    $scheduled->slug = $scheduled->publish_slug;
                }
                $scheduled->status = 'published';
                $scheduled->save();

                $version = (int) $scheduled->revisions()->max('version') + 1;
                ContentEntryRevision::query()->create([
                    'content_entry_id' => $scheduled->id,
                    'version' => $version,
                    'status' => 'published',
                    'snapshot' => $scheduled->load('translations')->toArray(),
                    'created_by' => null,
                    'created_at' => now(),
                ]);
                ActivityLog::query()->create([
                    'actor_id' => null,
                    'action' => 'SCHEDULED_PUBLISH',
                    'subject_type' => 'content',
                    'subject_id' => (string) $scheduled->id,
                    'description' => 'Scheduled content published: '.$scheduled->slug,
                    'metadata' => ['scheduled_at' => $scheduled->published_at?->toIso8601String()],
                    'created_at' => now(),
                ]);
                $publishedEntries++;
            }));
        });

        $this->info("Published {$publishedPages} scheduled page(s) and {$publishedEntries} content entr(y/ies).");

        return $failed === 0 ? self::SUCCESS : self::FAILURE;
    }

    /** A market-limited scheduler must still be allowed to change everything this publication replaces. */
    private function assertStillCovered(Model $scheduled, ?Model $source): void
    {
        $user = $scheduled->revisions()->where('status', 'scheduled')->first()?->creator;
        $live = $source?->status === 'published' ? $source->market_scope : [];
        if ($user && ! ($user->coversMarkets($scheduled->market_scope ?? []) && $user->coversMarkets($live ?? []))) {
            throw new ScheduledSourceChanged('The scheduling account no longer covers every affected market; item ID '.$scheduled->getKey());
        }
    }

    /** One item that cannot be published must not hold back the rest of the queue. */
    private function isolate(Model $item, string $subjectType, int &$failed, Closure $publish): void
    {
        try {
            $publish();
        } catch (RuntimeException $exception) {
            $failed++;
            report($exception);

            // A changed source never resolves by retrying, so hand the item back to an editor.
            if ($exception instanceof ScheduledSourceChanged) {
                $item->newQuery()->whereKey($item->getKey())->where('status', 'scheduled')
                    ->update(['status' => 'approved', 'published_at' => null]);
                ActivityLog::query()->create([
                    'actor_id' => null,
                    'action' => 'SCHEDULED_PUBLISH_FAILED',
                    'subject_type' => $subjectType,
                    'subject_id' => (string) $item->getKey(),
                    'description' => mb_substr($exception->getMessage(), 0, 500),
                    'metadata' => [],
                    'created_at' => now(),
                ]);
            }
        } catch (Throwable $exception) {
            $failed++;
            report($exception);
        }
    }
}
