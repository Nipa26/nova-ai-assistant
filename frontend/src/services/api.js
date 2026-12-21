import axios from 'axios';

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const api = axios.create({
    baseURL: API_URL,
    timeout: 30000,
    headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('nova_token');

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('nova_token');
        }

        return Promise.reject(error);
    }
);

// Get a readable API error message
export const getApiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
    if (error?.name === 'AbortError') {
        return 'Request was cancelled.';
    }

    if (error?.response?.data?.message) {
        return error.response.data.message;
    }

    if (error?.message) {
        return error.message;
    }

    return fallback;
};

// Normal chat request
export const sendChatMessage = async (message, conversationId = null) => {
    const response = await api.post('/chat', {
        message,
        conversation_id: conversationId,
    });

    return response.data;
};

// Logout
export const logout = async () => {
    try {
        const response = await api.post('/logout');
        return response.data;
    } finally {
        localStorage.removeItem('nova_token');
    }
};

// Shared streaming handler
const streamRequest = async (endpoint, payload, onChunk = () => {}, onComplete = () => {}, signal = undefined) => {
    const token = localStorage.getItem('nova_token');

    if (!token) {
        throw new Error('Your session has expired. Please login again.');
    }

    let response;

    try {
        response = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: {
                Accept: 'text/event-stream',
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
            signal,
        });
    } catch (error) {
        if (error.name === 'AbortError') {
            throw error;
        }

        throw new Error('Unable to connect to Nova AI. Please check your internet connection.');
    }

    if (!response.ok) {
        let errorMessage = 'Unable to start streaming.';

        try {
            const contentType = response.headers.get('content-type') || '';

            if (contentType.includes('application/json')) {
                const errorData = await response.json();
                errorMessage = errorData.message || errorMessage;
            } else {
                const errorText = await response.text();

                if (errorText.trim()) {
                    errorMessage = errorText.slice(0, 300);
                }
            }
        } catch {
            // Keep the default error message.
        }

        if (response.status === 401) {
            localStorage.removeItem('nova_token');
            throw new Error('Your session has expired. Please login again.');
        }

        if (response.status === 429) {
            throw new Error('Too many requests. Please wait a moment and try again.');
        }

        if (response.status >= 500) {
            throw new Error('Nova AI server is temporarily unavailable. Please try again later.');
        }

        throw new Error(errorMessage);
    }

    if (!response.body) {
        throw new Error('Streaming is not supported by this browser.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    let buffer = '';
    let rawJson = '';
    let displayedContent = '';
    let completed = false;

    // Extract the partially streamed JSON content safely
    const extractContent = () => {
        const match = rawJson.match(/"content"\s*:\s*"/);

        if (!match) return;

        const encoded = rawJson.slice(match.index + match[0].length);

        for (let index = encoded.length; index > 0; index--) {
            try {
                const decoded = JSON.parse(`"${encoded.slice(0, index)}"`);

                if (decoded.startsWith(displayedContent)) {
                    const newContent = decoded.slice(displayedContent.length);

                    if (newContent) {
                        displayedContent = decoded;
                        onChunk(newContent);
                    }
                }

                return;
            } catch {
                // Wait for more JSON characters.
            }
        }
    };

    // Process one SSE event
    const processEvent = (eventText) => {
        const lines = eventText.split(/\r?\n/);

        let eventName = 'message';
        const dataLines = [];

        for (const line of lines) {
            if (!line || line.startsWith(':')) continue;

            if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
            }

            if (line.startsWith('data:')) {
                dataLines.push(line.slice(5).trimStart());
            }
        }

        if (!dataLines.length) return;

        const rawData = dataLines.join('\n');

        if (rawData === '[DONE]') return;

        let data;

        try {
            data = JSON.parse(rawData);
        } catch {
            throw new Error('Invalid response received from the AI server.');
        }

        if (eventName === 'chunk') {
            rawJson += data.chunk || '';
            extractContent();
            return;
        }

        if (eventName === 'complete') {
            completed = true;
            onComplete(data);
            return;
        }

        if (eventName === 'error') {
            throw new Error(data.message || 'Nova AI could not generate a response.');
        }
    };

    try {
        while (true) {
            if (signal?.aborted) {
                throw new DOMException('Request was cancelled.', 'AbortError');
            }

            const { value, done } = await reader.read();

            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            buffer = buffer.replace(/\r\n/g, '\n');

            let boundary;

            while ((boundary = buffer.indexOf('\n\n')) !== -1) {
                const eventText = buffer.slice(0, boundary);
                buffer = buffer.slice(boundary + 2);

                if (eventText.trim()) {
                    processEvent(eventText);
                }
            }
        }

        buffer += decoder.decode();

        if (buffer.trim()) {
            processEvent(buffer);
        }

        if (!completed) {
            throw new Error('The streaming connection ended unexpectedly. Please try again.');
        }
    } catch (error) {
        try {
            await reader.cancel();
        } catch {
            // Ignore reader cancellation errors.
        }

        throw error;
    } finally {
        reader.releaseLock();
    }
};

// Streaming AI response
export const streamChatMessage = async (
    message,
    conversationId = null,
    onChunk = () => {},
    onComplete = () => {},
    signal = undefined
) => {
    return streamRequest(
        '/chat/stream',
        {
            message,
            conversation_id: conversationId,
        },
        onChunk,
        onComplete,
        signal
    );
};

// Regenerate the latest AI response without creating a duplicate user message
export const regenerateChatMessage = async (
    conversationId,
    onChunk = () => {},
    onComplete = () => {},
    signal = undefined
) => {
    return streamRequest(
        '/chat/regenerate',
        {
            conversation_id: conversationId,
        },
        onChunk,
        onComplete,
        signal
    );
};

// Conversation history
export const getConversations = async () => {
    const response = await api.get('/conversations');
    return response.data;
};

// Single conversation
export const getConversation = async (id) => {
    const response = await api.get(`/conversations/${id}`);
    return response.data;
};

// Delete conversation
export const deleteConversation = async (id) => {
    const response = await api.delete(`/conversations/${id}`);
    return response.data;
};

// Rename conversation
export const renameConversation = async (id, title) => {
    const response = await api.put(`/conversations/${id}`, {
        title,
    });

    return response.data;
};

export default api;
