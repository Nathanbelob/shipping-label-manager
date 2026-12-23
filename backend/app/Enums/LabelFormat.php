<?php

declare(strict_types=1);

namespace App\Enums;

enum LabelFormat: string
{
    case PNG = 'PNG';
    case PDF = 'PDF';

    public function extension(): string
    {
        return match ($this) {
            self::PNG => 'png',
            self::PDF => 'pdf',
        };
    }

    public function mimeType(): string
    {
        return match ($this) {
            self::PNG => 'image/png',
            self::PDF => 'application/pdf',
        };
    }

    public static function fromNullable(?string $value): self
    {
        if ($value === null || trim($value) === '') {
            return self::PNG;
        }

        return self::from(strtoupper(trim($value)));
    }
}
