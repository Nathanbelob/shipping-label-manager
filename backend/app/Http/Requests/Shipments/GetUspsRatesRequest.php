<?php

declare(strict_types=1);

namespace App\Http\Requests\Shipments;

use App\DTOs\Shipments\AddressData;
use App\DTOs\Shipments\CreateRatesData;
use App\DTOs\Shipments\ParcelData;
use App\Enums\LabelFormat;
use App\Enums\UsState;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class GetUspsRatesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $payload = [];

        foreach (['from_address', 'to_address'] as $addressKey) {
            $address = $this->input($addressKey);

            if (! is_array($address)) {
                continue;
            }

            if (is_string($address['state'] ?? null)) {
                $address['state'] = strtoupper(trim($address['state']));
            }

            if (is_string($address['country'] ?? null)) {
                $address['country'] = strtoupper(trim($address['country']));
            }

            if (is_string($address['zip'] ?? null)) {
                $address['zip'] = trim($address['zip']);
            }

            $payload[$addressKey] = $address;
        }

        if (is_string($this->input('label_format'))) {
            $trimmedFormat = trim($this->input('label_format'));
            $payload['label_format'] = $trimmedFormat === '' ? null : strtoupper($trimmedFormat);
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
            ...$this->addressRules('from_address'),
            ...$this->addressRules('to_address'),
            'parcel' => ['required', 'array'],
            'parcel.length' => ['required', 'numeric', 'gt:0', 'max:108'],
            'parcel.width' => ['required', 'numeric', 'gt:0', 'max:108'],
            'parcel.height' => ['required', 'numeric', 'gt:0', 'max:108'],
            'parcel.weight' => ['required', 'numeric', 'gt:0', 'max:1120'],
            'label_format' => ['sometimes', 'nullable', 'string', Rule::enum(LabelFormat::class)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'from_address.country.in' => 'Only United States (US) origin addresses are supported.',
            'to_address.country.in' => 'Only United States (US) destination addresses are supported.',
            'from_address.state.Illuminate\Validation\Rules\Enum' => 'The origin state must be a valid 2-letter US state or DC code.',
            'to_address.state.Illuminate\Validation\Rules\Enum' => 'The destination state must be a valid 2-letter US state or DC code.',
            'from_address.zip.regex' => 'The origin ZIP code must be a valid 5-digit or ZIP+4 US postal code (e.g. 94104 or 94104-1234).',
            'to_address.zip.regex' => 'The destination ZIP code must be a valid 5-digit or ZIP+4 US postal code (e.g. 90277 or 90277-1234).',
            'parcel.length.gt' => 'Parcel length must be greater than 0 inches.',
            'parcel.width.gt' => 'Parcel width must be greater than 0 inches.',
            'parcel.height.gt' => 'Parcel height must be greater than 0 inches.',
            'parcel.weight.gt' => 'Parcel weight must be greater than 0 ounces.',
        ];
    }

    public function toDto(): CreateRatesData
    {
        /** @var array{
         *     from_address: array<string, mixed>,
         *     to_address: array<string, mixed>,
         *     parcel: array<string, mixed>,
         *     label_format?: string|null
         * } $validated */
        $validated = $this->validated();

        return new CreateRatesData(
            fromAddress: AddressData::fromArray($validated['from_address']),
            toAddress: AddressData::fromArray($validated['to_address']),
            parcel: ParcelData::fromArray($validated['parcel']),
            labelFormat: LabelFormat::fromNullable($validated['label_format'] ?? null),
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function addressRules(string $prefix): array
    {
        return [
            $prefix => ['required', 'array'],
            "{$prefix}.name" => ['required', 'string', 'max:255'],
            "{$prefix}.company" => ['nullable', 'string', 'max:255'],
            "{$prefix}.street1" => ['required', 'string', 'max:255'],
            "{$prefix}.street2" => ['nullable', 'string', 'max:255'],
            "{$prefix}.city" => ['required', 'string', 'max:100'],
            "{$prefix}.state" => ['required', 'string', Rule::enum(UsState::class)],
            "{$prefix}.zip" => ['required', 'string', 'regex:/^\d{5}(-\d{4})?$/'],
            "{$prefix}.country" => ['required', 'string', Rule::in(['US'])],
            "{$prefix}.phone" => ['nullable', 'string', 'max:30'],
        ];
    }
}
