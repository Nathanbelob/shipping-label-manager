<?php

declare(strict_types=1);

namespace App\Actions\Labels;

use App\DTOs\Labels\ListLabelsFilterData;
use App\Models\ShippingLabel;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

final class ListUserLabelsAction
{
    /**
     * @return LengthAwarePaginator<int, ShippingLabel>
     */
    public function execute(User $user, ListLabelsFilterData $filter): LengthAwarePaginator
    {
        $query = ShippingLabel::query()
            ->forUser($user)
            ->latest('purchased_at')
            ->latest('id');

        $search = $filter->search !== null ? trim($filter->search) : '';

        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], $search);
            $like = "%{$escaped}%";

            $query->where(static function (Builder $subQuery) use ($like): void {
                $subQuery
                    ->where('tracking_code', 'like', $like)
                    ->orWhere('to_name', 'like', $like)
                    ->orWhere('to_city', 'like', $like)
                    ->orWhere('to_state', 'like', $like)
                    ->orWhere('from_name', 'like', $like)
                    ->orWhere('service', 'like', $like);
            });
        }

        return $query->paginate($filter->perPage)->withQueryString();
    }
}
