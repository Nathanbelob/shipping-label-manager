<?php

declare(strict_types=1);

namespace App\Actions\Shipments;

use App\DTOs\Shipments\CreateRatesData;
use App\DTOs\Shipments\QuoteRatesResultData;
use App\DTOs\Shipments\UspsRateData;
use App\Enums\QuoteStatus;
use App\Exceptions\NoUspsRatesAvailableException;
use App\Models\ShipmentQuote;
use App\Models\User;
use App\Services\EasyPost\EasyPostClient;
use InvalidArgumentException;

final class GetUspsRatesAction
{
    public function __construct(
        private readonly EasyPostClient $easyPost,
    ) {}

    public function execute(User $user, CreateRatesData $data): QuoteRatesResultData
    {
        $shipment = $this->easyPost->createShipment($data);
        $uspsRates = self::filterAndSortUspsRates($shipment['rates']);

        if ($uspsRates === []) {
            throw new NoUspsRatesAvailableException();
        }

        $ttlMinutes = max(1, (int) config('easypost.quote_ttl_minutes', 60));

        ShipmentQuote::query()->create([
            'user_id' => $user->id,
            'easypost_shipment_id' => $shipment['id'],
            'status' => QuoteStatus::QUOTED,
            'label_format' => $data->labelFormat,
            'from_address' => $data->fromAddress->toArray(),
            'to_address' => $data->toAddress->toArray(),
            'parcel' => $data->parcel->toArray(),
            'usps_rates' => array_map(
                static fn (UspsRateData $rate): array => $rate->toArray(),
                $uspsRates,
            ),
            'expires_at' => now()->addMinutes($ttlMinutes),
        ]);

        return new QuoteRatesResultData(
            shipmentId: $shipment['id'],
            labelFormat: $data->labelFormat,
            rates: $uspsRates,
        );
    }

    /**
     * Filter raw EasyPost rates strictly to USPS and sort ascending by price.
     *
     * @param  list<array<string, mixed>>  $rawRates
     * @return list<UspsRateData>
     */
    public static function filterAndSortUspsRates(array $rawRates): array
    {
        $uspsRates = [];

        foreach ($rawRates as $rate) {
            $carrier = strtoupper(trim((string) ($rate['carrier'] ?? '')));
            $rateId = is_string($rate['id'] ?? null) ? trim($rate['id']) : '';
            $service = is_string($rate['service'] ?? null) ? trim($rate['service']) : '';

            if ($carrier !== 'USPS' || $rateId === '' || $service === '') {
                continue;
            }

            try {
                $uspsRates[] = UspsRateData::fromEasyPostRate($rate);
            } catch (InvalidArgumentException) {
                continue;
            }
        }

        usort($uspsRates, static function (UspsRateData $a, UspsRateData $b): int {
            if ($a->rateCents !== $b->rateCents) {
                return $a->rateCents <=> $b->rateCents;
            }

            $deliveryA = $a->deliveryDays ?? PHP_INT_MAX;
            $deliveryB = $b->deliveryDays ?? PHP_INT_MAX;

            if ($deliveryA !== $deliveryB) {
                return $deliveryA <=> $deliveryB;
            }

            return strcmp($a->service, $b->service);
        });

        return array_values($uspsRates);
    }
}
