<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\LabelFormat;
use App\Models\ShippingLabel;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ShippingLabel>
 */
class ShippingLabelFactory extends Factory
{
    protected $model = ShippingLabel::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $shipmentId = 'shp_'.Str::lower(Str::random(24));

        return [
            'user_id' => User::factory(),
            'shipment_quote_id' => null,
            'easypost_shipment_id' => $shipmentId,
            'easypost_rate_id' => 'rate_'.Str::lower(Str::random(20)),
            'easypost_postage_label_id' => 'pl_'.Str::lower(Str::random(20)),
            'carrier' => 'USPS',
            'service' => 'GroundAdvantage',
            'rate_cents' => 593,
            'currency' => 'USD',
            'delivery_days' => 3,
            'tracking_code' => '94001001093611'.fake()->numerify('########'),
            'tracker_public_url' => 'https://track.easypost.com/'.Str::random(16),
            'label_format' => LabelFormat::PNG,
            'label_url' => "https://easypost-files.s3.us-west-2.amazonaws.com/postage_labels/{$shipmentId}.png",
            'label_file_path' => "labels/user_1/{$shipmentId}.png",
            'label_mime_type' => LabelFormat::PNG->mimeType(),
            'from_name' => 'Dr. Steve Brule',
            'from_company' => 'EasyPost',
            'from_street1' => '417 Montgomery Street',
            'from_street2' => '5th Floor',
            'from_city' => 'San Francisco',
            'from_state' => 'CA',
            'from_zip' => '94104',
            'from_country' => 'US',
            'from_phone' => '415-528-7555',
            'to_name' => fake()->name(),
            'to_company' => null,
            'to_street1' => '179 N Harbor Dr',
            'to_street2' => null,
            'to_city' => 'Redondo Beach',
            'to_state' => 'CA',
            'to_zip' => '90277',
            'to_country' => 'US',
            'to_phone' => '310-808-5243',
            'parcel_length' => 10.50,
            'parcel_width' => 8.00,
            'parcel_height' => 4.00,
            'parcel_weight' => 15.50,
            'purchased_at' => now(),
        ];
    }

    public function pdf(): static
    {
        return $this->state(function (array $attributes): array {
            $shipmentId = (string) ($attributes['easypost_shipment_id'] ?? 'shp_pdf');

            return [
                'label_format' => LabelFormat::PDF,
                'label_mime_type' => LabelFormat::PDF->mimeType(),
                'label_url' => "https://easypost-files.s3.us-west-2.amazonaws.com/postage_labels/{$shipmentId}.pdf",
                'label_file_path' => "labels/user_1/{$shipmentId}.pdf",
            ];
        });
    }
}
