<?php

namespace App\Support;

class RedirectPath
{
    /** A local path in any language, optionally a legacy WordPress ?p= or ?page_id= permalink. */
    public const PATTERN = '/^\/(?!\/)[\p{L}\p{M}\p{N}_\/.\-]*(?:\?(?:p|page_id)=[0-9]+)?$/u';

    /** Stores and matches paths in one form: percent-decoded and without a trailing slash. */
    public static function normalize(string $path): string
    {
        [$path, $query] = array_pad(explode('?', $path, 2), 2, null);
        $path = rawurldecode($path);
        if (strlen($path) > 1) {
            $path = rtrim($path, '/') ?: '/';
        }

        return $query === null ? $path : $path.'?'.$query;
    }
}
