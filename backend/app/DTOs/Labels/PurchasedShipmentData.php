<?php

declare(strict_types=1);

namespace App\DTOs\Labels;

use App\DTOs\Shipments\UspsRateData;
use App\Enums\LabelFormat;
use App\Exceptions\EasyPostException;
use InvalidArgumentException;

final readonly class PurchasedShipmentData
{
    public function __construct(
        public string $shipmentId,
        public string $rateId,
        public ?string $postageLabelId,
        public string $carrier,
        public string $service,
        public int $rateCents,
        public string $currency,
        public ?int $deliveryDays,
        public string $trackingCode,
        public ?string $trackerPublicUrl,
        public string $labelUrl,
        public LabelFormat $labelFormat,
    ) {}

    /**
     * @param  array<string, mixed>  $payload
     */
    public static function fromEasyPostResponse(array $payload, LabelFormat $requestedFormat): self
    {
        $shipmentId = is_string($payload['id'] ?? null) ? trim($payload['id']) : '';
        $selectedRate = is_array($payload['selected_rate'] ?? null) ? $payload['selected_rate'] : [];
        $postageLabel = is_array($payload['postage_label'] ?? null) ? $payload['postage_label'] : [];
        $tracker = is_array($payload['tracker'] ?? null) ? $payload['tracker'] : [];

        $rateId = is_string($selectedRate['id'] ?? null) ? trim($selectedRate['id']) : '';
        $service = is_string($selectedRate['service'] ?? null) ? trim($selectedRate['service']) : '';
        $carrier = strtoupper(trim((string) ($selectedRate['carrier'] ?? 'USPS')));
        $currency = strtoupper(trim((string) ($selectedRate['currency'] ?? 'USD')));
        $trackingCode = is_string($payload['tracking_code'] ?? null)
            ? trim($payload['tracking_code'])
            : (is_string($tracker['tracking_code'] ?? null) ? trim($tracker['tracking_code']) : '');

        $labelUrl = self::resolveLabelUrl($postageLabel, $requestedFormat);
        $resolvedFormat = self::resolveLabelFormat($postageLabel, $requestedFormat, $labelUrl);

        if ($shipmentId === '' || $rateId === '' || $service === '' || $trackingCode === '' || $labelUrl === '') {
            throw EasyPostException::invalidPayload('purchased shipment');
        }

        $rawRate = $selectedRate['rate'] ?? null;

        if (! is_string($rawRate) && ! is_int($rawRate) && ! is_float($rawRate)) {
            throw EasyPostException::invalidPayload('purchased shipment rate');
        }

        try {
            $rateCents = UspsRateData::parseRateToCents($rawRate);
        } catch (InvalidArgumentException) {
            throw EasyPostException::invalidPayload('purchased shipment rate');
        }

        $deliveryDays = $selectedRate['delivery_days'] ?? null;
        $postageLabelId = is_string($postageLabel['id'] ?? null) && trim($postageLabel['id']) !== ''
            ? trim($postageLabel['id'])
            : null;
        $trackerPublicUrl = is_string($tracker['public_url'] ?? null) && trim($tracker['public_url']) !== ''
            ? trim($tracker['public_url'])
            : null;

        return new self(
            shipmentId: $shipmentId,
            rateId: $rateId,
            postageLabelId: $postageLabelId,
            carrier: $carrier,
            service: $service,
            rateCents: $rateCents,
            currency: $currency,
            deliveryDays: is_numeric($deliveryDays) ? (int) $deliveryDays : null,
            trackingCode: $trackingCode,
            trackerPublicUrl: $trackerPublicUrl,
            labelUrl: $labelUrl,
            labelFormat: $resolvedFormat,
        );
    }

    /**
     * @param  array<string, mixed>  $postageLabel
     */
    private static function resolveLabelUrl(array $postageLabel, LabelFormat $requestedFormat): string
    {
        if ($requestedFormat === LabelFormat::PDF) {
            $pdfUrl = $postageLabel['label_pdf_url'] ?? null;

            if (is_string($pdfUrl) && trim($pdfUrl) !== '') {
                return trim($pdfUrl);
            }
        }

        $defaultUrl = $postageLabel['label_url'] ?? null;

        return is_string($defaultUrl) ? trim($defaultUrl) : '';
    }

    /**
     * @param  array<string, mixed>  $postageLabel
     */
    private static function resolveLabelFormat(
        array $postageLabel,
        LabelFormat $requestedFormat,
        string $labelUrl,
    ): LabelFormat {
        $fileType = is_string($postageLabel['label_file_type'] ?? null)
            ? strtolower(trim($postageLabel['label_file_type']))
            : '';

        if ($fileType === 'application/pdf' || str_ends_with(strtolower((string) parse_url($labelUrl, PHP_URL_PATH)), '.pdf')) {
            return LabelFormat::PDF;
        }

        if ($fileType === 'image/png' || str_ends_with(strtolower((string) parse_url($labelUrl, PHP_URL_PATH)), '.png')) {
            return LabelFormat::PNG;
        }

        return $requestedFormat;
    }
}
