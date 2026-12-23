<?php

declare(strict_types=1);

namespace App\Actions\Labels;

use App\DTOs\Labels\BuyLabelData;
use App\Enums\QuoteStatus;
use App\Exceptions\EasyPostException;
use App\Exceptions\InvalidRateSelectionException;
use App\Exceptions\QuoteAlreadyPurchasedException;
use App\Exceptions\QuoteExpiredException;
use App\Models\ShipmentQuote;
use App\Models\ShippingLabel;
use App\Models\User;
use App\Services\EasyPost\EasyPostClient;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Throwable;

final class BuyShippingLabelAction
{
    public function __construct(
        private readonly EasyPostClient $easyPost,
    ) {}

    public function execute(User $user, BuyLabelData $data): ShippingLabel
    {
        $quote = ShipmentQuote::query()
            ->where('easypost_shipment_id', $data->shipmentId)
            ->firstOrFail();

        Gate::forUser($user)->authorize('purchase', $quote);

        if ($quote->isPurchased()) {
            throw new QuoteAlreadyPurchasedException();
        }

        if ($quote->isExpired()) {
            if ($quote->status !== QuoteStatus::EXPIRED) {
                $quote->update(['status' => QuoteStatus::EXPIRED]);
            }

            throw new QuoteExpiredException();
        }

        $selectedQuotedRate = $quote->findUspsRate($data->rateId);

        if (
            $selectedQuotedRate === null
            || strtoupper((string) ($selectedQuotedRate['carrier'] ?? '')) !== 'USPS'
        ) {
            throw new InvalidRateSelectionException();
        }

        try {
            $purchased = $this->easyPost->buyShipment(
                shipmentId: $quote->easypost_shipment_id,
                rateId: $data->rateId,
                requestedFormat: $quote->label_format,
            );
        } catch (EasyPostException $exception) {
            if ($exception->isQuoteExpired()) {
                $quote->update(['status' => QuoteStatus::EXPIRED]);

                throw new QuoteExpiredException();
            }

            throw $exception;
        }

        $fileContents = $this->easyPost->downloadLabelFile($purchased->labelUrl);
        $filePath = sprintf(
            'labels/user_%d/%s.%s',
            $user->id,
            $quote->easypost_shipment_id,
            $purchased->labelFormat->extension(),
        );

        $stored = Storage::disk('local')->put($filePath, $fileContents);

        if (! $stored) {
            throw EasyPostException::labelDownloadFailed();
        }

        try {
            return DB::transaction(function () use ($user, $quote, $purchased, $filePath): ShippingLabel {
                $lockedQuote = ShipmentQuote::query()
                    ->whereKey($quote->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($lockedQuote->isPurchased()) {
                    throw new QuoteAlreadyPurchasedException();
                }

                /** @var array<string, mixed> $from */
                $from = $lockedQuote->from_address;
                /** @var array<string, mixed> $to */
                $to = $lockedQuote->to_address;
                /** @var array<string, mixed> $parcel */
                $parcel = $lockedQuote->parcel;

                $label = ShippingLabel::query()->create([
                    'user_id' => $user->id,
                    'shipment_quote_id' => $lockedQuote->id,
                    'easypost_shipment_id' => $purchased->shipmentId,
                    'easypost_rate_id' => $purchased->rateId,
                    'easypost_postage_label_id' => $purchased->postageLabelId,
                    'carrier' => $purchased->carrier,
                    'service' => $purchased->service,
                    'rate_cents' => $purchased->rateCents,
                    'currency' => $purchased->currency,
                    'delivery_days' => $purchased->deliveryDays,
                    'tracking_code' => $purchased->trackingCode,
                    'tracker_public_url' => $purchased->trackerPublicUrl,
                    'label_format' => $purchased->labelFormat,
                    'label_url' => $purchased->labelUrl,
                    'label_file_path' => $filePath,
                    'label_mime_type' => $purchased->labelFormat->mimeType(),
                    'from_name' => (string) ($from['name'] ?? ''),
                    'from_company' => isset($from['company']) ? (string) $from['company'] : null,
                    'from_street1' => (string) ($from['street1'] ?? ''),
                    'from_street2' => isset($from['street2']) ? (string) $from['street2'] : null,
                    'from_city' => (string) ($from['city'] ?? ''),
                    'from_state' => (string) ($from['state'] ?? ''),
                    'from_zip' => (string) ($from['zip'] ?? ''),
                    'from_country' => (string) ($from['country'] ?? 'US'),
                    'from_phone' => isset($from['phone']) ? (string) $from['phone'] : null,
                    'to_name' => (string) ($to['name'] ?? ''),
                    'to_company' => isset($to['company']) ? (string) $to['company'] : null,
                    'to_street1' => (string) ($to['street1'] ?? ''),
                    'to_street2' => isset($to['street2']) ? (string) $to['street2'] : null,
                    'to_city' => (string) ($to['city'] ?? ''),
                    'to_state' => (string) ($to['state'] ?? ''),
                    'to_zip' => (string) ($to['zip'] ?? ''),
                    'to_country' => (string) ($to['country'] ?? 'US'),
                    'to_phone' => isset($to['phone']) ? (string) $to['phone'] : null,
                    'parcel_length' => $parcel['length'],
                    'parcel_width' => $parcel['width'],
                    'parcel_height' => $parcel['height'],
                    'parcel_weight' => $parcel['weight'],
                    'purchased_at' => now(),
                ]);

                $lockedQuote->update([
                    'status' => QuoteStatus::PURCHASED,
                ]);

                return $label;
            });
        } catch (Throwable $exception) {
            if (! $exception instanceof QuoteAlreadyPurchasedException) {
                Storage::disk('local')->delete($filePath);
            }

            throw $exception;
        }
    }
}
