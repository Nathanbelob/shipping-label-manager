<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Actions\Labels\BuyShippingLabelAction;
use App\Actions\Labels\ListUserLabelsAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Labels\BuyLabelRequest;
use App\Http\Requests\Labels\ListLabelsRequest;
use App\Http\Resources\ShippingLabelResource;
use App\Models\ShippingLabel;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

final class ShippingLabelController extends Controller
{
    public function index(
        ListLabelsRequest $request,
        ListUserLabelsAction $action,
    ): AnonymousResourceCollection {
        /** @var User $user */
        $user = $request->user();

        $labels = $action->execute($user, $request->toDto());

        return ShippingLabelResource::collection($labels);
    }

    public function store(
        BuyLabelRequest $request,
        BuyShippingLabelAction $action,
    ): JsonResponse {
        /** @var User $user */
        $user = $request->user();

        $label = $action->execute($user, $request->toDto());

        return (new ShippingLabelResource($label))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(ShippingLabel $label): ShippingLabelResource
    {
        Gate::authorize('view', $label);

        return new ShippingLabelResource($label);
    }
}
