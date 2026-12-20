import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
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
const streamRequest = async (endpoint, payload, onChunk = () => {}, onComplete = () => {}) => {
    const token = localStorage.getItem('nova_token');

    const response = await fetch(`${import.meta.env.VITE_API_URL}${endpoint}`, {
        method: 'POST',
        headers: {
            Accept: 'text/event-stream',
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        let errorMessage = 'Unable to start streaming.';

        try {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
        } catch {
            // Keep default error message.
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
                // Wait for the remaining JSON characters.
            }
        }
    };

    const processEvent = (eventText) => {
        const lines = eventText.split(/\r?\n/);
        let eventName = 'message';
        const dataLines = [];

        lines.forEach((line) => {
            if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
            }

            if (line.startsWith('data:')) {
                dataLines.push(line.slice(5).trim());
            }
        });

        if (!dataLines.length) return;

        const data = JSON.parse(dataLines.join('\n'));

        if (eventName === 'chunk') {
            rawJson += data.chunk || '';
            extractContent();
        }

        if (eventName === 'complete') {
            completed = true;
            onComplete(data);
        }

        if (eventName === 'error') {
            throw new Error(data.message || 'Streaming failed.');
        }
    };

    try {
        while (true) {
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
            throw new Error('The streaming connection ended unexpectedly.');
        }
    } finally {
        reader.releaseLock();
    }
};

// Streaming AI response
export const streamChatMessage = async (message, conversationId = null, onChunk = () => {}, onComplete = () => {}) => {
    return streamRequest(
        '/chat/stream',
        {
            message,
            conversation_id: conversationId,
        },
        onChunk,
        onComplete
    );
};

// Regenerate the latest AI response without creating a duplicate user message
export const regenerateChatMessage = async (conversationId, onChunk = () => {}, onComplete = () => {}) => {
    return streamRequest(
        '/chat/regenerate',
        {
            conversation_id: conversationId,
        },
        onChunk,
        onComplete
    );
};

export const getConversations = async () => {
    const response = await api.get('/conversations');
    return response.data;
};

export const getConversation = async (id) => {
    const response = await api.get(`/conversations/${id}`);
    return response.data;
};

export const deleteConversation = async (id) => {
    const response = await api.delete(`/conversations/${id}`);
    return response.data;
};

export const renameConversation = async (id, title) => {
    const response = await api.put(`/conversations/${id}`, {
        title,
    });

    return response.data;
};

export default api;
