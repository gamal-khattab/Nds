<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pages', function (Blueprint $table): void {
            $table->foreignId('source_page_id')->nullable()->after('market_scope')->constrained('pages')->nullOnDelete();
            $table->string('publish_slug', 160)->nullable()->after('source_page_id');
            $table->index(['source_page_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::table('pages', function (Blueprint $table): void {
            $table->dropIndex(['source_page_id', 'status']);
            $table->dropConstrainedForeignId('source_page_id');
            $table->dropColumn('publish_slug');
        });
    }
};
