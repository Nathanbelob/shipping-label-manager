<?php

declare(strict_types=1);

namespace App\DTOs\Shipments;

use App\Enums\UsState;

final readonly class AddressData
{
    public function __construct(
        public string $name,
        public ?string $company,
        public string $street1,
        public ?string $street2,
        public string $city,
        public UsState $state,
        public string $zip,
        public string $country = 'US',
        public ?string $phone = null,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public static function fromArray(array $data): self
    {
        return new self(
            name: trim((string) $data['name']),
            company: self::nullableString($data['company'] ?? null),
            street1: trim((string) $data['street1']),
            street2: self::nullableString($data['street2'] ?? null),
            city: trim((string) $data['city']),
            state: UsState::from(strtoupper(trim((string) $data['state']))),
            zip: trim((string) $data['zip']),
            country: strtoupper(trim((string) ($data['country'] ?? 'US'))),
            phone: self::nullableString($data['phone'] ?? null),
        );
    }

    /**
     * @return array<string, ?string>
     */
    public function toArray(): array
    {
        return [
            'name' => $this->name,
            'company' => $this->company,
            'street1' => $this->street1,
            'street2' => $this->street2,
            'city' => $this->city,
            'state' => $this->state->value,
            'zip' => $this->zip,
            'country' => $this->country,
            'phone' => $this->phone,
        ];
    }

    /**
     * @return array<string, string>
     */
    public function toEasyPostArray(): array
    {
        $payload = [
            'name' => $this->name,
            'street1' => $this->street1,
            'city' => $this->city,
            'state' => $this->state->value,
            'zip' => $this->zip,
            'country' => $this->country,
        ];

        if ($this->company !== null) {
            $payload['company'] = $this->company;
        }

        if ($this->street2 !== null) {
            $payload['street2'] = $this->street2;
        }

        if ($this->phone !== null) {
            $payload['phone'] = $this->phone;
        }

        return $payload;
    }

    private static function nullableString(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed === '' ? null : $trimmed;
    }
}
