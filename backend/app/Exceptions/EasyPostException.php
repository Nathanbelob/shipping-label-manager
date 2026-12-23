<?php

declare(strict_types=1);

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

final class EasyPostException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly int $statusCode = Response::HTTP_BAD_GATEWAY,
        public readonly string $errorCode = 'easypost_error',
        public readonly bool $quoteExpired = false,
        ?Throwable $previous = null,
    ) {
        parent::__construct($message, $statusCode, $previous);
    }

    public static function missingApiKey(): self
    {
        return new self(
            message: 'Shipping provider is not configured on the server.',
            statusCode: Response::HTTP_BAD_GATEWAY,
            errorCode: 'easypost_not_configured',
        );
    }

    public static function connectionFailed(?Throwable $previous = null): self
    {
        return new self(
            message: 'Unable to communicate with the shipping provider. Please try again later.',
            statusCode: Response::HTTP_BAD_GATEWAY,
            errorCode: 'easypost_connection_failed',
            previous: $previous,
        );
    }

    public static function invalidPayload(string $context = 'response'): self
    {
        return new self(
            message: sprintf('Received an unexpected %s from the shipping provider.', $context),
            statusCode: Response::HTTP_BAD_GATEWAY,
            errorCode: 'easypost_invalid_response',
        );
    }

    public static function labelDownloadFailed(?Throwable $previous = null): self
    {
        return new self(
            message: 'Failed to download the shipping label file from the provider. Please try again.',
            statusCode: Response::HTTP_BAD_GATEWAY,
            errorCode: 'easypost_label_download_failed',
            previous: $previous,
        );
    }

    /**
     * Build a sanitized exception from an EasyPost HTTP error response.
     *
     * @param  array<string, mixed>|null  $payload
     */
    public static function fromResponse(
        int $upstreamStatus,
        ?array $payload,
        ?string $apiKey = null,
    ): self {
        $error = is_array($payload['error'] ?? null) ? $payload['error'] : [];
        $upstreamCode = is_string($error['code'] ?? null) ? $error['code'] : '';
        $upstreamMessage = is_string($error['message'] ?? null) ? $error['message'] : '';

        $normalizedCode = strtoupper($upstreamCode);
        $normalizedMessage = strtolower($upstreamMessage);

        $isExpired = str_contains($normalizedCode, 'EXPIRED')
            || str_contains($normalizedMessage, 'expired')
            || str_contains($normalizedMessage, 'rate is no longer available');

        if ($isExpired) {
            return new self(
                message: 'This shipping quote has expired. Please request new USPS rates and try again.',
                statusCode: Response::HTTP_CONFLICT,
                errorCode: 'quote_expired',
                quoteExpired: true,
            );
        }

        // Never leak upstream authentication or internal server details.
        if ($upstreamStatus === Response::HTTP_UNAUTHORIZED || $upstreamStatus === Response::HTTP_FORBIDDEN) {
            return new self(
                message: 'Shipping provider authentication failed. Please contact support.',
                statusCode: Response::HTTP_BAD_GATEWAY,
                errorCode: 'easypost_auth_failed',
            );
        }

        if ($upstreamStatus === Response::HTTP_UNPROCESSABLE_ENTITY || $upstreamStatus === Response::HTTP_BAD_REQUEST) {
            $safeMessage = self::sanitizeMessage($upstreamMessage, $apiKey);

            return new self(
                message: $safeMessage !== ''
                    ? $safeMessage
                    : 'The shipping provider rejected the shipment details. Please verify the addresses and parcel dimensions.',
                statusCode: Response::HTTP_UNPROCESSABLE_ENTITY,
                errorCode: 'easypost_validation_error',
            );
        }

        return new self(
            message: 'The shipping provider encountered an unexpected error. Please try again later.',
            statusCode: Response::HTTP_BAD_GATEWAY,
            errorCode: 'easypost_upstream_error',
        );
    }

    public static function sanitizeMessage(string $message, ?string $apiKey = null): string
    {
        $sanitized = $message;

        if ($apiKey !== null && $apiKey !== '') {
            $sanitized = str_replace($apiKey, '[REDACTED]', $sanitized);
        }

        $sanitized = (string) preg_replace('/\bEZ[AT]K[A-Za-z0-9_\-]+\b/', '[REDACTED]', $sanitized);
        $sanitized = (string) preg_replace('/\b(?:Basic|Bearer)\s+[A-Za-z0-9+\/=._\-]+/i', '[REDACTED]', $sanitized);
        $sanitized = (string) preg_replace('/\s+/', ' ', trim($sanitized));

        if (mb_strlen($sanitized) > 300) {
            return mb_substr($sanitized, 0, 297).'...';
        }

        return $sanitized;
    }

    public function isQuoteExpired(): bool
    {
        return $this->quoteExpired;
    }

    public function render(Request $request): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'error' => $this->errorCode,
        ], $this->statusCode);
    }
}
