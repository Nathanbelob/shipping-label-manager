<?php

declare(strict_types=1);

namespace App\DTOs\Labels;

final readonly class ListLabelsFilterData
{
    public function __construct(
        public ?string $search = null,
        public int $perPage = 10,
    ) {}
}
