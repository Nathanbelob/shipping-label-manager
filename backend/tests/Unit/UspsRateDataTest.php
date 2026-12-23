<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\DTOs\Shipments\UspsRateData;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class UspsRateDataTest extends TestCase
{
    /**
     * @return array<string, array{0: string|int|float, 1: int}>
     */
    public static function validMonetaryAmountsProvider(): array
    {
        return [
            'standard decimal string' => ['5.93', 593],
            'classic float precision edge case' => ['19.99', 1999],
            'single decimal place' => ['5.9', 590],
            'whole dollar string' => ['5', 500],
            'one cent' => ['0.01', 1],
            'zero' => ['0.00', 0],
            'integer input' => [12, 1200],
            'float input' => [8.45, 845],
            'half-up rounding third decimal 5' => ['5.935', 594],
            'half-up rounding third decimal 4' => ['5.934', 593],
            'padded whitespace string' => ['  14.20  ', 1420],
        ];
    }

    #[DataProvider('validMonetaryAmountsProvider')]
    public function test_it_converts_monetary_amounts_to_exact_cents(string|int|float $input, int $expectedCents): void
    {
        $this->assertSame($expectedCents, UspsRateData::parseRateToCents($input));
    }

    public function test_it_rejects_invalid_monetary_strings(): void
    {
        $this->expectException(InvalidArgumentException::class);

        UspsRateData::parseRateToCents('-5.00');
    }

    public function test_it_formats_cents_as_two_decimal_currency_string(): void
    {
        $this->assertSame('5.93', UspsRateData::formatCents(593));
        $this->assertSame('0.05', UspsRateData::formatCents(5));
        $this->assertSame('120.00', UspsRateData::formatCents(12000));
    }
}
