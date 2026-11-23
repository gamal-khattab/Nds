<?php

namespace Tests\Feature;

use App\Models\ContactLead;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminLeadApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_read_leads(): void
    {
        $this->getJson('/api/v1/admin/leads')->assertUnauthorized();
    }

    public function test_user_without_lead_permission_is_forbidden(): void
    {
        $user = User::query()->create([
            'name' => 'No Access',
            'email' => 'no-leads@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $this->withToken($user->createToken('test')->plainTextToken)
            ->getJson('/api/v1/admin/leads')
            ->assertForbidden();
    }

    public function test_leads_manager_can_list_and_update_lead_status(): void
    {
        $user = User::query()->create([
            'name' => 'Leads Manager',
            'email' => 'leads-manager@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'Leads Manager', 'slug' => 'leads-manager-test']);
        $permission = Permission::query()->create(['name' => 'Manage leads', 'slug' => 'leads.view', 'module' => 'leads']);
        $managePermission = Permission::query()->create(['name' => 'Update leads', 'slug' => 'leads.manage', 'module' => 'leads']);
        $role->permissions()->attach([$permission->id, $managePermission->id]);
        $user->roles()->attach($role);

        $lead = ContactLead::query()->create([
            'name' => 'Sarah Noor',
            'email' => 'sarah@example.test',
            'market' => 'sa',
            'locale' => 'en',
            'message' => 'Please contact me about a project.',
            'status' => 'new',
            'consent_at' => now(),
        ]);

        $this->withToken($user->createToken('test')->plainTextToken)
            ->getJson('/api/v1/admin/leads')
            ->assertOk()
            ->assertJsonPath('data.0.id', $lead->id);

        $this->patchJson("/api/v1/admin/leads/{$lead->id}", ['status' => 'contacted'])
            ->assertOk()
            ->assertJsonPath('data.status', 'contacted');
    }
}
