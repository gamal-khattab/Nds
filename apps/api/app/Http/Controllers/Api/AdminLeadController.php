<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ContactLead;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class AdminLeadController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', ContactLead::class);

        $filters = $request->validate([
            'market' => ['sometimes', 'string', 'in:sa,eg'],
            'status' => ['sometimes', 'string', 'in:new,contacted,qualified,converted,closed'],
            'q' => ['sometimes', 'string', 'max:120'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $leads = ContactLead::query()
            ->with('assignee:id,name,email')
            ->when($request->user()->marketRestriction(), fn (Builder $query, array $markets) => $query->whereIn('market', $markets))
            ->when($filters['market'] ?? null, fn (Builder $query, string $market) => $query->where('market', $market))
            ->when($filters['status'] ?? null, fn (Builder $query, string $status) => $query->where('status', $status))
            ->when($filters['q'] ?? null, function (Builder $query, string $term): void {
                $needle = '%'.mb_strtolower($term).'%';
                $query->where(function (Builder $nested) use ($needle): void {
                    $nested->whereRaw('LOWER(name) LIKE ?', [$needle])
                        ->orWhereRaw('LOWER(email) LIKE ?', [$needle])
                        ->orWhereRaw('LOWER(company) LIKE ?', [$needle]);
                });
            })
            ->latest()
            ->paginate($filters['per_page'] ?? 20);

        return response()->json($leads);
    }

    public function show(ContactLead $lead): JsonResponse
    {
        Gate::authorize('view', $lead);

        return response()->json(['data' => $lead->load('assignee:id,name,email')]);
    }

    public function update(Request $request, ContactLead $lead): JsonResponse
    {
        Gate::authorize('update', $lead);

        $validated = $request->validate([
            'status' => ['sometimes', 'string', 'in:new,contacted,qualified,converted,closed'],
            'assigned_to' => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
        ]);

        $lead->fill($validated)->save();

        return response()->json([
            'data' => $lead->fresh()->load('assignee:id,name,email'),
        ]);
    }
}
