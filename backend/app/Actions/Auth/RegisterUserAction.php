<?php

declare(strict_types=1);

namespace App\Actions\Auth;

use App\DTOs\Auth\AuthResultData;
use App\DTOs\Auth\RegisterUserData;
use App\Models\User;

final class RegisterUserAction
{
    public function execute(RegisterUserData $data): AuthResultData
    {
        $user = User::query()->create([
            'name' => $data->name,
            'email' => $data->email,
            'password' => $data->password,
        ]);

        $token = $user->createToken('api-token')->plainTextToken;

        return new AuthResultData(
            user: $user,
            token: $token,
        );
    }
}
