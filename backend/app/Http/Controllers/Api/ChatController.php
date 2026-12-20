<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use JsonException;
use OpenAI\Laravel\Facades\OpenAI;
use Throwable;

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

        $conversation->messages()->create([
            'role' => 'user',
            'content' => $validated['message'],
        ]);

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

        $systemPrompt = <<<'PROMPT'
You are Nova AI, a helpful, friendly, and professional AI assistant.

Answer accurately and clearly.
Use conversation history to understand follow-up questions.

Return ONLY one valid JSON object with exactly these fields:

{
    "type": "answer",
    "content": "Complete response",
    "summary": "Short summary"
}

Rules:
- type must be answer, clarification, or refusal.
- content must contain the complete answer.
- summary must be no longer than 200 characters.
- All fields must be strings.
- Escape quotation marks and special characters correctly.
- Do not use Markdown code fences.
- Do not write anything outside the JSON object.
PROMPT;

        $messages = [
            [
                'role' => 'system',
                'content' => $systemPrompt,
            ],
            ...$history,
        ];

        try {
            $response = OpenAI::chat()->create([
                'model' => 'openai/gpt-oss-20b',
                'messages' => $messages,
                'response_format' => [
                    'type' => 'json_object',
                ],
                'temperature' => 0.3,
                'max_tokens' => 2000,
            ]);

            $aiMessage = $response->choices[0]->message->content ?? null;

            if (!is_string($aiMessage) || trim($aiMessage) === '') {
                return response()->json([
                    'success' => false,
                    'message' => 'AI returned an empty response. Please try again.',
                ], 502);
            }

            try {
                $structuredOutput = json_decode(
                    $aiMessage,
                    true,
                    512,
                    JSON_THROW_ON_ERROR
                );
            } catch (JsonException $exception) {
                Log::warning('Nova AI returned invalid JSON.', [
                    'conversation_id' => $conversation->id,
                    'error' => $exception->getMessage(),
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'AI returned invalid JSON. Please try again.',
                ], 502);
            }

            if (!is_array($structuredOutput) || array_is_list($structuredOutput)) {
                return response()->json([
                    'success' => false,
                    'message' => 'AI returned an invalid response structure.',
                ], 502);
            }

            $validator = Validator::make($structuredOutput, [
                'type' => ['required', 'string', 'in:answer,clarification,refusal'],
                'content' => ['required', 'string', 'max:20000'],
                'summary' => ['required', 'string', 'max:500'],
            ]);

            if ($validator->fails()) {
                Log::warning('Nova AI response validation failed.', [
                    'conversation_id' => $conversation->id,
                    'errors' => $validator->errors()->toArray(),
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'AI response failed validation. Please try again.',
                ], 502);
            }

            $assistantMessage = $conversation->messages()->create([
                'role' => 'assistant',
                'content' => $structuredOutput['content'],
                'usage' => json_decode(
                    json_encode($response->usage),
                    true
                ),
                'metadata' => [
                    'type' => $structuredOutput['type'],
                    'summary' => $structuredOutput['summary'],
                ],
            ]);

            return response()->json([
                'success' => true,
                'conversation_id' => $conversation->id,
                'message' => $assistantMessage->content,
                'structured_output' => [
                    'type' => $structuredOutput['type'],
                    'content' => $structuredOutput['content'],
                    'summary' => $structuredOutput['summary'],
                ],
                'usage' => $response->usage,
            ]);
        } catch (Throwable $exception) {
            Log::error('Nova AI chat request failed.', [
                'conversation_id' => $conversation->id,
                'error' => $exception->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Unable to get an AI response right now. Please try again.',
            ], 502);
        }
    }
}
