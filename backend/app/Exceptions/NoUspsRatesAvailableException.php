<?php

declare(strict_types=1);

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

final class NoUspsRatesAvailableException extends RuntimeException
{
    public function __construct(
        string $message = 'No USPS shipping rates are available for the provided addresses and parcel.',
    ) {
        parent::__construct($message, Response::HTTP_UNPROCESSABLE_ENTITY);
    }

    public function render(Request $request): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'error' => 'no_usps_rates_available',
        ], Response::HTTP_UNPROCESSABLE_ENTITY);
    }
}
