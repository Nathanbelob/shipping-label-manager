<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Enums\LabelFormat;
use App\Enums\UsState;
use PHPUnit\Framework\TestCase;
use ValueError;

final class DomainEnumsTest extends TestCase
{
    public function test_label_format_returns_expected_extension_and_mime_type(): void
    {
        $this->assertSame('png', LabelFormat::PNG->extension());
        $this->assertSame('image/png', LabelFormat::PNG->mimeType());

        $this->assertSame('pdf', LabelFormat::PDF->extension());
        $this->assertSame('application/pdf', LabelFormat::PDF->mimeType());
    }

    public function test_label_format_from_nullable_defaults_to_png_and_normalizes_case(): void
    {
        $this->assertSame(LabelFormat::PNG, LabelFormat::fromNullable(null));
        $this->assertSame(LabelFormat::PNG, LabelFormat::fromNullable('   '));
        $this->assertSame(LabelFormat::PDF, LabelFormat::fromNullable('pdf'));
        $this->assertSame(LabelFormat::PNG, LabelFormat::fromNullable(' png '));
    }

    public function test_label_format_from_nullable_rejects_unsupported_format(): void
    {
        $this->expectException(ValueError::class);

        LabelFormat::fromNullable('ZPL');
    }

    public function test_us_state_enum_covers_all_50_states_plus_dc(): void
    {
        $values = UsState::values();

        $this->assertCount(51, $values);
        $this->assertContains('CA', $values);
        $this->assertContains('NY', $values);
        $this->assertContains('DC', $values);
        $this->assertSame('California', UsState::CA->label());
        $this->assertSame('District of Columbia', UsState::DC->label());
    }
}
