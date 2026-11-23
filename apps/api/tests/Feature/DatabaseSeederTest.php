<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seed_registers_permission_roles_without_creating_a_default_user(): void
    {
        $this->seed();

        $this->assertDatabaseHas('roles', ['slug' => 'super-admin']);
        $this->assertDatabaseHas('roles', ['slug' => 'leads-manager']);
        $this->assertDatabaseHas('permissions', ['slug' => 'leads.view']);
        $this->assertDatabaseHas('permissions', ['slug' => 'leads.manage']);
        $this->assertDatabaseHas('roles', ['slug' => 'media-manager']);
        $this->assertDatabaseHas('permissions', ['slug' => 'media.upload']);
        $this->assertDatabaseCount('users', 0);
    }
}
