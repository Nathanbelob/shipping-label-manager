<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\ShippingLabel;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

final class ShippingLabelHistoryAndIsolationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('local');
    }

    public function test_index_returns_only_authenticated_users_labels_with_pagination_and_search(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $olderLabelA = ShippingLabel::factory()->for($userA)->create([
            'tracking_code' => '9400100109361100000001',
            'to_name' => 'George Costanza',
            'to_city' => 'Redondo Beach',
            'service' => 'GroundAdvantage',
            'purchased_at' => now()->subDay(),
        ]);

        $newerLabelA = ShippingLabel::factory()->for($userA)->create([
            'tracking_code' => '9400100109361100000002',
            'to_name' => 'Elaine Benes',
            'to_city' => 'New York',
            'service' => 'Priority',
            'purchased_at' => now(),
        ]);

        // Another user's label with matching search keyword must never appear in User A's results.
        ShippingLabel::factory()->for($userB)->create([
            'tracking_code' => '9400100109361100000099',
            'to_name' => 'Elaine Benes',
            'to_city' => 'New York',
            'service' => 'Priority',
        ]);

        Sanctum::actingAs($userA);

        $this->getJson('/api/labels?per_page=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $newerLabelA->id)
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.per_page', 1);

        $this->getJson('/api/labels?search=Elaine')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $newerLabelA->id);

        $this->getJson('/api/labels?search=9400100109361100000001')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $olderLabelA->id);
    }

    public function test_user_b_cannot_view_or_download_user_a_label(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $filePath = "labels/user_{$userA->id}/shp_private_1.png";
        Storage::disk('local')->put($filePath, 'PRIVATE_PNG_BYTES');

        $labelA = ShippingLabel::factory()->for($userA)->create([
            'label_file_path' => $filePath,
        ]);

        Sanctum::actingAs($userB);

        $this->getJson("/api/labels/{$labelA->id}")
            ->assertForbidden();

        $this->get("/api/labels/{$labelA->id}/file", ['Accept' => 'application/json'])
            ->assertForbidden();
    }

    public function test_nonexistent_label_returns_404_on_detail_and_file_endpoints(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/labels/999999')->assertNotFound();
        $this->getJson('/api/labels/999999/file')->assertNotFound();
    }

    public function test_owner_can_view_label_detail_and_stream_inline_or_attachment_file(): void
    {
        $user = User::factory()->create();
        $filePath = "labels/user_{$user->id}/shp_stream_1.png";
        $pngBytes = "\x89PNG\r\n\x1a\nOWNED_LABEL_BYTES";

        Storage::disk('local')->put($filePath, $pngBytes);

        $label = ShippingLabel::factory()->for($user)->create([
            'tracking_code' => '9400100109361130031130',
            'label_file_path' => $filePath,
            'label_mime_type' => 'image/png',
        ]);

        Sanctum::actingAs($user);

        $this->getJson("/api/labels/{$label->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $label->id)
            ->assertJsonPath('data.file_url', "/api/labels/{$label->id}/file");

        $inlineResponse = $this->get("/api/labels/{$label->id}/file");
        $inlineResponse
            ->assertOk()
            ->assertHeader('Content-Type', 'image/png');
        $this->assertStringContainsString('inline', (string) $inlineResponse->headers->get('Content-Disposition'));
        $this->assertSame($pngBytes, $inlineResponse->streamedContent());

        $downloadResponse = $this->get("/api/labels/{$label->id}/file?download=1");
        $downloadResponse
            ->assertOk()
            ->assertHeader('Content-Type', 'image/png');
        $this->assertStringContainsString('attachment', (string) $downloadResponse->headers->get('Content-Disposition'));
        $this->assertSame($pngBytes, $downloadResponse->streamedContent());
    }

    public function test_missing_file_on_disk_returns_404_json(): void
    {
        $user = User::factory()->create();
        $label = ShippingLabel::factory()->for($user)->create([
            'label_file_path' => "labels/user_{$user->id}/missing.png",
        ]);

        Sanctum::actingAs($user);

        $this->getJson("/api/labels/{$label->id}/file")
            ->assertNotFound()
            ->assertJsonPath('error', 'label_file_not_found');
    }
}
