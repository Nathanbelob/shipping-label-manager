<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shipping_labels', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('shipment_quote_id')
                ->nullable()
                ->unique('uq_shipping_labels_quote')
                ->constrained('shipment_quotes')
                ->nullOnDelete();

            $table->string('easypost_shipment_id', 100)->unique('uq_shipping_labels_easypost_shipment');
            $table->string('easypost_rate_id', 100);
            $table->string('easypost_postage_label_id', 100)->nullable();

            $table->string('carrier', 50)->default('USPS');
            $table->string('service', 100);
            $table->unsignedInteger('rate_cents');
            $table->char('currency', 3)->default('USD');
            $table->unsignedTinyInteger('delivery_days')->nullable();

            $table->string('tracking_code', 100);
            $table->string('tracker_public_url', 500)->nullable();

            $table->string('label_format', 10)->default('PNG');
            $table->string('label_url', 1000);
            $table->string('label_file_path', 500);
            $table->string('label_mime_type', 100);

            $table->string('from_name', 255);
            $table->string('from_company', 255)->nullable();
            $table->string('from_street1', 255);
            $table->string('from_street2', 255)->nullable();
            $table->string('from_city', 100);
            $table->char('from_state', 2);
            $table->string('from_zip', 10);
            $table->char('from_country', 2)->default('US');
            $table->string('from_phone', 30)->nullable();

            $table->string('to_name', 255);
            $table->string('to_company', 255)->nullable();
            $table->string('to_street1', 255);
            $table->string('to_street2', 255)->nullable();
            $table->string('to_city', 100);
            $table->char('to_state', 2);
            $table->string('to_zip', 10);
            $table->char('to_country', 2)->default('US');
            $table->string('to_phone', 30)->nullable();

            $table->decimal('parcel_length', 8, 2);
            $table->decimal('parcel_width', 8, 2);
            $table->decimal('parcel_height', 8, 2);
            $table->decimal('parcel_weight', 8, 2);

            $table->timestamp('purchased_at');
            $table->timestamps();

            $table->index(['user_id', 'created_at'], 'idx_shipping_labels_user_created');
            $table->index(['user_id', 'tracking_code'], 'idx_shipping_labels_user_tracking');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shipping_labels');
    }
};
