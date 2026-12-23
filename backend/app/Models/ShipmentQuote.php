<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\LabelFormat;
use App\Enums\QuoteStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'user_id',
    'easypost_shipment_id',
    'status',
    'label_format',
    'from_address',
    'to_address',
    'parcel',
    'usps_rates',
    'expires_at',
])]
class ShipmentQuote extends Model
{
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => QuoteStatus::class,
            'label_format' => LabelFormat::class,
            'from_address' => 'array',
            'to_address' => 'array',
            'parcel' => 'array',
            'usps_rates' => 'array',
            'expires_at' => 'immutable_datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasOne<ShippingLabel, $this>
     */
    public function shippingLabel(): HasOne
    {
        return $this->hasOne(ShippingLabel::class);
    }

    public function isExpired(): bool
    {
        if ($this->status === QuoteStatus::EXPIRED) {
            return true;
        }

        return $this->expires_at !== null && $this->expires_at->isPast();
    }

    public function isPurchased(): bool
    {
        return $this->status === QuoteStatus::PURCHASED;
    }

    /**
     * Find a previously quoted USPS rate by EasyPost rate ID.
     *
     * @return array<string, mixed>|null
     */
    public function findUspsRate(string $rateId): ?array
    {
        foreach ($this->usps_rates ?? [] as $rate) {
            if (is_array($rate) && ($rate['id'] ?? null) === $rateId) {
                return $rate;
            }
        }

        return null;
    }
}
