<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicContactApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_valid_contact_inquiry_is_saved_with_market_locale_and_consent(): void
    {
        $this->postJson('/api/v1/public/contact', [
            'name' => 'Ahmed Ali',
            'email' => 'ahmed@example.test',
            'phone' => '+201000000000',
            'company' => 'Example Company',
            'market' => 'eg',
            'locale' => 'ar',
            'service_interest' => 'Digital transformation',
            'message' => 'I would like to discuss a website project.',
            'consent' => true,
        ])->assertCreated()->assertJsonStructure(['message', 'reference']);

        $this->assertDatabaseHas('contact_leads', [
            'email' => 'ahmed@example.test',
            'market' => 'eg',
            'locale' => 'ar',
            'status' => 'new',
            'source' => 'website',
        ]);
    }

    public function test_contact_inquiry_requires_explicit_consent(): void
    {
        $this->postJson('/api/v1/public/contact', [
            'name' => 'Ahmed Ali',
            'email' => 'ahmed@example.test',
            'market' => 'eg',
            'locale' => 'ar',
            'message' => 'I would like to discuss a website project.',
        ])->assertUnprocessable()->assertJsonValidationErrors(['consent']);
    }

    public function test_honeypot_submission_is_accepted_without_creating_a_lead(): void
    {
        $this->postJson('/api/v1/public/contact', [
            'name' => 'Bot',
            'email' => 'bot@example.test',
            'market' => 'sa',
            'locale' => 'en',
            'message' => 'This is a bot submission.',
            'consent' => true,
            'website' => 'https://spam.example.test',
        ])->assertAccepted();

        $this->assertDatabaseCount('contact_leads', 0);
    }
}
