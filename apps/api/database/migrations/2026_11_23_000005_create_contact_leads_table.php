<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contact_leads', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 120);
            $table->string('email', 255)->index();
            $table->string('phone', 40)->nullable();
            $table->string('company', 160)->nullable();
            $table->string('market', 2)->index();
            $table->string('locale', 2);
            $table->string('service_interest', 120)->nullable();
            $table->text('message');
            $table->string('status', 24)->default('new')->index();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampTz('consent_at')->nullable();
            $table->string('source', 40)->default('website');
            $table->timestampsTz();
            $table->index(['market', 'status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contact_leads');
    }
};
