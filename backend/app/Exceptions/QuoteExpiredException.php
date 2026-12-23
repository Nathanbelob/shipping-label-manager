<?php

declare(strict_types=1);

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

final class QuoteExpiredException extends RuntimeException
{
    public function __construct(
        string $message = 'This shipping quote has expired. Please request new USPS rates and try again.',
    ) {
        parent::__construct($message, Response::HTTP_CONFLICT);
    }

    public function render(Request $request): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'error' => 'quote_expired',
        ], Response::HTTP_CONFLICT);
    }
}
