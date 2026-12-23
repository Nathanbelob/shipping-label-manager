<?php

declare(strict_types=1);

namespace App\DTOs\Shipments;

use InvalidArgumentException;

final readonly class UspsRateData
{
    public function __construct(
        public string $id,
        public string $carrier,
        public string $service,
        public string $rate,
        public int $rateCents,
        public string $currency,
        public ?int $deliveryDays,
        public bool $deliveryDateGuaranteed,
    ) {}

    public static function parseRateToCents(string|int|float $rate): int
    {
        $normalized = is_string($rate)
            ? trim($rate)
            : sprintf('%.4f', (float) $rate);

        if (! preg_match('/^(\d+)(?:\.(\d+))?$/', $normalized, $matches)) {
            throw new InvalidArgumentException("Invalid monetary amount: {$normalized}");
        }

        $dollars = (int) $matches[1];
        $fraction = $matches[2] ?? '';
        $padded = str_pad($fraction, 3, '0');

        $cents = (int) substr($padded, 0, 2);
        $roundUp = ((int) $padded[2]) >= 5 ? 1 : 0;

        return ($dollars * 100) + $cents + $roundUp;
    }

    public static function formatCents(int $cents): string
    {
        return number_format($cents / 100, 2, '.', '');
    }

    /**
     * @param  array<string, mixed>  $rate
     */
    public static function fromEasyPostRate(array $rate): self
    {
        $rawRate = $rate['rate'] ?? null;

        if (! is_string($rawRate) && ! is_int($rawRate) && ! is_float($rawRate)) {
            throw new InvalidArgumentException('Rate amount is missing or invalid.');
        }

        $rateCents = self::parseRateToCents($rawRate);

        $deliveryDays = $rate['delivery_days'] ?? null;

        return new self(
            id: (string) ($rate['id'] ?? ''),
            carrier: strtoupper(trim((string) ($rate['carrier'] ?? 'USPS'))),
            service: (string) ($rate['service'] ?? ''),
            rate: self::formatCents($rateCents),
            rateCents: $rateCents,
            currency: strtoupper(trim((string) ($rate['currency'] ?? 'USD'))),
            deliveryDays: is_numeric($deliveryDays) ? (int) $deliveryDays : null,
            deliveryDateGuaranteed: (bool) ($rate['delivery_date_guaranteed'] ?? false),
        );
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public static function fromArray(array $data): self
    {
        $rateCents = isset($data['rate_cents'])
            ? (int) $data['rate_cents']
            : self::parseRateToCents((string) ($data['rate'] ?? '0'));

        $deliveryDays = $data['delivery_days'] ?? null;

        return new self(
            id: (string) ($data['id'] ?? ''),
            carrier: strtoupper(trim((string) ($data['carrier'] ?? 'USPS'))),
            service: (string) ($data['service'] ?? ''),
            rate: self::formatCents($rateCents),
            rateCents: $rateCents,
            currency: strtoupper(trim((string) ($data['currency'] ?? 'USD'))),
            deliveryDays: is_numeric($deliveryDays) ? (int) $deliveryDays : null,
            deliveryDateGuaranteed: (bool) ($data['delivery_date_guaranteed'] ?? false),
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'carrier' => $this->carrier,
            'service' => $this->service,
            'rate' => $this->rate,
            'rate_cents' => $this->rateCents,
            'currency' => $this->currency,
            'delivery_days' => $this->deliveryDays,
            'delivery_date_guaranteed' => $this->deliveryDateGuaranteed,
        ];
    }
}
