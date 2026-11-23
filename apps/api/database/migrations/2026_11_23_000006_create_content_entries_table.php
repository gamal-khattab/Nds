<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('content_entries', function (Blueprint $table): void {
            $table->id();
            $table->string('kind', 32);
            $table->string('slug', 160);
            $table->string('status', 24)->default('draft')->index();
            $table->jsonb('market_scope');
            $table->boolean('featured')->default(false);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestampTz('published_at')->nullable()->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampsTz();
            $table->unique(['kind', 'slug']);
            $table->index(['kind', 'status', 'sort_order']);
        });

        Schema::create('content_entry_translations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('content_entry_id')->constrained()->cascadeOnDelete();
            $table->string('locale', 2);
            $table->string('title', 180);
            $table->text('summary')->nullable();
            $table->jsonb('body')->nullable();
            $table->string('seo_title', 180)->nullable();
            $table->text('seo_description')->nullable();
            $table->timestampsTz();
            $table->unique(['content_entry_id', 'locale']);
            $table->index(['locale', 'title']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('content_entry_translations');
        Schema::dropIfExists('content_entries');
    }
};
