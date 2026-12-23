<?php

declare(strict_types=1);

namespace App\DTOs\Shipments;

final readonly class ParcelData
{
    public function __construct(
        public float $length,
        public float $width,
        public float $height,
        public float $weight,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public static function fromArray(array $data): self
    {
        return new self(
            length: round((float) $data['length'], 2),
            width: round((float) $data['width'], 2),
            height: round((float) $data['height'], 2),
            weight: round((float) $data['weight'], 2),
        );
    }

    /**
     * @return array{length: float, width: float, height: float, weight: float}
     */
    public function toArray(): array
    {
        return [
            'length' => $this->length,
            'width' => $this->width,
            'height' => $this->height,
            'weight' => $this->weight,
        ];
    }

    /**
     * @return array{length: float, width: float, height: float, weight: float}
     */
    public function toEasyPostArray(): array
    {
        return $this->toArray();
    }
}
