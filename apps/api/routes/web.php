<?php

use Illuminate\Support\Facades\Route;

Route::get('/', fn () => response()->json([
    'service' => 'nds-technology-api',
    'status' => 'ok',
]));
