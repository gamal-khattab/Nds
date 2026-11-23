<?php

use App\Http\Controllers\Api\AdminLeadController;
use App\Http\Controllers\Api\AdminPageController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PublicContactController;
use App\Http\Controllers\Api\PublicSiteController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', fn () => response()->json([
        'status' => 'ok',
        'service' => 'nds-technology-api',
        'version' => 'v1',
    ]));

    Route::get('/public/site', [PublicSiteController::class, 'show']);
    Route::middleware('throttle:5,1')->post('/public/contact', [PublicContactController::class, 'store']);

    Route::middleware('throttle:5,1')->post('/auth/login', [AuthController::class, 'login']);
    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        Route::prefix('admin')->group(function (): void {
            Route::get('/pages', [AdminPageController::class, 'index']);
            Route::post('/pages', [AdminPageController::class, 'store']);
            Route::get('/pages/{page}', [AdminPageController::class, 'show']);
            Route::patch('/pages/{page}', [AdminPageController::class, 'update']);
            Route::post('/pages/{page}/submit-review', [AdminPageController::class, 'submitForReview']);
            Route::post('/pages/{page}/approve', [AdminPageController::class, 'approve']);
            Route::post('/pages/{page}/publish', [AdminPageController::class, 'publish']);
            Route::post('/pages/{page}/archive', [AdminPageController::class, 'archive']);
            Route::get('/pages/{page}/revisions', [AdminPageController::class, 'revisions']);

            Route::get('/leads', [AdminLeadController::class, 'index']);
            Route::patch('/leads/{lead}', [AdminLeadController::class, 'update']);
        });
    });
});
