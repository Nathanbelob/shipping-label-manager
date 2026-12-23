<?php

declare(strict_types=1);

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

final class QuoteAlreadyPurchasedException extends RuntimeException
{
    public function __construct(
        string $message = 'This shipping quote has already been purchased.',
    ) {
        parent::__construct($message, Response::HTTP_CONFLICT);
    }

    public function render(Request $request): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'error' => 'quote_already_purchased',
        ], Response::HTTP_CONFLICT);
    }
}
