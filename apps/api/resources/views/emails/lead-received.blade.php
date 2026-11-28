New website inquiry #{{ $lead->id }}

Name: {!! $lead->name !!}
Email: {!! $lead->email !!}
Phone: {!! $lead->phone ?? '-' !!}
Company: {!! $lead->company ?? '-' !!}
Market / language: {{ $lead->market }} / {{ $lead->locale }}
Service: {!! $lead->service_interest ?? '-' !!}

{!! $lead->message !!}
