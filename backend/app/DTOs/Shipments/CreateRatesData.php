<?php

declare(strict_types=1);

namespace App\DTOs\Shipments;

use App\Enums\LabelFormat;

final readonly class CreateRatesData
{
    public function __construct(
        public AddressData $fromAddress,
        public AddressData $toAddress,
        public ParcelData $parcel,
        public LabelFormat $labelFormat = LabelFormat::PNG,
    ) {}
}
