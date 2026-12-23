<?php

declare(strict_types=1);

namespace App\Enums;

enum QuoteStatus: string
{
    case QUOTED = 'quoted';
    case PURCHASED = 'purchased';
    case EXPIRED = 'expired';
}
