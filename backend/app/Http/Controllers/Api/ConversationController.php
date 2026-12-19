<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConversationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $conversations = $request->user()
            ->conversations()
            ->withCount('messages')
            ->latest('updated_at')
            ->get();

        return response()->json([
            'success' => true,
            'conversations' => $conversations,
        ]);
    }

    public function show(Request $request, Conversation $conversation): JsonResponse
    {
        abort_unless(
            $conversation->user_id === $request->user()->id,
            404
        );

        return response()->json([
            'success' => true,
            'conversation' => $conversation->load('messages'),
        ]);
    }

    public function update(Request $request, Conversation $conversation): JsonResponse
    {
        abort_unless(
            $conversation->user_id === $request->user()->id,
            404
        );

        $validated = $request->validate([
            'title' => ['required', 'string', 'min:1', 'max:100'],
        ]);

        $conversation->update([
            'title' => trim($validated['title']),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Conversation renamed successfully.',
            'conversation' => $conversation->fresh(),
        ]);
    }

    public function destroy(Request $request, Conversation $conversation): JsonResponse
    {
        abort_unless(
            $conversation->user_id === $request->user()->id,
            404
        );

        $conversation->delete();

        return response()->json([
            'success' => true,
            'message' => 'Conversation deleted successfully.',
        ]);
    }
}
