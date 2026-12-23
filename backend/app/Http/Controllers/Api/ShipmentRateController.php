<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Actions\Shipments\GetUspsRatesAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Shipments\GetUspsRatesRequest;
use App\Http\Resources\ShipmentRatesResource;
use App\Models\User;

final class ShipmentRateController extends Controller
{
    public function __invoke(
        GetUspsRatesRequest $request,
        GetUspsRatesAction $action,
    ): ShipmentRatesResource {
        /** @var User $user */
        $user = $request->user();

        $result = $action->execute($user, $request->toDto());

        return new ShipmentRatesResource($result);
    }
}
