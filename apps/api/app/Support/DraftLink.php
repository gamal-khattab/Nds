<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Model;

class DraftLink
{
    /**
     * Points a draft at whatever is live on its target URL now, so publishing it replaces
     * that version instead of creating a duplicate or conflicting with an outdated source.
     */
    public static function attributes(Model $item, string $groupColumn, string $sourceColumn): array
    {
        $prefix = 'archived-'.$item->id.'-';
        $target = str_starts_with($item->slug, $prefix)
            ? substr($item->slug, strlen($prefix))
            : ($item->publish_slug ?? $item->slug);

        $others = fn () => $item->newQuery()
            ->where($groupColumn, $item->{$groupColumn})
            ->whereKeyNot($item->getKey());
        $live = $others()->where('slug', $target)->where('status', 'published')->first();

        if ($live) {
            return [$sourceColumn => $live->getKey(), 'publish_slug' => $target];
        }

        return [
            'slug' => $others()->where('slug', $target)->exists() ? $item->slug : $target,
            $sourceColumn => null,
            'publish_slug' => null,
        ];
    }
}
