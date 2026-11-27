<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\RedirectRule;
use App\Support\RedirectPath;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminRedirectController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasPermission('seo.view'), 403);

        $rules = RedirectRule::query()
            ->when($request->filled('q'), function ($query) use ($request): void {
                $term = '%'.mb_strtolower($request->string('q')->toString()).'%';
                $query->where(fn ($nested) => $nested
                    ->whereRaw('LOWER(source_path) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(destination) LIKE ?', [$term]));
            })
            ->when($request->has('active'), fn ($query) => $query->where('is_active', $request->boolean('active')))
            ->latest()
            ->paginate(min(max($request->integer('per_page', 30), 1), 100));

        return response()->json($rules);
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasPermission('seo.manage'), 403);
        $validated = $this->validateRule($request);
        $validated['created_by'] = $request->user()->id;
        $validated['updated_by'] = $request->user()->id;

        if ($this->pointsToItself($validated['source_path'], $validated['destination'])) {
            throw ValidationException::withMessages(['destination' => ['A redirect cannot point to itself.']]);
        }

        $rule = RedirectRule::query()->create($validated);

        return response()->json(['data' => $rule], 201);
    }

    public function update(Request $request, RedirectRule $redirect): JsonResponse
    {
        abort_unless($request->user()->hasPermission('seo.manage'), 403);
        $validated = $this->validateRule($request, $redirect);
        $source = $validated['source_path'] ?? $redirect->source_path;
        $destination = $validated['destination'] ?? $redirect->destination;

        if ($this->pointsToItself($source, $destination)) {
            throw ValidationException::withMessages(['destination' => ['A redirect cannot point to itself.']]);
        }

        $validated['updated_by'] = $request->user()->id;
        $redirect->fill($validated)->save();

        return response()->json(['data' => $redirect->fresh()]);
    }

    public function destroy(Request $request, RedirectRule $redirect): JsonResponse
    {
        abort_unless($request->user()->hasPermission('seo.manage'), 403);
        $redirect->delete();

        return response()->json(['message' => 'Redirect rule deleted.']);
    }

    private function pointsToItself(string $source, string $destination): bool
    {
        return RedirectPath::normalize(explode('#', $destination, 2)[0]) === $source;
    }

    private function validateRule(Request $request, ?RedirectRule $redirect = null): array
    {
        $source = $request->input('source_path');
        if (is_string($source)) {
            $request->merge(['source_path' => RedirectPath::normalize($source)]);
        }

        return $request->validate([
            'source_path' => [
                $redirect ? 'sometimes' : 'required',
                'string',
                'max:2048',
                'regex:'.RedirectPath::PATTERN,
                'not_regex:/\.\./',
                Rule::unique('redirect_rules', 'source_path')->ignore($redirect?->id),
            ],
            'destination' => [
                $redirect ? 'sometimes' : 'required',
                'string',
                'max:2048',
                'regex:/^(?:\/(?!\/)[A-Za-z0-9_\/.\-]*(?:#[A-Za-z0-9_\-]*)?|https:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?(?:\/[A-Za-z0-9_\/.\-]*(?:#[A-Za-z0-9_\-]*)?)?)$/',
                'not_regex:/\.\./',
            ],
            'status_code' => [$redirect ? 'sometimes' : 'required', 'integer', Rule::in([301, 302])],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }
}
