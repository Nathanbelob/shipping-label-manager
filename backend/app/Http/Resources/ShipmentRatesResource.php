<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\DTOs\Shipments\QuoteRatesResultData;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property QuoteRatesResultData $resource
 */
final class ShipmentRatesResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'shipment_id' => $this->resource->shipmentId,
            'label_format' => $this->resource->labelFormat->value,
            'rates' => UspsRateResource::collection($this->resource->rates),
        ];
    }
}
