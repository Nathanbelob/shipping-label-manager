<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shipment_quotes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('easypost_shipment_id', 100)->unique('uq_shipment_quotes_easypost_id');
            $table->string('status', 20)->default('quoted');
            $table->string('label_format', 10)->default('PNG');
            $table->json('from_address');
            $table->json('to_address');
            $table->json('parcel');
            $table->json('usps_rates');
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status'], 'idx_shipment_quotes_user_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shipment_quotes');
    }
};
