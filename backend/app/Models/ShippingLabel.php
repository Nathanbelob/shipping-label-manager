<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\LabelFormat;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id',
    'shipment_quote_id',
    'easypost_shipment_id',
    'easypost_rate_id',
    'easypost_postage_label_id',
    'carrier',
    'service',
    'rate_cents',
    'currency',
    'delivery_days',
    'tracking_code',
    'tracker_public_url',
    'label_format',
    'label_url',
    'label_file_path',
    'label_mime_type',
    'from_name',
    'from_company',
    'from_street1',
    'from_street2',
    'from_city',
    'from_state',
    'from_zip',
    'from_country',
    'from_phone',
    'to_name',
    'to_company',
    'to_street1',
    'to_street2',
    'to_city',
    'to_state',
    'to_zip',
    'to_country',
    'to_phone',
    'parcel_length',
    'parcel_width',
    'parcel_height',
    'parcel_weight',
    'purchased_at',
])]
class ShippingLabel extends Model
{
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'label_format' => LabelFormat::class,
            'rate_cents' => 'integer',
            'delivery_days' => 'integer',
            'parcel_length' => 'decimal:2',
            'parcel_width' => 'decimal:2',
            'parcel_height' => 'decimal:2',
            'parcel_weight' => 'decimal:2',
            'purchased_at' => 'immutable_datetime',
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
     * @return BelongsTo<ShipmentQuote, $this>
     */
    public function shipmentQuote(): BelongsTo
    {
        return $this->belongsTo(ShipmentQuote::class);
    }

    /**
     * Scope labels strictly to the given user.
     *
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeForUser(Builder $query, User $user): Builder
    {
        return $query->where('user_id', $user->id);
    }

    /**
     * @return Attribute<string, never>
     */
    protected function rateFormatted(): Attribute
    {
        return Attribute::get(
            fn (): string => number_format($this->rate_cents / 100, 2, '.', ''),
        );
    }
}
