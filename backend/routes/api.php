<?php

declare(strict_types=1);

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\ShipmentRateController;
use App\Http\Controllers\Api\ShippingLabelController;
use App\Http\Controllers\Api\ShippingLabelFileController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);

Route::prefix('auth')->group(function (): void {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
    });
});

Route::middleware('auth:sanctum')->group(function (): void {
    Route::post('/shipments/rates', ShipmentRateController::class);

    Route::get('/labels', [ShippingLabelController::class, 'index']);
    Route::post('/labels', [ShippingLabelController::class, 'store']);
    Route::get('/labels/{label}', [ShippingLabelController::class, 'show'])->whereNumber('label');
    Route::get('/labels/{label}/file', ShippingLabelFileController::class)->whereNumber('label');
});
