<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\ShippingLabel;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ShippingLabel
 */
final class ShippingLabelResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'easypost_shipment_id' => $this->easypost_shipment_id,
            'easypost_rate_id' => $this->easypost_rate_id,
            'carrier' => $this->carrier,
            'service' => $this->service,
            'rate' => $this->rate_formatted,
            'rate_cents' => $this->rate_cents,
            'currency' => $this->currency,
            'delivery_days' => $this->delivery_days,
            'tracking_code' => $this->tracking_code,
            'tracker_public_url' => $this->tracker_public_url,
            'label_format' => $this->label_format->value,
            'label_mime_type' => $this->label_mime_type,
            'label_url' => $this->label_url,
            'file_url' => "/api/labels/{$this->id}/file",
            'from_address' => [
                'name' => $this->from_name,
                'company' => $this->from_company,
                'street1' => $this->from_street1,
                'street2' => $this->from_street2,
                'city' => $this->from_city,
                'state' => $this->from_state,
                'zip' => $this->from_zip,
                'country' => $this->from_country,
                'phone' => $this->from_phone,
            ],
            'to_address' => [
                'name' => $this->to_name,
                'company' => $this->to_company,
                'street1' => $this->to_street1,
                'street2' => $this->to_street2,
                'city' => $this->to_city,
                'state' => $this->to_state,
                'zip' => $this->to_zip,
                'country' => $this->to_country,
                'phone' => $this->to_phone,
            ],
            'parcel' => [
                'length' => (float) $this->parcel_length,
                'width' => (float) $this->parcel_width,
                'height' => (float) $this->parcel_height,
                'weight' => (float) $this->parcel_weight,
                'dimension_unit' => 'in',
                'weight_unit' => 'oz',
            ],
            'purchased_at' => $this->purchased_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
