<?php

declare(strict_types=1);

namespace App\Http\Requests\Labels;

use App\DTOs\Labels\BuyLabelData;
use Illuminate\Foundation\Http\FormRequest;

final class BuyLabelRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $payload = [];

        if (is_string($this->input('shipment_id'))) {
            $payload['shipment_id'] = trim($this->input('shipment_id'));
        }

        if (is_string($this->input('rate_id'))) {
            $payload['rate_id'] = trim($this->input('rate_id'));
        }

        if ($payload !== []) {
            $this->merge($payload);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'shipment_id' => ['required', 'string', 'max:100'],
            'rate_id' => ['required', 'string', 'max:100'],
        ];
    }

    public function toDto(): BuyLabelData
    {
        /** @var array{shipment_id: string, rate_id: string} $validated */
        $validated = $this->validated();

        return new BuyLabelData(
            shipmentId: $validated['shipment_id'],
            rateId: $validated['rate_id'],
        );
    }
}
