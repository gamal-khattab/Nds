<?php

use Illuminate\Support\Facades\Artisan;

Artisan::command('nds:about', function (): void {
    $this->info('NDS Technology API · version 1');
})->purpose('Display NDS Technology API information');
