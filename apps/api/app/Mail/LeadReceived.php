<?php

namespace App\Mail;

use App\Models\ContactLead;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class LeadReceived extends Mailable
{
    public function __construct(public ContactLead $lead) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'New website inquiry #'.$this->lead->id.' ('.strtoupper($this->lead->market).')');
    }

    public function content(): Content
    {
        return new Content(text: 'emails.lead-received');
    }
}
