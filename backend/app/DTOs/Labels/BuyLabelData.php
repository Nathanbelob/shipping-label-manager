<?php

declare(strict_types=1);

namespace App\DTOs\Labels;

final readonly class BuyLabelData
{
    public function __construct(
        public string $shipmentId,
        public string $rateId,
    ) {}
}
