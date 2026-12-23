<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\ShipmentQuote;
use App\Models\User;

final class ShipmentQuotePolicy
{
    public function purchase(User $user, ShipmentQuote $quote): bool
    {
        return $quote->user_id === $user->id;
    }
}
