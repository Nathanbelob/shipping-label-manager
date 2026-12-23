<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Exceptions\EasyPostException;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Response;

final class EasyPostExceptionTest extends TestCase
{
    public function test_sanitize_message_redacts_api_keys_and_authorization_headers(): void
    {
        $secretKey = 'EZTK_super_secret_key_987654';
        $raw = "Request failed for key {$secretKey} with Authorization: Basic dXNlcjpwYXNz and token EZAK_other_key_123";

        $sanitized = EasyPostException::sanitizeMessage($raw, $secretKey);

        $this->assertStringNotContainsString($secretKey, $sanitized);
        $this->assertStringNotContainsString('EZAK_other_key_123', $sanitized);
        $this->assertStringNotContainsString('dXNlcjpwYXNz', $sanitized);
        $this->assertStringContainsString('[REDACTED]', $sanitized);
    }

    public function test_from_response_hides_upstream_auth_details_behind_502(): void
    {
        $secretKey = 'EZTK_secret_auth_key_111';
        $exception = EasyPostException::fromResponse(
            upstreamStatus: Response::HTTP_UNAUTHORIZED,
            payload: [
                'error' => [
                    'code' => 'APIKEY.INACTIVE',
                    'message' => "API key {$secretKey} is invalid.",
                ],
            ],
            apiKey: $secretKey,
        );

        $this->assertSame(Response::HTTP_BAD_GATEWAY, $exception->statusCode);
        $this->assertSame('easypost_auth_failed', $exception->errorCode);
        $this->assertStringNotContainsString($secretKey, $exception->getMessage());
    }

    public function test_from_response_detects_expired_quote_errors(): void
    {
        $exception = EasyPostException::fromResponse(
            upstreamStatus: Response::HTTP_UNPROCESSABLE_ENTITY,
            payload: [
                'error' => [
                    'code' => 'SHIPMENT.RATES.EXPIRED',
                    'message' => 'The selected rate has expired.',
                ],
            ],
        );

        $this->assertTrue($exception->isQuoteExpired());
        $this->assertSame(Response::HTTP_CONFLICT, $exception->statusCode);
        $this->assertSame('quote_expired', $exception->errorCode);
    }

    public function test_from_response_maps_422_validation_error_with_sanitized_message(): void
    {
        $secretKey = 'EZTK_leak_test_999';
        $exception = EasyPostException::fromResponse(
            upstreamStatus: Response::HTTP_UNPROCESSABLE_ENTITY,
            payload: [
                'error' => [
                    'code' => 'ADDRESS.VERIFY.FAILURE',
                    'message' => "Invalid postal code for {$secretKey}",
                ],
            ],
            apiKey: $secretKey,
        );

        $this->assertSame(Response::HTTP_UNPROCESSABLE_ENTITY, $exception->statusCode);
        $this->assertStringNotContainsString($secretKey, $exception->getMessage());
        $this->assertStringContainsString('Invalid postal code', $exception->getMessage());
    }
}
