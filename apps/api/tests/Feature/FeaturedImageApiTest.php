<?php

namespace Tests\Feature;

use App\Models\ContentEntry;
use App\Models\MediaAsset;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class FeaturedImageApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_image_is_published_with_localized_alt_text_and_survives_a_new_draft(): void
    {
        $token = $this->superAdminToken();
        $image = $this->asset('image/png', 'media/cover.png');
        $image->translations()->create(['locale' => 'en', 'alt_text' => 'Factory floor']);

        $created = $this->withToken($token)->postJson('/api/v1/admin/content', $this->payload(['featured_media_id' => $image->id]))
            ->assertCreated()
            ->assertJsonPath('data.featured_media_id', $image->id)
            ->assertJsonPath('data.featured_image.id', $image->id);
        $id = $created->json('data.id');

        foreach (['submit-review', 'approve', 'publish'] as $action) {
            $this->postJson("/api/v1/admin/content/{$id}/{$action}")->assertOk();
        }

        $this->getJson('/api/v1/public/services/imaging?market=sa&locale=en')
            ->assertOk()
            ->assertJsonPath('data.image.alt', 'Factory floor')
            ->assertJsonPath('data.image.url', Storage::disk('public')->url('media/cover.png'));
        $this->getJson('/api/v1/public/services?market=sa&locale=ar')
            ->assertOk()
            ->assertJsonPath('data.0.image.alt', '');

        $this->postJson("/api/v1/admin/content/{$id}/create-draft")
            ->assertCreated()
            ->assertJsonPath('data.featured_media_id', $image->id);
    }

    public function test_only_existing_images_can_be_attached_and_an_explicit_null_removes_them(): void
    {
        $token = $this->superAdminToken();
        $pdf = $this->asset('application/pdf', 'media/file.pdf');
        $image = $this->asset('image/webp', 'media/cover.webp');

        $this->withToken($token)->postJson('/api/v1/admin/content', $this->payload(['featured_media_id' => $pdf->id]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('featured_media_id');
        $this->postJson('/api/v1/admin/content', $this->payload(['featured_media_id' => 999999]))->assertUnprocessable();

        $id = $this->postJson('/api/v1/admin/content', $this->payload(['featured_media_id' => $image->id]))->assertCreated()->json('data.id');
        $this->patchJson("/api/v1/admin/content/{$id}", ['sort_order' => 2])
            ->assertOk()
            ->assertJsonPath('data.featured_media_id', $image->id);
        $this->patchJson("/api/v1/admin/content/{$id}", ['featured_media_id' => null])
            ->assertOk()
            ->assertJsonPath('data.featured_media_id', null)
            ->assertJsonPath('data.featured_image', null);
    }

    public function test_an_image_in_use_cannot_be_deleted_until_the_content_is_archived(): void
    {
        Storage::fake('public');
        $token = $this->superAdminToken();
        $image = $this->asset('image/png', 'media/used.png');
        $id = $this->withToken($token)->postJson('/api/v1/admin/content', $this->payload(['featured_media_id' => $image->id]))
            ->assertCreated()->json('data.id');

        $this->deleteJson("/api/v1/admin/media/{$image->id}")->assertConflict();
        $this->assertDatabaseHas('media_assets', ['id' => $image->id]);

        $this->postJson("/api/v1/admin/content/{$id}/archive")->assertOk();
        $this->deleteJson("/api/v1/admin/media/{$image->id}")->assertOk();
        $this->assertNull(ContentEntry::query()->findOrFail($id)->featured_media_id);
    }

    public function test_media_library_can_be_limited_to_images(): void
    {
        $token = $this->superAdminToken();
        $this->asset('application/pdf', 'media/file.pdf');
        $image = $this->asset('image/jpeg', 'media/photo.jpg');

        $this->withToken($token)->getJson('/api/v1/admin/media?type=image')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $image->id);
    }

    private function payload(array $extra): array
    {
        return $extra + [
            'kind' => 'service',
            'slug' => 'imaging',
            'market_scope' => ['sa'],
            'translations' => [
                'ar' => ['title' => 'خدمة', 'summary' => 'ملخص'],
                'en' => ['title' => 'Service', 'summary' => 'Summary'],
            ],
        ];
    }

    private function asset(string $mime, string $path): MediaAsset
    {
        return MediaAsset::query()->create([
            'disk' => 'public',
            'path' => $path,
            'original_name' => basename($path),
            'mime_type' => $mime,
            'file_size' => 10,
            'checksum' => hash('sha256', $path),
        ]);
    }

    private function superAdminToken(): string
    {
        $this->seed();
        $user = User::query()->create([
            'name' => 'Image Admin',
            'email' => 'image-admin@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $user->roles()->attach(Role::query()->where('slug', 'super-admin')->firstOrFail());

        return $user->createToken('image-test')->plainTextToken;
    }
}
