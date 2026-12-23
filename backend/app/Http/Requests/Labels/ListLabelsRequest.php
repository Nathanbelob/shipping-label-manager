<?php

declare(strict_types=1);

namespace App\Http\Requests\Labels;

use App\DTOs\Labels\ListLabelsFilterData;
use Illuminate\Foundation\Http\FormRequest;

final class ListLabelsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ];
    }

    public function toDto(): ListLabelsFilterData
    {
        /** @var array{search?: string|null, per_page?: int|string} $validated */
        $validated = $this->validated();

        $search = isset($validated['search']) && trim($validated['search']) !== ''
            ? trim($validated['search'])
            : null;

        return new ListLabelsFilterData(
            search: $search,
            perPage: isset($validated['per_page']) ? (int) $validated['per_page'] : 10,
        );
    }
}
