<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\LeadReceived;
use App\Models\ContactLead;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

use function Illuminate\Support\defer;

class PublicContactController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40'],
            'company' => ['nullable', 'string', 'max:160'],
            'market' => ['required', 'string', 'in:sa,eg'],
            'locale' => ['required', 'string', 'in:ar,en'],
            'service_interest' => ['nullable', 'string', 'max:120'],
            'message' => ['required', 'string', 'min:10', 'max:5000'],
            'consent' => ['accepted'],
            'website' => ['nullable', 'string', 'max:255'],
        ]);

        if (! empty($validated['website'])) {
            return response()->json(['accepted' => true], 202);
        }

        $lead = ContactLead::query()->create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'company' => $validated['company'] ?? null,
            'market' => $validated['market'],
            'locale' => $validated['locale'],
            'service_interest' => $validated['service_interest'] ?? null,
            'message' => $validated['message'],
            'status' => 'new',
            'consent_at' => now(),
            'source' => 'website',
        ]);

        $this->notifyTeam($lead);

        return response()->json([
            'message' => 'Your inquiry has been received.',
            'reference' => $lead->id,
        ], 201);
    }

    /** Sent after the response; a mail failure never loses or delays the saved lead. */
    private function notifyTeam(ContactLead $lead): void
    {
        $recipient = config('services.leads.notification_email');
        if (! $recipient) {
            return;
        }

        defer(function () use ($recipient, $lead): void {
            rescue(fn () => Mail::to($recipient)->send(new LeadReceived($lead)));
        });
    }
}
