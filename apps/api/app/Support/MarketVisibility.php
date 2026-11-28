<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class MarketVisibility
{
    /** Limits a query on a market_scope column to records that touch one of the user's markets. */
    public static function apply(Builder $query, User $user): Builder
    {
        $markets = $user->marketRestriction();
        if ($markets === null) {
            return $query;
        }

        return $query->where(function (Builder $nested) use ($markets): void {
            foreach ($markets as $market) {
                $nested->orWhereJsonContains('market_scope', $market);
            }
        });
    }
}
