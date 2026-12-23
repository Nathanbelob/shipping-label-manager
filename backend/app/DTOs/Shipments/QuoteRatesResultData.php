<?php

declare(strict_types=1);

namespace App\DTOs\Shipments;

use App\Enums\LabelFormat;

final readonly class QuoteRatesResultData
{
    /**
     * @param  list<UspsRateData>  $rates
     */
    public function __construct(
        public string $shipmentId,
        public LabelFormat $labelFormat,
        public array $rates,
    ) {}
}
