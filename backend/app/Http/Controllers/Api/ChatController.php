<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use OpenAI\Laravel\Facades\OpenAI;

class ChatController extends Controller
{
    public function send(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['nullable', 'required_without:messages', 'string', 'max:10000'],

            'messages' => ['nullable', 'required_without:message', 'array', 'min:1', 'max:30'],

            'messages.*.role' => ['required', 'in:user,assistant'],

            'messages.*.content' => ['required', 'string', 'max:10000'],
        ]);

        $conversation = $validated['messages'] ?? [
            [
                'role' => 'user',
                'content' => $validated['message'],
            ],
        ];

        $messages = [
            [
                'role' => 'system',
                'content' => 'You are Nova AI, a helpful, friendly, and professional AI assistant. Give clear, accurate, and useful answers. Remember the context of the current conversation and use previous messages when answering follow-up questions.',
            ],
            ...$conversation,
        ];

        $response = OpenAI::chat()->create([
            'model' => 'openai/gpt-oss-20b',
            'messages' => $messages,
        ]);

        return response()->json([
            'success' => true,
            'message' => $response->choices[0]->message->content,
            'usage' => $response->usage,
        ]);
    }
}
