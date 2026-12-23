<?php

declare(strict_types=1);

namespace App\Services\EasyPost;

use App\DTOs\Labels\PurchasedShipmentData;
use App\DTOs\Shipments\CreateRatesData;
use App\Enums\LabelFormat;
use App\Exceptions\EasyPostException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

final class EasyPostClient
{
    public function __construct(
        private readonly ?string $apiKey = null,
        private readonly ?string $baseUrl = null,
        private readonly ?int $timeout = null,
    ) {}

    /**
     * Create a shipment in EasyPost to retrieve carrier rates.
     *
     * @return array{id: string, rates: list<array<string, mixed>>}
     */
    public function createShipment(CreateRatesData $data): array
    {
        $apiKey = $this->resolveApiKey();

        try {
            $response = $this->request($apiKey)->post('/shipments', [
                'shipment' => [
                    'from_address' => $data->fromAddress->toEasyPostArray(),
                    'to_address' => $data->toAddress->toEasyPostArray(),
                    'parcel' => $data->parcel->toEasyPostArray(),
                    'options' => [
                        'label_format' => $data->labelFormat->value,
                    ],
                ],
            ]);
        } catch (ConnectionException $exception) {
            throw EasyPostException::connectionFailed($exception);
        }

        if ($response->failed()) {
            throw EasyPostException::fromResponse(
                upstreamStatus: $response->status(),
                payload: $this->safeJson($response),
                apiKey: $apiKey,
            );
        }

        $payload = $this->safeJson($response);

        if (
            ! is_array($payload)
            || ! is_string($payload['id'] ?? null)
            || trim($payload['id']) === ''
            || ! is_array($payload['rates'] ?? null)
        ) {
            throw EasyPostException::invalidPayload('shipment');
        }

        /** @var list<array<string, mixed>> $rates */
        $rates = array_values(array_filter(
            $payload['rates'],
            static fn (mixed $rate): bool => is_array($rate),
        ));

        return [
            'id' => trim($payload['id']),
            'rates' => $rates,
        ];
    }

    /**
     * Purchase a specific rate on an existing EasyPost shipment.
     */
    public function buyShipment(
        string $shipmentId,
        string $rateId,
        LabelFormat $requestedFormat = LabelFormat::PNG,
    ): PurchasedShipmentData {
        $apiKey = $this->resolveApiKey();

        try {
            $response = $this->request($apiKey)->post(
                sprintf('/shipments/%s/buy', urlencode($shipmentId)),
                [
                    'rate' => [
                        'id' => $rateId,
                    ],
                ],
            );
        } catch (ConnectionException $exception) {
            throw EasyPostException::connectionFailed($exception);
        }

        if ($response->failed()) {
            throw EasyPostException::fromResponse(
                upstreamStatus: $response->status(),
                payload: $this->safeJson($response),
                apiKey: $apiKey,
            );
        }

        $payload = $this->safeJson($response);

        if (! is_array($payload)) {
            throw EasyPostException::invalidPayload('purchased shipment');
        }

        return PurchasedShipmentData::fromEasyPostResponse($payload, $requestedFormat);
    }

    /**
     * Download the binary label file from EasyPost's hosted label URL.
     */
    public function downloadLabelFile(string $labelUrl): string
    {
        try {
            $response = Http::timeout($this->resolveTimeout())->get($labelUrl);
        } catch (ConnectionException $exception) {
            throw EasyPostException::labelDownloadFailed($exception);
        }

        if ($response->failed()) {
            throw EasyPostException::labelDownloadFailed();
        }

        $contents = $response->body();

        if ($contents === '') {
            throw EasyPostException::labelDownloadFailed();
        }

        return $contents;
    }

    private function request(string $apiKey): PendingRequest
    {
        return Http::baseUrl($this->resolveBaseUrl())
            ->withBasicAuth($apiKey, '')
            ->acceptJson()
            ->asJson()
            ->timeout($this->resolveTimeout());
    }

    private function resolveApiKey(): string
    {
        $apiKey = trim($this->apiKey ?? (string) config('easypost.api_key', ''));

        if ($apiKey === '') {
            throw EasyPostException::missingApiKey();
        }

        return $apiKey;
    }

    private function resolveBaseUrl(): string
    {
        return rtrim($this->baseUrl ?? (string) config('easypost.base_url', 'https://api.easypost.com/v2'), '/');
    }

    private function resolveTimeout(): int
    {
        return max(1, $this->timeout ?? (int) config('easypost.timeout', 15));
    }

    /**
     * @return array<string, mixed>|null
     */
    private function safeJson(Response $response): ?array
    {
        $decoded = $response->json();

        return is_array($decoded) ? $decoded : null;
    }
}
