<?php

declare(strict_types=1);

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

final class InvalidRateSelectionException extends RuntimeException
{
    public function __construct(
        string $message = 'The selected shipping rate is not a valid USPS rate for this shipment.',
    ) {
        parent::__construct($message, Response::HTTP_UNPROCESSABLE_ENTITY);
    }

    public function render(Request $request): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'error' => 'invalid_rate_selection',
        ], Response::HTTP_UNPROCESSABLE_ENTITY);
    }
}
