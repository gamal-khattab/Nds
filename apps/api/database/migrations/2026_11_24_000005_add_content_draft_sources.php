<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('content_entries', function (Blueprint $table): void {
            $table->foreignId('source_entry_id')->nullable()->after('market_scope')->constrained('content_entries')->nullOnDelete();
            $table->string('publish_slug', 160)->nullable()->after('source_entry_id');
            $table->index(['source_entry_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::table('content_entries', function (Blueprint $table): void {
            $table->dropIndex(['source_entry_id', 'status']);
            $table->dropConstrainedForeignId('source_entry_id');
            $table->dropColumn('publish_slug');
        });
    }
};
