<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;
use OpenAI\Laravel\Facades\OpenAI;
use Throwable;

class ChatController extends Controller
{
    private function getSystemPrompt(): string
    {
        return <<<'PROMPT'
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
    }

    private function getConversationMessages($conversation, ?int $excludeMessageId = null): array
    {
        $query = $conversation->messages();

        if ($excludeMessageId !== null) {
            $query->where('id', '!=', $excludeMessageId);
        }

        $history = $query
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

        return [
            [
                'role' => 'system',
                'content' => $this->getSystemPrompt(),
            ],
            ...$history,
        ];
    }

    private function validateStructuredOutput(string $content): array
    {
        $output = json_decode($content, true, 512, JSON_THROW_ON_ERROR);

        if (!is_array($output) || array_is_list($output)) {
            throw new \UnexpectedValueException('Invalid AI response structure.');
        }

        $validator = Validator::make($output, [
            'type' => ['required', 'string', 'in:answer,clarification,refusal'],
            'content' => ['required', 'string', 'max:20000'],
            'summary' => ['required', 'string', 'max:500'],
        ]);

        if ($validator->fails()) {
            throw new \UnexpectedValueException(
                'AI response validation failed: ' . $validator->errors()->toJson()
            );
        }

        return $output;
    }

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

        try {
            $response = OpenAI::chat()->create([
                'model' => 'openai/gpt-oss-20b',
                'messages' => $this->getConversationMessages($conversation),
                'response_format' => ['type' => 'json_object'],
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

            $structuredOutput = $this->validateStructuredOutput($aiMessage);

            $assistantMessage = $conversation->messages()->create([
                'role' => 'assistant',
                'content' => $structuredOutput['content'],
                'usage' => json_decode(json_encode($response->usage), true),
                'metadata' => [
                    'type' => $structuredOutput['type'],
                    'summary' => $structuredOutput['summary'],
                ],
            ]);

            return response()->json([
                'success' => true,
                'conversation_id' => $conversation->id,
                'message' => $assistantMessage->content,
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

    public function stream(Request $request): StreamedResponse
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

        $messages = $this->getConversationMessages($conversation);

        return response()->stream(function () use ($conversation, $messages) {
            $sendEvent = function (string $event, array $data) {
                echo "event: {$event}\n";
                echo 'data: ' . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE) . "\n\n";

                if (ob_get_level() > 0) {
                    ob_flush();
                }

                flush();
            };

            try {
                $stream = OpenAI::chat()->createStreamed([
                    'model' => 'openai/gpt-oss-20b',
                    'messages' => $messages,
                    'response_format' => ['type' => 'json_object'],
                    'temperature' => 0.3,
                    'max_tokens' => 2000,
                ]);

                $aiMessage = '';

                foreach ($stream as $chunk) {
                    $content = $chunk->choices[0]->delta->content ?? '';

                    if (is_string($content) && $content !== '') {
                        $aiMessage .= $content;

                        $sendEvent('chunk', [
                            'chunk' => $content,
                        ]);
                    }
                }

                if (trim($aiMessage) === '') {
                    throw new \RuntimeException('AI returned an empty response.');
                }

                $structuredOutput = $this->validateStructuredOutput($aiMessage);

                $assistantMessage = $conversation->messages()->create([
                    'role' => 'assistant',
                    'content' => $structuredOutput['content'],
                    'usage' => null,
                    'metadata' => [
                        'type' => $structuredOutput['type'],
                        'summary' => $structuredOutput['summary'],
                    ],
                ]);

                $sendEvent('complete', [
                    'success' => true,
                    'conversation_id' => $conversation->id,
                    'message_id' => $assistantMessage->id,
                    'structured_output' => $structuredOutput,
                ]);
            } catch (Throwable $exception) {
                Log::error('Nova AI streaming request failed.', [
                    'conversation_id' => $conversation->id,
                    'error' => $exception->getMessage(),
                ]);

                $sendEvent('error', [
                    'success' => false,
                    'message' => 'Unable to stream an AI response. Please try again.',
                ]);
            }
        }, 200, [
            'Content-Type' => 'text/event-stream',
            'Cache-Control' => 'no-cache, no-transform',
            'X-Accel-Buffering' => 'no',
        ]);
    }

    public function regenerate(Request $request): StreamedResponse
    {
        $validated = $request->validate([
            'conversation_id' => ['required', 'integer'],
        ]);

        $conversation = $request->user()
            ->conversations()
            ->findOrFail($validated['conversation_id']);

        $lastAssistantMessage = $conversation->messages()
            ->where('role', 'assistant')
            ->latest('id')
            ->first();

        if (!$lastAssistantMessage) {
            abort(422, 'No assistant response found to regenerate.');
        }

        $previousMessage = $conversation->messages()
            ->where('id', '<', $lastAssistantMessage->id)
            ->latest('id')
            ->first();

        if (!$previousMessage || $previousMessage->role !== 'user') {
            abort(422, 'No user message found for regeneration.');
        }

        $messages = $this->getConversationMessages(
            $conversation,
            $lastAssistantMessage->id
        );

        $oldAssistantMessageId = $lastAssistantMessage->id;

        return response()->stream(function () use (
            $conversation,
            $messages,
            $oldAssistantMessageId
        ) {
            $sendEvent = function (string $event, array $data) {
                echo "event: {$event}\n";
                echo 'data: ' . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE) . "\n\n";

                if (ob_get_level() > 0) {
                    ob_flush();
                }

                flush();
            };

            try {
                $stream = OpenAI::chat()->createStreamed([
                    'model' => 'openai/gpt-oss-20b',
                    'messages' => $messages,
                    'response_format' => ['type' => 'json_object'],
                    'temperature' => 0.3,
                    'max_tokens' => 2000,
                ]);

                $aiMessage = '';

                foreach ($stream as $chunk) {
                    $content = $chunk->choices[0]->delta->content ?? '';

                    if (is_string($content) && $content !== '') {
                        $aiMessage .= $content;

                        $sendEvent('chunk', [
                            'chunk' => $content,
                        ]);
                    }
                }

                if (trim($aiMessage) === '') {
                    throw new \RuntimeException('AI returned an empty response.');
                }

                $structuredOutput = $this->validateStructuredOutput($aiMessage);

                // Replace the old response only after successful generation.
                $conversation->messages()
                    ->where('id', $oldAssistantMessageId)
                    ->delete();

                $assistantMessage = $conversation->messages()->create([
                    'role' => 'assistant',
                    'content' => $structuredOutput['content'],
                    'usage' => null,
                    'metadata' => [
                        'type' => $structuredOutput['type'],
                        'summary' => $structuredOutput['summary'],
                    ],
                ]);

                $sendEvent('complete', [
                    'success' => true,
                    'conversation_id' => $conversation->id,
                    'message_id' => $assistantMessage->id,
                    'structured_output' => $structuredOutput,
                ]);
            } catch (Throwable $exception) {
                Log::error('Nova AI regeneration failed.', [
                    'conversation_id' => $conversation->id,
                    'error' => $exception->getMessage(),
                ]);

                $sendEvent('error', [
                    'success' => false,
                    'message' => 'Unable to regenerate the AI response. Please try again.',
                ]);
            }
        }, 200, [
            'Content-Type' => 'text/event-stream',
            'Cache-Control' => 'no-cache, no-transform',
            'X-Accel-Buffering' => 'no',
        ]);
    }
}
