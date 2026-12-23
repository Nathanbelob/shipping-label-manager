<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\LabelFormat;
use App\Enums\QuoteStatus;
use App\Models\ShipmentQuote;
use App\Models\ShippingLabel;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

final class BuyShippingLabelTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('local');
        Http::preventStrayRequests();
    }

    public function test_user_can_buy_usps_label_and_store_private_png_file(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $quote = ShipmentQuote::factory()->for($user)->create([
            'easypost_shipment_id' => 'shp_buy_png_1',
            'label_format' => LabelFormat::PNG,
        ]);

        $fakePngBytes = "\x89PNG\r\n\x1a\nFAKE_PNG_CONTENT";
        $hostedLabelUrl = 'https://easypost-files.s3.us-west-2.amazonaws.com/postage_labels/pl_001.png';

        Http::fake([
            'https://api.easypost.com/v2/shipments/shp_buy_png_1/buy' => Http::response([
                'id' => 'shp_buy_png_1',
                'tracking_code' => '9400100109361130031130',
                'selected_rate' => [
                    'id' => 'rate_usps_ground',
                    'carrier' => 'USPS',
                    'service' => 'GroundAdvantage',
                    'rate' => '5.93',
                    'currency' => 'USD',
                    'delivery_days' => 3,
                ],
                'postage_label' => [
                    'id' => 'pl_001',
                    'label_file_type' => 'image/png',
                    'label_url' => $hostedLabelUrl,
                ],
                'tracker' => [
                    'public_url' => 'https://track.easypost.com/djE6dGVzdA',
                ],
            ], 200),
            $hostedLabelUrl => Http::response($fakePngBytes, 200, ['Content-Type' => 'image/png']),
        ]);

        $response = $this->postJson('/api/labels', [
            'shipment_id' => 'shp_buy_png_1',
            'rate_id' => 'rate_usps_ground',
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.easypost_shipment_id', 'shp_buy_png_1')
            ->assertJsonPath('data.easypost_rate_id', 'rate_usps_ground')
            ->assertJsonPath('data.carrier', 'USPS')
            ->assertJsonPath('data.service', 'GroundAdvantage')
            ->assertJsonPath('data.rate', '5.93')
            ->assertJsonPath('data.rate_cents', 593)
            ->assertJsonPath('data.tracking_code', '9400100109361130031130')
            ->assertJsonPath('data.label_format', 'PNG')
            ->assertJsonPath('data.label_mime_type', 'image/png')
            ->assertJsonPath('data.from_address.state', 'CA')
            ->assertJsonPath('data.to_address.zip', '90277-1234')
            ->assertJsonPath('data.parcel.dimension_unit', 'in')
            ->assertJsonPath('data.parcel.weight_unit', 'oz');

        $label = ShippingLabel::query()->firstOrFail();

        $this->assertSame($user->id, $label->user_id);
        $this->assertSame($quote->id, $label->shipment_quote_id);
        $this->assertSame("/api/labels/{$label->id}/file", $response->json('data.file_url'));

        $expectedPath = "labels/user_{$user->id}/shp_buy_png_1.png";
        $this->assertSame($expectedPath, $label->label_file_path);
        Storage::disk('local')->assertExists($expectedPath);
        $this->assertSame($fakePngBytes, Storage::disk('local')->get($expectedPath));

        $quote->refresh();
        $this->assertSame(QuoteStatus::PURCHASED, $quote->status);

        Http::assertSent(function (Request $request): bool {
            return $request->url() === 'https://api.easypost.com/v2/shipments/shp_buy_png_1/buy'
                && data_get($request->data(), 'rate.id') === 'rate_usps_ground';
        });

        // Ensure EasyPost Basic Auth header is NOT sent to the hosted S3 label URL.
        Http::assertSent(function (Request $request) use ($hostedLabelUrl): bool {
            return $request->url() === $hostedLabelUrl
                && ! $request->hasHeader('Authorization');
        });
    }

    public function test_user_can_buy_pdf_label_format(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        ShipmentQuote::factory()->for($user)->pdf()->create([
            'easypost_shipment_id' => 'shp_buy_pdf_1',
        ]);

        $fakePdfBytes = '%PDF-1.4 FAKE PDF LABEL';
        $hostedPdfUrl = 'https://easypost-files.s3.us-west-2.amazonaws.com/postage_labels/pl_pdf.pdf';

        Http::fake([
            'https://api.easypost.com/v2/shipments/shp_buy_pdf_1/buy' => Http::response([
                'id' => 'shp_buy_pdf_1',
                'tracking_code' => '9400100109361130039999',
                'selected_rate' => [
                    'id' => 'rate_usps_priority',
                    'carrier' => 'USPS',
                    'service' => 'Priority',
                    'rate' => '8.45',
                    'currency' => 'USD',
                    'delivery_days' => 2,
                ],
                'postage_label' => [
                    'id' => 'pl_pdf',
                    'label_file_type' => 'application/pdf',
                    'label_url' => $hostedPdfUrl,
                    'label_pdf_url' => $hostedPdfUrl,
                ],
            ], 200),
            $hostedPdfUrl => Http::response($fakePdfBytes, 200, ['Content-Type' => 'application/pdf']),
        ]);

        $this->postJson('/api/labels', [
            'shipment_id' => 'shp_buy_pdf_1',
            'rate_id' => 'rate_usps_priority',
        ])
            ->assertCreated()
            ->assertJsonPath('data.label_format', 'PDF')
            ->assertJsonPath('data.label_mime_type', 'application/pdf');

        Storage::disk('local')->assertExists("labels/user_{$user->id}/shp_buy_pdf_1.pdf");
    }

    public function test_it_rejects_rate_id_not_in_quoted_usps_rates(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        ShipmentQuote::factory()->for($user)->create([
            'easypost_shipment_id' => 'shp_invalid_rate',
        ]);

        $this->postJson('/api/labels', [
            'shipment_id' => 'shp_invalid_rate',
            'rate_id' => 'rate_ups_tampered',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('error', 'invalid_rate_selection');

        Http::assertNothingSent();
        $this->assertDatabaseCount('shipping_labels', 0);
    }

    public function test_user_cannot_buy_another_users_quote(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();

        ShipmentQuote::factory()->for($owner)->create([
            'easypost_shipment_id' => 'shp_owned_by_a',
        ]);

        Sanctum::actingAs($otherUser);

        $this->postJson('/api/labels', [
            'shipment_id' => 'shp_owned_by_a',
            'rate_id' => 'rate_usps_ground',
        ])->assertForbidden();

        Http::assertNothingSent();
        $this->assertDatabaseCount('shipping_labels', 0);
    }

    public function test_it_prevents_duplicate_purchase_of_the_same_quote(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        ShipmentQuote::factory()->for($user)->purchased()->create([
            'easypost_shipment_id' => 'shp_already_bought',
        ]);

        $this->postJson('/api/labels', [
            'shipment_id' => 'shp_already_bought',
            'rate_id' => 'rate_usps_ground',
        ])
            ->assertConflict()
            ->assertJsonPath('error', 'quote_already_purchased');

        Http::assertNothingSent();
    }

    public function test_it_rejects_locally_expired_quote_and_marks_status_expired(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $quote = ShipmentQuote::factory()->for($user)->expired()->create([
            'easypost_shipment_id' => 'shp_expired_local',
        ]);

        $this->postJson('/api/labels', [
            'shipment_id' => 'shp_expired_local',
            'rate_id' => 'rate_usps_ground',
        ])
            ->assertConflict()
            ->assertJsonPath('error', 'quote_expired');

        Http::assertNothingSent();
        $this->assertSame(QuoteStatus::EXPIRED, $quote->fresh()?->status);
    }

    public function test_it_handles_easypost_reported_expired_quote_gracefully(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $quote = ShipmentQuote::factory()->for($user)->create([
            'easypost_shipment_id' => 'shp_expired_upstream',
        ]);

        Http::fake([
            'https://api.easypost.com/v2/shipments/shp_expired_upstream/buy' => Http::response([
                'error' => [
                    'code' => 'SHIPMENT.RATES.EXPIRED',
                    'message' => 'The selected rate is expired. Please re-rate the shipment.',
                ],
            ], 422),
        ]);

        $this->postJson('/api/labels', [
            'shipment_id' => 'shp_expired_upstream',
            'rate_id' => 'rate_usps_ground',
        ])
            ->assertConflict()
            ->assertJsonPath('error', 'quote_expired');

        $this->assertSame(QuoteStatus::EXPIRED, $quote->fresh()?->status);
        $this->assertDatabaseCount('shipping_labels', 0);
    }

    public function test_it_returns_404_when_shipment_quote_does_not_exist(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/labels', [
            'shipment_id' => 'shp_nonexistent',
            'rate_id' => 'rate_usps_ground',
        ])->assertNotFound();
    }

    public function test_it_returns_502_and_persists_no_orphan_label_when_easypost_buy_fails(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $quote = ShipmentQuote::factory()->for($user)->create([
            'easypost_shipment_id' => 'shp_buy_failure',
        ]);

        Http::fake([
            'https://api.easypost.com/v2/shipments/shp_buy_failure/buy' => Http::response([
                'error' => [
                    'code' => 'UPSTREAM.FAILURE',
                    'message' => 'Provider unavailable',
                ],
            ], 503),
        ]);

        $this->postJson('/api/labels', [
            'shipment_id' => 'shp_buy_failure',
            'rate_id' => 'rate_usps_ground',
        ])->assertStatus(502);

        $this->assertDatabaseCount('shipping_labels', 0);
        $this->assertSame(QuoteStatus::QUOTED, $quote->fresh()?->status);
    }
}
