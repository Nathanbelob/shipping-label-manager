<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\LabelFormat;
use App\Enums\QuoteStatus;
use App\Models\ShipmentQuote;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ShipmentQuote>
 */
class ShipmentQuoteFactory extends Factory
{
    protected $model = ShipmentQuote::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'easypost_shipment_id' => 'shp_'.Str::lower(Str::random(24)),
            'status' => QuoteStatus::QUOTED,
            'label_format' => LabelFormat::PNG,
            'from_address' => [
                'name' => 'Dr. Steve Brule',
                'company' => 'EasyPost',
                'street1' => '417 Montgomery Street',
                'street2' => '5th Floor',
                'city' => 'San Francisco',
                'state' => 'CA',
                'zip' => '94104',
                'country' => 'US',
                'phone' => '415-528-7555',
            ],
            'to_address' => [
                'name' => 'George Costanza',
                'company' => null,
                'street1' => '179 N Harbor Dr',
                'street2' => null,
                'city' => 'Redondo Beach',
                'state' => 'CA',
                'zip' => '90277-1234',
                'country' => 'US',
                'phone' => '310-808-5243',
            ],
            'parcel' => [
                'length' => 10.5,
                'width' => 8.0,
                'height' => 4.0,
                'weight' => 15.5,
            ],
            'usps_rates' => [
                [
                    'id' => 'rate_usps_ground',
                    'carrier' => 'USPS',
                    'service' => 'GroundAdvantage',
                    'rate' => '5.93',
                    'rate_cents' => 593,
                    'currency' => 'USD',
                    'delivery_days' => 3,
                    'delivery_date_guaranteed' => false,
                ],
                [
                    'id' => 'rate_usps_priority',
                    'carrier' => 'USPS',
                    'service' => 'Priority',
                    'rate' => '8.45',
                    'rate_cents' => 845,
                    'currency' => 'USD',
                    'delivery_days' => 2,
                    'delivery_date_guaranteed' => false,
                ],
            ],
            'expires_at' => now()->addHour(),
        ];
    }

    public function purchased(): static
    {
        return $this->state(fn (): array => [
            'status' => QuoteStatus::PURCHASED,
        ]);
    }

    public function expired(): static
    {
        return $this->state(fn (): array => [
            'status' => QuoteStatus::QUOTED,
            'expires_at' => now()->subMinutes(5),
        ]);
    }

    public function pdf(): static
    {
        return $this->state(fn (): array => [
            'label_format' => LabelFormat::PDF,
        ]);
    }
}
