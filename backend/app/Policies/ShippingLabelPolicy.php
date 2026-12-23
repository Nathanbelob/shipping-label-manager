<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\ShippingLabel;
use App\Models\User;

final class ShippingLabelPolicy
{
    public function view(User $user, ShippingLabel $label): bool
    {
        return $label->user_id === $user->id;
    }

    public function download(User $user, ShippingLabel $label): bool
    {
        return $label->user_id === $user->id;
    }
}
