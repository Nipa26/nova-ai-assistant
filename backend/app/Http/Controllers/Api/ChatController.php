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

        // System instructions for structured JSON output
        $systemPrompt = <<<'PROMPT'
You are Nova AI, a helpful, friendly, and professional AI assistant.

Give clear, accurate, and useful answers.
Remember the context of the current conversation.
Use previous messages when answering follow-up questions.

You MUST return a valid JSON object with exactly these fields:

{
    "type": "answer",
    "content": "Your complete response here.",
    "summary": "A short summary of your response."
}

Rules:
- type must be one of: answer, clarification, refusal.
- content must contain the complete answer.
- summary must contain a short summary.
- All three fields are required.
- Do not include Markdown code fences around the JSON.
- Do not return any text outside the JSON object.
PROMPT;

        $messages = [
            [
                'role' => 'system',
                'content' => $systemPrompt,
            ],
            ...$history,
        ];

        try {
            // Request structured JSON response from Groq
            $response = OpenAI::chat()->create([
                'model' => 'openai/gpt-oss-20b',
                'messages' => $messages,
                'response_format' => [
                    'type' => 'json_object',
                ],
            ]);

            $aiMessage = $response->choices[0]->message->content ?? null;

            if (!is_string($aiMessage) || trim($aiMessage) === '') {
                return response()->json([
                    'success' => false,
                    'message' => 'AI returned an empty response. Please try again.',
                ], 502);
            }

            // Parse JSON response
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
                    'message' => 'AI returned an invalid response format. Please try again.',
                ], 502);
            }

            // Ensure the response is a JSON object
            if (!is_array($structuredOutput) || array_is_list($structuredOutput)) {
                return response()->json([
                    'success' => false,
                    'message' => 'AI returned an invalid response structure. Please try again.',
                ], 502);
            }

            // Validate AI response fields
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

            // Save clean assistant content for conversation history
            $conversation->messages()->create([
                'role' => 'assistant',
                'content' => $structuredOutput['content'],
                'usage' => json_decode(
                    json_encode($response->usage),
                    true
                ),
            ]);

            // Return backward-compatible message + structured output
            return response()->json([
                'success' => true,
                'conversation_id' => $conversation->id,
                'message' => $structuredOutput['content'],
                'structured_output' => $structuredOutput,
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
