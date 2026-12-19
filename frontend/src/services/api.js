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
