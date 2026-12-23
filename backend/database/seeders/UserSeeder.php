<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        User::query()->updateOrCreate(
            ['email' => 'demo@example.com'],
            [
                'name' => 'Demo Shipper',
                'password' => 'password123',
            ],
        );

        User::query()->updateOrCreate(
            ['email' => 'alice@example.com'],
            [
                'name' => 'Alice Warehouse',
                'password' => 'password123',
            ],
        );
    }
}
