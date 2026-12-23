<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\DTOs\Shipments\UspsRateData;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @property UspsRateData $resource
 */
final class UspsRateResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->id,
            'carrier' => $this->resource->carrier,
            'service' => $this->resource->service,
            'rate' => $this->resource->rate,
            'rate_cents' => $this->resource->rateCents,
            'currency' => $this->resource->currency,
            'delivery_days' => $this->resource->deliveryDays,
            'delivery_date_guaranteed' => $this->resource->deliveryDateGuaranteed,
        ];
    }
}
