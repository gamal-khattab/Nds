<?php

namespace Tests\Feature;

use App\Models\MediaAsset;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminMediaApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_media_library(): void
    {
        $this->getJson('/api/v1/admin/media')->assertUnauthorized();
    }

    public function test_user_without_media_permission_is_forbidden(): void
    {
        $user = User::query()->create([
            'name' => 'No Media Access',
            'email' => 'no-media@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);

        $this->withToken($user->createToken('test')->plainTextToken)
            ->getJson('/api/v1/admin/media')
            ->assertForbidden();
    }

    public function test_media_manager_can_upload_image_with_bilingual_alt_text(): void
    {
        Storage::fake('public');
        $token = $this->tokenWithPermissions(['media.view', 'media.upload']);

        $response = $this->withToken($token)->postJson('/api/v1/admin/media', [
            'file' => UploadedFile::fake()->image('brand-mark.png', 640, 480),
            'translations' => [
                'ar' => ['alt_text' => 'شعار الشركة'],
                'en' => ['alt_text' => 'Company brand mark'],
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.mime_type', 'image/png')
            ->assertJsonCount(2, 'data.translations');

        $asset = MediaAsset::query()->firstOrFail();
        Storage::disk('public')->assertExists($asset->path);
        $this->assertDatabaseHas('media_assets', [
            'id' => $asset->id,
            'original_name' => 'brand-mark.png',
            'width' => 640,
            'height' => 480,
        ]);
    }

    public function test_media_manager_can_delete_an_asset_with_delete_permission(): void
    {
        Storage::fake('public');
        $path = 'media/old-file.pdf';
        Storage::disk('public')->put($path, 'sample');
        $asset = MediaAsset::query()->create([
            'disk' => 'public',
            'path' => $path,
            'original_name' => 'old-file.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => 6,
            'checksum' => hash('sha256', 'sample'),
        ]);
        $token = $this->tokenWithPermissions(['media.delete']);

        $this->withToken($token)->deleteJson("/api/v1/admin/media/{$asset->id}")->assertOk();
        Storage::disk('public')->assertMissing($path);
        $this->assertDatabaseMissing('media_assets', ['id' => $asset->id]);
    }

    private function tokenWithPermissions(array $slugs): string
    {
        $user = User::query()->create([
            'name' => 'Media Manager',
            'email' => 'media-manager@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'Media Test Role', 'slug' => 'media-test-role']);

        foreach ($slugs as $slug) {
            $permission = Permission::query()->create([
                'name' => $slug,
                'slug' => $slug,
                'module' => 'media',
            ]);
            $role->permissions()->attach($permission);
        }

        $user->roles()->attach($role);

        return $user->createToken('media-test')->plainTextToken;
    }
}
