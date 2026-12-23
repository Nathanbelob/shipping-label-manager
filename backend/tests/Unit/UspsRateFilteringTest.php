<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Actions\Shipments\GetUspsRatesAction;
use PHPUnit\Framework\TestCase;

final class UspsRateFilteringTest extends TestCase
{
    public function test_it_filters_strictly_to_usps_and_sorts_ascending_by_price(): void
    {
        $rawRates = [
            ['id' => 'rate_ups', 'carrier' => 'UPS', 'service' => 'Ground', 'rate' => '3.99', 'currency' => 'USD', 'delivery_days' => 4],
            ['id' => 'rate_fedex', 'carrier' => 'FedEx', 'service' => '2Day', 'rate' => '11.50', 'currency' => 'USD', 'delivery_days' => 2],
            ['id' => 'rate_usps_priority', 'carrier' => 'USPS', 'service' => 'Priority', 'rate' => '8.45', 'currency' => 'USD', 'delivery_days' => 2],
            ['id' => 'rate_dhl', 'carrier' => 'DHL', 'service' => 'Express', 'rate' => '14.00', 'currency' => 'USD', 'delivery_days' => 1],
            ['id' => 'rate_usps_ground', 'carrier' => 'usps', 'service' => 'GroundAdvantage', 'rate' => '5.93', 'currency' => 'USD', 'delivery_days' => 3],
            ['id' => 'rate_usps_express', 'carrier' => 'USPS', 'service' => 'Express', 'rate' => '26.35', 'currency' => 'USD', 'delivery_days' => 1],
            ['id' => 'rate_usps_same_price_faster', 'carrier' => 'USPS', 'service' => 'PriorityMailFlatRate', 'rate' => '8.45', 'currency' => 'USD', 'delivery_days' => 1],
            ['id' => '', 'carrier' => 'USPS', 'service' => 'Malformed', 'rate' => '1.00', 'currency' => 'USD'],
            ['id' => 'rate_bad_amount', 'carrier' => 'USPS', 'service' => 'BadPrice', 'rate' => 'free', 'currency' => 'USD'],
        ];

        $filtered = GetUspsRatesAction::filterAndSortUspsRates($rawRates);

        $this->assertCount(4, $filtered);
        $this->assertSame(
            ['rate_usps_ground', 'rate_usps_same_price_faster', 'rate_usps_priority', 'rate_usps_express'],
            array_map(static fn ($rate): string => $rate->id, $filtered),
        );
        $this->assertSame(
            [593, 845, 845, 2635],
            array_map(static fn ($rate): int => $rate->rateCents, $filtered),
        );
        foreach ($filtered as $rate) {
            $this->assertSame('USPS', $rate->carrier);
        }
    }
}
