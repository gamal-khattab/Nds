<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminActivityController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasPermission('activity.view'), 403);

        $filters = $request->validate([
            'action' => ['sometimes', 'string', 'max:120'],
            'subject_type' => ['sometimes', 'string', 'max:120'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $logs = ActivityLog::query()
            ->with('actor:id,name,email')
            ->when($filters['action'] ?? null, fn ($query, string $action) => $query->where('action', 'like', '%'.$action.'%'))
            ->when($filters['subject_type'] ?? null, fn ($query, string $type) => $query->where('subject_type', $type))
            ->latest('created_at')
            ->paginate($filters['per_page'] ?? 30);

        return response()->json($logs);
    }
}
