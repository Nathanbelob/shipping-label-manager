<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\LabelFormat;
use App\Enums\QuoteStatus;
use App\Models\ShipmentQuote;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

final class ShipmentRatesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Http::preventStrayRequests();
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function validPayload(array $overrides = []): array
    {
        return array_replace_recursive([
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
            'label_format' => 'PNG',
        ], $overrides);
    }

    public function test_unauthenticated_user_cannot_request_rates(): void
    {
        $this->postJson('/api/shipments/rates', $this->validPayload())
            ->assertUnauthorized();
    }

    public function test_it_filters_strictly_to_usps_rates_sorts_by_price_and_persists_quote(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        Http::fake([
            'https://api.easypost.com/v2/shipments' => Http::response([
                'id' => 'shp_test_123456',
                'rates' => [
                    [
                        'id' => 'rate_ups_cheap',
                        'carrier' => 'UPS',
                        'service' => 'Ground',
                        'rate' => '4.00',
                        'currency' => 'USD',
                        'delivery_days' => 4,
                        'delivery_date_guaranteed' => false,
                    ],
                    [
                        'id' => 'rate_usps_priority',
                        'carrier' => 'USPS',
                        'service' => 'Priority',
                        'rate' => '8.45',
                        'currency' => 'USD',
                        'delivery_days' => 2,
                        'delivery_date_guaranteed' => false,
                    ],
                    [
                        'id' => 'rate_fedex_2day',
                        'carrier' => 'FedEx',
                        'service' => 'FEDEX_2_DAY',
                        'rate' => '12.00',
                        'currency' => 'USD',
                        'delivery_days' => 2,
                        'delivery_date_guaranteed' => true,
                    ],
                    [
                        'id' => 'rate_dhl_express',
                        'carrier' => 'DHL',
                        'service' => 'Express',
                        'rate' => '15.00',
                        'currency' => 'USD',
                        'delivery_days' => 1,
                        'delivery_date_guaranteed' => true,
                    ],
                    [
                        'id' => 'rate_usps_ground',
                        'carrier' => 'USPS',
                        'service' => 'GroundAdvantage',
                        'rate' => '5.93',
                        'currency' => 'USD',
                        'delivery_days' => 3,
                        'delivery_date_guaranteed' => false,
                    ],
                    [
                        'id' => 'rate_usps_express',
                        'carrier' => 'USPS',
                        'service' => 'Express',
                        'rate' => '26.35',
                        'currency' => 'USD',
                        'delivery_days' => 1,
                        'delivery_date_guaranteed' => true,
                    ],
                ],
            ], 201),
        ]);

        $response = $this->postJson('/api/shipments/rates', $this->validPayload([
            'from_address' => ['state' => 'ca', 'country' => 'us'],
            'label_format' => 'png',
        ]));

        $response
            ->assertOk()
            ->assertJsonPath('data.shipment_id', 'shp_test_123456')
            ->assertJsonPath('data.label_format', 'PNG')
            ->assertJsonCount(3, 'data.rates')
            ->assertJsonPath('data.rates.0.id', 'rate_usps_ground')
            ->assertJsonPath('data.rates.0.carrier', 'USPS')
            ->assertJsonPath('data.rates.0.rate', '5.93')
            ->assertJsonPath('data.rates.0.rate_cents', 593)
            ->assertJsonPath('data.rates.1.id', 'rate_usps_priority')
            ->assertJsonPath('data.rates.1.rate_cents', 845)
            ->assertJsonPath('data.rates.2.id', 'rate_usps_express')
            ->assertJsonPath('data.rates.2.rate_cents', 2635);

        Http::assertSent(function (Request $request): bool {
            return $request->url() === 'https://api.easypost.com/v2/shipments'
                && $request->method() === 'POST'
                && data_get($request->data(), 'shipment.options.label_format') === 'PNG'
                && data_get($request->data(), 'shipment.from_address.country') === 'US'
                && data_get($request->data(), 'shipment.from_address.state') === 'CA'
                && data_get($request->data(), 'shipment.to_address.zip') === '90277-1234';
        });

        $quote = ShipmentQuote::query()->where('easypost_shipment_id', 'shp_test_123456')->first();

        $this->assertNotNull($quote);
        $this->assertSame($user->id, $quote->user_id);
        $this->assertSame(QuoteStatus::QUOTED, $quote->status);
        $this->assertSame(LabelFormat::PNG, $quote->label_format);
        $this->assertCount(3, $quote->usps_rates);
        $this->assertNotNull($quote->expires_at);
    }

    public function test_it_rejects_non_us_addresses_invalid_states_invalid_zips_and_invalid_parcel(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $response = $this->postJson('/api/shipments/rates', $this->validPayload([
            'from_address' => [
                'country' => 'BR',
                'state' => 'XX',
                'zip' => '1234',
            ],
            'to_address' => [
                'country' => 'CA',
                'state' => 'ON',
                'zip' => 'ABCDE',
            ],
            'parcel' => [
                'length' => 0,
                'width' => -2,
                'height' => 0,
                'weight' => -1,
            ],
        ]));

        $response
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'from_address.country',
                'from_address.state',
                'from_address.zip',
                'to_address.country',
                'to_address.state',
                'to_address.zip',
                'parcel.length',
                'parcel.width',
                'parcel.height',
                'parcel.weight',
            ]);

        Http::assertNothingSent();
    }

    public function test_it_returns_422_when_easypost_returns_no_usps_rates(): void
    {
        Sanctum::actingAs(User::factory()->create());

        Http::fake([
            'https://api.easypost.com/v2/shipments' => Http::response([
                'id' => 'shp_no_usps',
                'rates' => [
                    [
                        'id' => 'rate_ups_1',
                        'carrier' => 'UPS',
                        'service' => 'Ground',
                        'rate' => '7.50',
                        'currency' => 'USD',
                    ],
                ],
            ], 201),
        ]);

        $this->postJson('/api/shipments/rates', $this->validPayload())
            ->assertUnprocessable()
            ->assertJsonPath('error', 'no_usps_rates_available');

        $this->assertDatabaseCount('shipment_quotes', 0);
    }

    public function test_it_returns_sanitized_502_when_easypost_fails_and_never_leaks_api_key(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $secretKey = 'EZTK_live_secret_must_never_leak_999';
        config()->set('easypost.api_key', $secretKey);

        Http::fake([
            'https://api.easypost.com/v2/shipments' => Http::response([
                'error' => [
                    'code' => 'INTERNAL_SERVER_ERROR',
                    'message' => "Upstream failure with key {$secretKey}",
                ],
            ], 500),
        ]);

        $response = $this->postJson('/api/shipments/rates', $this->validPayload());

        $response
            ->assertStatus(502)
            ->assertJsonPath('error', 'easypost_upstream_error');

        $this->assertStringNotContainsString($secretKey, (string) $response->getContent());
    }

    public function test_it_returns_502_when_easypost_connection_times_out(): void
    {
        Sanctum::actingAs(User::factory()->create());

        Http::fake([
            'https://api.easypost.com/v2/shipments' => static function (): never {
                throw new ConnectionException('Connection timed out');
            },
        ]);

        $this->postJson('/api/shipments/rates', $this->validPayload())
            ->assertStatus(502)
            ->assertJsonPath('error', 'easypost_connection_failed');
    }
}
