<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class RateLimitApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_failed_logins_are_limited_per_client_without_blocking_others(): void
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->login('203.0.113.10')->assertUnprocessable();
        }

        $this->login('203.0.113.10')->assertTooManyRequests();
        $this->login('203.0.113.20')->assertUnprocessable();
    }

    public function test_login_attempts_across_many_accounts_are_limited_per_client(): void
    {
        for ($attempt = 0; $attempt < 20; $attempt++) {
            $this->login('203.0.113.10', "user{$attempt}@example.test")->assertUnprocessable();
        }

        $this->login('203.0.113.10', 'another@example.test')->assertTooManyRequests();
    }

    public function test_login_limit_does_not_consume_the_contact_limit(): void
    {
        for ($attempt = 0; $attempt < 6; $attempt++) {
            $this->login('203.0.113.10');
        }

        $this->contact('203.0.113.10')->assertCreated();
    }

    public function test_contact_form_is_limited_per_client(): void
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->contact('203.0.113.10')->assertCreated();
        }

        $this->contact('203.0.113.10')->assertTooManyRequests();
        $this->contact('203.0.113.20')->assertCreated();
    }

    public function test_forwarded_address_from_an_untrusted_client_is_ignored(): void
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->contact("203.0.113.{$attempt}", '198.51.100.7')->assertCreated();
        }

        $this->contact('203.0.113.99', '198.51.100.7')->assertTooManyRequests();
    }

    public function test_ipv6_addresses_in_one_prefix_share_a_limit(): void
    {
        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->contact("2001:db8:1:1::{$attempt}")->assertCreated();
        }

        $this->contact('2001:db8:1:1::99')->assertTooManyRequests();
        $this->contact('2001:db8:1:2::1')->assertCreated();
    }

    private function login(string $clientIp, string $email = 'admin@example.test'): TestResponse
    {
        return $this->withServerVariables(['REMOTE_ADDR' => '172.18.0.5'])
            ->withHeader('X-Forwarded-For', $clientIp)
            ->postJson('/api/v1/auth/login', ['email' => $email, 'password' => 'incorrect-password']);
    }

    private function contact(string $forwardedFor, string $remoteAddress = '172.18.0.5'): TestResponse
    {
        return $this->withServerVariables(['REMOTE_ADDR' => $remoteAddress])
            ->withHeader('X-Forwarded-For', $forwardedFor)
            ->postJson('/api/v1/public/contact', [
                'name' => 'Ahmed Ali',
                'email' => 'ahmed@example.test',
                'market' => 'eg',
                'locale' => 'ar',
                'message' => 'I would like to discuss a website project.',
                'consent' => true,
            ]);
    }
}
