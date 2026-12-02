<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use OpenAI\Laravel\Facades\OpenAI;

class ChatController extends Controller
{
    public function send(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:10000'],
            'conversation_id' => ['nullable', 'integer'],
        ]);

        $user = $request->user();

        if (!empty($validated['conversation_id'])) {
            $conversation = $user->conversations()
                ->findOrFail($validated['conversation_id']);
        } else {
            $conversation = $user->conversations()->create([
                'title' => Str::limit($validated['message'], 50),
            ]);
        }

        // Save user message
        $conversation->messages()->create([
            'role' => 'user',
            'content' => $validated['message'],
        ]);

        // Load conversation history
        $history = $conversation->messages()
            ->latest('id')
            ->take(30)
            ->get()
            ->reverse()
            ->map(fn($message) => [
                'role' => $message->role,
                'content' => $message->content,
            ])
            ->values()
            ->all();

        $messages = [
            [
                'role' => 'system',
                'content' => 'You are Nova AI, a helpful, friendly, and professional AI assistant. Give clear, accurate, and useful answers. Remember the context of the current conversation and use previous messages when answering follow-up questions.',
            ],
            ...$history,
        ];

        $response = OpenAI::chat()->create([
            'model' => 'openai/gpt-oss-20b',
            'messages' => $messages,
        ]);

        $aiMessage = $response->choices[0]->message->content;

        // Save AI response
        $conversation->messages()->create([
            'role' => 'assistant',
            'content' => $aiMessage,
            'usage' => json_decode(json_encode($response->usage), true),
        ]);

        return response()->json([
            'success' => true,
            'conversation_id' => $conversation->id,
            'message' => $aiMessage,
            'usage' => $response->usage,
        ]);
    }
}
