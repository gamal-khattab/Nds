<?php

namespace Tests\Feature;

use App\Mail\LeadReceived;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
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

    public function test_new_inquiry_is_emailed_to_the_configured_recipient(): void
    {
        Mail::fake();
        config(['services.leads.notification_email' => 'sales@example.test']);

        $this->postJson('/api/v1/public/contact', $this->inquiry())->assertCreated();

        Mail::assertSent(LeadReceived::class, fn (LeadReceived $mail) => $mail->hasTo('sales@example.test'));
    }

    public function test_no_email_is_sent_without_a_configured_recipient(): void
    {
        Mail::fake();
        config(['services.leads.notification_email' => null]);

        $this->postJson('/api/v1/public/contact', $this->inquiry())->assertCreated();

        Mail::assertNothingSent();
    }

    private function inquiry(): array
    {
        return [
            'name' => 'Sara Ahmed',
            'email' => 'sara@example.test',
            'market' => 'sa',
            'locale' => 'en',
            'message' => 'Please send me a proposal for an ERP rollout.',
            'consent' => true,
        ];
    }
}
