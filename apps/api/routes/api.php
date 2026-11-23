<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PublicSiteController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', fn () => response()->json([
        'status' => 'ok',
        'service' => 'nds-technology-api',
        'version' => 'v1',
    ]));

    Route::get('/public/site', [PublicSiteController::class, 'show']);

    Route::middleware('throttle:5,1')->post('/auth/login', [AuthController::class, 'login']);
    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
    });
});
