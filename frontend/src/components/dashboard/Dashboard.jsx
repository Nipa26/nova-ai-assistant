import {
    AlertCircle,
    Bot,
    Check,
    Clipboard,
    LoaderCircle,
    LogOut,
    Menu,
    MessageSquare,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Send,
    Sparkles,
    Trash2,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import MarkdownMessage from './MarkdownMessage';

import {
    deleteConversation,
    getConversation,
    getConversations,
    logout,
    regenerateChatMessage,
    renameConversation,
    streamChatMessage,
} from '../../services/api';

const getConversationList = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.conversations)) return response.conversations;
    if (Array.isArray(response?.data)) return response.data;
    return [];
};

const getConversationDetails = (response) => {
    return response?.conversation ?? response?.data ?? response;
};

const formatDate = (date) => {
    if (!date) return '';

    const value = new Date(date);

    if (Number.isNaN(value.getTime())) return '';

    return value.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
    });
};

const formatTime = (date) => {
    if (!date) return '';

    const value = new Date(date);

    if (Number.isNaN(value.getTime())) return '';

    return value.toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });
};

export default function Dashboard() {
    const navigate = useNavigate();

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [message, setMessage] = useState('');
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [copiedMessageId, setCopiedMessageId] = useState(null);
    const [regeneratingMessageId, setRegeneratingMessageId] = useState(null);

    const [conversationId, setConversationId] = useState(null);
    const [conversations, setConversations] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(true);
    const [historyError, setHistoryError] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [editingConversationId, setEditingConversationId] = useState(null);
    const [editingTitle, setEditingTitle] = useState('');

    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);
    const requestLockRef = useRef(false);

    // Load conversation history
    const loadConversations = useCallback(async () => {
        try {
            setHistoryLoading(true);
            setHistoryError(false);

            const response = await getConversations();
            setConversations(getConversationList(response));
        } catch (error) {
            console.error('Conversation history error:', error);
            setHistoryError(true);
        } finally {
            setHistoryLoading(false);
        }
    }, []);

    useEffect(() => {
        loadConversations();
    }, [loadConversations]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'end',
        });
    }, [messages, loading]);

    const handleNewChat = () => {
        if (requestLockRef.current || loggingOut) return;

        setConversationId(null);
        setMessages([]);
        setMessage('');
        setEditingConversationId(null);
        setSidebarOpen(false);
        setCopiedMessageId(null);
        setRegeneratingMessageId(null);

        inputRef.current?.focus();
    };

    // Logout
    const handleLogout = async () => {
        if (loggingOut) return;

        setLoggingOut(true);

        try {
            await logout();
            toast.success('Logged out successfully.');
        } catch (error) {
            console.error('Logout error:', error);
            toast.error('Session ended. Please login again.');
        } finally {
            localStorage.removeItem('nova_token');
            navigate('/login', { replace: true });
        }
    };

    // Copy response
    const handleCopyMessage = async (content, id) => {
        if (!content?.trim()) {
            toast.error('Nothing to copy.');
            return;
        }

        try {
            await navigator.clipboard.writeText(content);
            setCopiedMessageId(id);
            toast.success('Response copied!');

            setTimeout(() => {
                setCopiedMessageId((previous) => (previous === id ? null : previous));
            }, 2000);
        } catch (error) {
            console.error('Copy error:', error);
            toast.error('Could not copy response.');
        }
    };

    // Select conversation
    const handleSelectConversation = async (id) => {
        if (requestLockRef.current || loggingOut) return;

        try {
            const response = await getConversation(id);
            const conversation = getConversationDetails(response);

            if (!conversation?.id) {
                toast.error('Conversation not found.');
                return;
            }

            setConversationId(conversation.id);

            setMessages(
                (conversation.messages ?? []).map((item) => ({
                    id: item.id,
                    role: item.role,
                    content: item.content,
                    created_at: item.created_at,
                    responseType: item.metadata?.type ?? item.structured_output?.type ?? item.response_type ?? null,
                    summary: item.metadata?.summary ?? item.structured_output?.summary ?? item.summary ?? '',
                    failed: false,
                }))
            );

            setCopiedMessageId(null);
            setSidebarOpen(false);
        } catch (error) {
            console.error('Load conversation error:', error);
            toast.error(error.response?.data?.message || 'Could not open conversation.');
        }
    };

    // Delete conversation
    const handleDeleteConversation = async (id) => {
        if (requestLockRef.current || loggingOut) return;

        const confirmed = window.confirm('Are you sure you want to delete this conversation?');

        if (!confirmed) return;

        try {
            await deleteConversation(id);

            setConversations((previous) => previous.filter((conversation) => conversation.id !== id));

            if (conversationId === id) {
                setConversationId(null);
                setMessages([]);
                setMessage('');
            }

            toast.success('Conversation deleted.');
        } catch (error) {
            console.error('Delete conversation error:', error);
            toast.error(error.response?.data?.message || 'Could not delete conversation.');
        }
    };

    // Start rename
    const handleStartRename = (conversation) => {
        if (requestLockRef.current || loggingOut) return;

        setEditingConversationId(conversation.id);
        setEditingTitle(conversation.title || '');
    };

    const handleCancelRename = () => {
        setEditingConversationId(null);
        setEditingTitle('');
    };

    // Save rename
    const handleSaveRename = async (id) => {
        const title = editingTitle.trim();

        if (!title) {
            toast.error('Please enter a conversation title.');
            return;
        }

        try {
            const response = await renameConversation(id, title);
            const updatedConversation = response?.conversation ?? response?.data?.conversation;

            setConversations((previous) =>
                previous.map((conversation) =>
                    conversation.id === id
                        ? {
                              ...conversation,
                              title: updatedConversation?.title ?? title,
                          }
                        : conversation
                )
            );

            setEditingConversationId(null);
            setEditingTitle('');

            toast.success('Conversation renamed.');
        } catch (error) {
            console.error('Rename conversation error:', error);
            toast.error(error.response?.data?.message || 'Could not rename conversation.');
        }
    };

    // Shared streaming function
    const runChatRequest = async (prompt, targetConversationId, userId, assistantId) => {
        requestLockRef.current = true;
        setLoading(true);

        setMessages((previous) => {
            const withoutOldAssistant = previous.filter((item) => item.id !== assistantId);

            return [
                ...withoutOldAssistant,
                {
                    id: assistantId,
                    role: 'assistant',
                    content: '',
                    created_at: new Date().toISOString(),
                    responseType: null,
                    summary: '',
                    failed: false,
                },
            ];
        });

        try {
            await streamChatMessage(
                prompt,
                targetConversationId,
                (chunk) => {
                    setMessages((previous) =>
                        previous.map((item) =>
                            item.id === assistantId
                                ? {
                                      ...item,
                                      content: item.content + chunk,
                                  }
                                : item
                        )
                    );
                },
                (data) => {
                    if (data.conversation_id) {
                        setConversationId(data.conversation_id);
                    }

                    setMessages((previous) =>
                        previous.map((item) =>
                            item.id === assistantId
                                ? {
                                      ...item,
                                      id: data.message_id ?? item.id,
                                      content: data.structured_output?.content ?? item.content,
                                      responseType: data.structured_output?.type ?? 'answer',
                                      summary: data.structured_output?.summary ?? '',
                                      failed: false,
                                  }
                                : item
                        )
                    );
                }
            );

            await loadConversations();
        } catch (error) {
            console.error('Streaming chat error:', error);

            setMessages((previous) =>
                previous.map((item) =>
                    item.id === assistantId
                        ? {
                              ...item,
                              content: '',
                              failed: true,
                              errorMessage: error.message || 'Failed to get AI response.',
                          }
                        : item
                )
            );

            toast.error(error.message || 'Failed to get AI response.');
        } finally {
            requestLockRef.current = false;
            setLoading(false);
            inputRef.current?.focus();
        }
    };

    // Send message
    const handleSend = async (e) => {
        e?.preventDefault();

        const trimmedMessage = message.trim();

        if (!trimmedMessage || requestLockRef.current || loggingOut) return;

        const assistantId = `assistant-${Date.now()}`;
        const userId = `user-${Date.now()}`;

        const sentAt = new Date().toISOString();
        const targetConversationId = conversationId;

        setMessages((previous) => [
            ...previous,
            {
                id: userId,
                role: 'user',
                content: trimmedMessage,
                created_at: sentAt,
                failed: false,
            },
        ]);

        setMessage('');
        setCopiedMessageId(null);

        await runChatRequest(trimmedMessage, targetConversationId, userId, assistantId);
    };

    // Retry failed response
    const handleRetry = async (assistantItem) => {
        if (requestLockRef.current || loggingOut) return;

        const assistantIndex = messages.findIndex((item) => item.id === assistantItem.id);

        if (assistantIndex <= 0) return;

        const previousUserMessage = messages[assistantIndex - 1];

        if (previousUserMessage?.role !== 'user') {
            toast.error('Could not find the original message.');
            return;
        }

        const newAssistantId = `assistant-retry-${Date.now()}`;

        setCopiedMessageId(null);

        await runChatRequest(previousUserMessage.content, conversationId, previousUserMessage.id, newAssistantId);
    };

    // Regenerate latest assistant response
    const handleRegenerate = async (item) => {
        if (!conversationId || requestLockRef.current || loggingOut) return;

        const previousMessage = { ...item };

        requestLockRef.current = true;
        setLoading(true);
        setRegeneratingMessageId(item.id);
        setCopiedMessageId(null);

        setMessages((previous) =>
            previous.map((messageItem) =>
                messageItem.id === item.id
                    ? {
                          ...messageItem,
                          content: '',
                          created_at: new Date().toISOString(),
                          responseType: null,
                          summary: '',
                          failed: false,
                      }
                    : messageItem
            )
        );

        try {
            await regenerateChatMessage(
                conversationId,
                (chunk) => {
                    setMessages((previous) =>
                        previous.map((messageItem) =>
                            messageItem.id === item.id
                                ? {
                                      ...messageItem,
                                      content: messageItem.content + chunk,
                                  }
                                : messageItem
                        )
                    );
                },
                (data) => {
                    setMessages((previous) =>
                        previous.map((messageItem) =>
                            messageItem.id === item.id
                                ? {
                                      ...messageItem,
                                      id: data.message_id ?? messageItem.id,
                                      content: data.structured_output?.content ?? messageItem.content,
                                      responseType: data.structured_output?.type ?? 'answer',
                                      summary: data.structured_output?.summary ?? '',
                                      failed: false,
                                  }
                                : messageItem
                        )
                    );
                }
            );

            toast.success('Response regenerated successfully.');
            await loadConversations();
        } catch (error) {
            console.error('Regenerate response error:', error);

            setMessages((previous) =>
                previous.map((messageItem) => (messageItem.id === item.id ? previousMessage : messageItem))
            );

            toast.error(error.message || 'Could not regenerate response.');
        } finally {
            requestLockRef.current = false;
            setLoading(false);
            setRegeneratingMessageId(null);
        }
    };

    const filteredConversations = conversations.filter((conversation) =>
        (conversation.title || 'New Chat').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleInputKeyDown = (event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            handleSend(event);
        }
    };

    const lastMessage = messages[messages.length - 1];

    return (
        <div className="flex h-dvh w-full overflow-hidden bg-slate-950 text-slate-100">
            {sidebarOpen && (
                <button
                    type="button"
                    aria-label="Close sidebar"
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85vw] flex-col border-r border-slate-800 bg-slate-900 transition-transform duration-300 md:static md:max-w-none md:translate-x-0 ${
                    sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 px-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600">
                            <Sparkles size={19} className="text-white" />
                        </div>

                        <div>
                            <h1 className="text-lg font-bold tracking-wide text-white">Nova AI</h1>
                            <p className="text-[10px] uppercase tracking-[2px] text-slate-500">AI Assistant</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close sidebar"
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 md:hidden"
                    >
                        <X size={19} />
                    </button>
                </div>

                <div className="shrink-0 p-4">
                    <button
                        type="button"
                        onClick={handleNewChat}
                        disabled={loading || loggingOut}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
                    >
                        <Plus size={18} />
                        New Chat
                    </button>

                    <div className="relative mt-4">
                        <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />

                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            placeholder="Search conversations..."
                            className="w-full rounded-xl border border-slate-700 bg-slate-800 py-2.5 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
                        />
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
                    <div className="mb-3 flex items-center justify-between px-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Recent Chats</p>
                        <MessageSquare size={15} className="text-slate-500" />
                    </div>

                    {historyLoading ? (
                        <div className="flex items-center justify-center py-8 text-slate-500">
                            <LoaderCircle size={20} className="animate-spin" />
                        </div>
                    ) : historyError ? (
                        <div className="px-3 py-6 text-center">
                            <AlertCircle size={24} className="mx-auto mb-2 text-red-400" />
                            <p className="text-xs text-slate-400">Could not load chat history.</p>

                            <button
                                type="button"
                                onClick={loadConversations}
                                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-xs font-medium text-blue-400 transition hover:bg-slate-700"
                            >
                                <RefreshCw size={13} />
                                Try Again
                            </button>
                        </div>
                    ) : filteredConversations.length === 0 ? (
                        <div className="px-3 py-8 text-center">
                            <MessageSquare size={25} className="mx-auto mb-2 text-slate-600" />
                            <p className="text-xs text-slate-500">
                                {searchTerm ? 'No matching conversations.' : 'No conversations yet.'}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-1">
                            {filteredConversations.map((conversation) => (
                                <div
                                    key={conversation.id}
                                    className={`group flex items-center gap-1 rounded-xl px-2 py-2 transition ${
                                        conversationId === conversation.id ? 'bg-slate-800' : 'hover:bg-slate-800/70'
                                    }`}
                                >
                                    {editingConversationId === conversation.id ? (
                                        <div className="flex min-w-0 flex-1 items-center gap-1">
                                            <input
                                                autoFocus
                                                value={editingTitle}
                                                onChange={(event) => setEditingTitle(event.target.value)}
                                                onKeyDown={(event) => {
                                                    if (event.key === 'Enter') handleSaveRename(conversation.id);
                                                    if (event.key === 'Escape') handleCancelRename();
                                                }}
                                                maxLength={100}
                                                className="min-w-0 flex-1 rounded-lg border border-blue-500 bg-slate-950 px-2 py-2 text-xs text-white outline-none"
                                            />

                                            <button
                                                type="button"
                                                onClick={() => handleSaveRename(conversation.id)}
                                                title="Save title"
                                                className="rounded-lg p-1.5 text-emerald-400 hover:bg-slate-700"
                                            >
                                                <Check size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                onClick={handleCancelRename}
                                                title="Cancel"
                                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-700"
                                            >
                                                <X size={16} />
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => handleSelectConversation(conversation.id)}
                                                disabled={loading || loggingOut}
                                                className="min-w-0 flex-1 text-left disabled:opacity-50"
                                            >
                                                <p className="truncate px-1 text-sm text-slate-300">
                                                    {conversation.title || 'New Chat'}
                                                </p>

                                                <p className="mt-1 px-1 text-[10px] text-slate-500">
                                                    {formatDate(conversation.updated_at)}
                                                </p>
                                            </button>

                                            <div className="flex shrink-0 items-center opacity-100 md:opacity-0 md:group-hover:opacity-100">
                                                <button
                                                    type="button"
                                                    onClick={() => handleStartRename(conversation)}
                                                    title="Rename conversation"
                                                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-700 hover:text-white"
                                                >
                                                    <Pencil size={14} />
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteConversation(conversation.id)}
                                                    title="Delete conversation"
                                                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-400"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="shrink-0 border-t border-slate-800 p-4">
                    <div className="flex items-center gap-3 rounded-xl bg-slate-800/70 p-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-blue-400">
                            <Bot size={20} />
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-white">Nova AI</p>
                            <p className="text-xs text-slate-500">Your AI assistant</p>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            disabled={loggingOut}
                            title="Logout"
                            className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {loggingOut ? <LoaderCircle size={17} className="animate-spin" /> : <LogOut size={17} />}
                            <span>{loggingOut ? 'Logging out...' : 'Logout'}</span>
                        </button>
                    </div>
                </div>
            </aside>

            <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-950 px-3 sm:px-4 md:px-6">
                    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Open sidebar"
                            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 md:hidden"
                        >
                            <Menu size={21} />
                        </button>

                        <div className="min-w-0">
                            <h2 className="truncate text-sm font-semibold text-white">
                                {conversationId ? 'Your Conversation' : 'New Chat'}
                            </h2>

                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-emerald-400">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                AI Assistant
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleNewChat}
                        disabled={loading || loggingOut}
                        className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-700 px-2.5 py-2 text-xs font-medium text-slate-300 transition hover:border-blue-500 hover:text-white disabled:opacity-50 sm:px-3"
                    >
                        <Plus size={15} />
                        <span className="hidden sm:inline">New Chat</span>
                    </button>
                </header>

                <section className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
                    <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-3 py-5 sm:px-5 sm:py-8 md:px-8">
                        {messages.length === 0 ? (
                            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center sm:py-12">
                                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600/15 ring-1 ring-blue-500/20">
                                    <Sparkles size={30} className="text-blue-400" />
                                </div>

                                <h2 className="text-xl font-bold text-white sm:text-2xl md:text-3xl">
                                    Hello, I'm Nova AI
                                </h2>

                                <p className="mt-3 max-w-md px-2 text-sm leading-6 text-slate-400">
                                    Your intelligent AI assistant. Ask questions, explore ideas, or get help with your
                                    work.
                                </p>

                                <div className="mt-7 grid w-full max-w-xl grid-cols-1 gap-3 sm:mt-8 sm:grid-cols-2">
                                    {[
                                        {
                                            title: 'Explain something',
                                            description: 'Understand a topic step by step.',
                                            prompt: 'Explain a technical topic step by step.',
                                        },
                                        {
                                            title: 'Write something',
                                            description: 'Create emails, content, and more.',
                                            prompt: 'Help me write a professional email.',
                                        },
                                        {
                                            title: 'Brainstorm ideas',
                                            description: 'Explore creative possibilities.',
                                            prompt: 'Help me brainstorm some creative ideas.',
                                        },
                                        {
                                            title: 'Write code',
                                            description: 'Get help with programming.',
                                            prompt: 'Help me write and understand some code.',
                                        },
                                    ].map((item) => (
                                        <button
                                            key={item.title}
                                            type="button"
                                            onClick={() => {
                                                setMessage(item.prompt);
                                                inputRef.current?.focus();
                                            }}
                                            className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-left transition hover:border-blue-500/60 hover:bg-slate-800"
                                        >
                                            <p className="text-sm font-semibold text-slate-200">{item.title}</p>
                                            <p className="mt-1 text-xs text-slate-500">{item.description}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-6 sm:space-y-7">
                                {messages.map((item, index) => (
                                    <div
                                        key={item.id ?? index}
                                        className={`flex min-w-0 gap-2 sm:gap-3 ${
                                            item.role === 'user' ? 'justify-end' : 'justify-start'
                                        }`}
                                    >
                                        {item.role !== 'user' && (
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 sm:h-9 sm:w-9">
                                                <Sparkles size={18} className="text-white" />
                                            </div>
                                        )}

                                        <div
                                            className={`min-w-0 max-w-[calc(100%-2.5rem)] rounded-2xl px-3 py-3 text-sm leading-7 wrap-words sm:max-w-[75%] sm:px-4 ${
                                                item.role === 'user'
                                                    ? 'rounded-br-md bg-blue-600 text-white'
                                                    : 'rounded-bl-md border border-slate-800 bg-slate-900 text-slate-200'
                                            }`}
                                        >
                                            {item.role === 'assistant' && (
                                                <div className="mb-3 flex flex-wrap items-center gap-2">
                                                    <span
                                                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                                                            item.responseType === 'refusal'
                                                                ? 'bg-red-500/10 text-red-400'
                                                                : item.responseType === 'clarification'
                                                                  ? 'bg-amber-500/10 text-amber-400'
                                                                  : 'bg-emerald-500/10 text-emerald-400'
                                                        }`}
                                                    >
                                                        {item.responseType
                                                            ? item.responseType.replace(/_/g, ' ')
                                                            : 'AI response'}
                                                    </span>

                                                    {item.summary && (
                                                        <span className="text-xs text-slate-500">
                                                            Structured response
                                                        </span>
                                                    )}
                                                </div>
                                            )}

                                            {item.role === 'assistant' && item.summary && (
                                                <div className="mb-3 rounded-xl border border-blue-500/20 bg-blue-500/5 px-3 py-2">
                                                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-blue-400">
                                                        Summary
                                                    </p>
                                                    <p className="text-xs leading-5 text-slate-300">{item.summary}</p>
                                                </div>
                                            )}

                                            {item.role === 'assistant' && item.failed ? (
                                                <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3">
                                                    <div className="flex items-start gap-2 text-red-400">
                                                        <AlertCircle size={17} className="mt-0.5 shrink-0" />
                                                        <div>
                                                            <p className="text-xs font-semibold">Response failed</p>
                                                            <p className="mt-1 text-xs leading-5 text-slate-400">
                                                                {item.errorMessage || 'Could not generate a response.'}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleRetry(item)}
                                                        disabled={loading || loggingOut}
                                                        className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
                                                    >
                                                        <RefreshCw size={14} />
                                                        Retry
                                                    </button>
                                                </div>
                                            ) : item.role === 'assistant' ? (
                                                <MarkdownMessage content={item.content} />
                                            ) : (
                                                <p className="whitespace-pre-wrap wrap-words">{item.content}</p>
                                            )}

                                            {loading && item.role === 'assistant' && index === messages.length - 1 && (
                                                <span className="ml-1 inline-block h-4 w-1 animate-pulse rounded-full bg-blue-400 align-middle" />
                                            )}

                                            {item.role === 'assistant' &&
                                                item.id === lastMessage?.id &&
                                                loading &&
                                                regeneratingMessageId === item.id && (
                                                    <div className="mt-3 flex items-center gap-2 text-xs text-blue-400">
                                                        <LoaderCircle size={14} className="animate-spin" />
                                                        Regenerating response...
                                                    </div>
                                                )}

                                            {item.created_at && (
                                                <p
                                                    className={`mt-2 text-[10px] leading-4 ${
                                                        item.role === 'user'
                                                            ? 'text-right text-blue-100/70'
                                                            : 'text-slate-500'
                                                    }`}
                                                >
                                                    {formatTime(item.created_at)}
                                                </p>
                                            )}

                                            {item.role === 'assistant' && item.content && !loading && !item.failed && (
                                                <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-slate-800 pt-2">
                                                    {item.id === lastMessage?.id && conversationId && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRegenerate(item)}
                                                            title="Regenerate response"
                                                            aria-label="Regenerate AI response"
                                                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-400 transition hover:bg-slate-800 hover:text-blue-400"
                                                        >
                                                            <RefreshCw size={14} />
                                                            <span>Regenerate</span>
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopyMessage(item.content, item.id)}
                                                        title="Copy response"
                                                        aria-label="Copy AI response"
                                                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-400 transition hover:bg-slate-800 hover:text-white"
                                                    >
                                                        {copiedMessageId === item.id ? (
                                                            <>
                                                                <Check size={14} className="text-emerald-400" />
                                                                <span className="text-emerald-400">Copied!</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Clipboard size={14} />
                                                                <span>Copy</span>
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        {item.role === 'user' && (
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-700 text-[10px] font-bold text-white sm:h-9 sm:w-9 sm:text-xs">
                                                You
                                            </div>
                                        )}
                                    </div>
                                ))}

                                {loading &&
                                    lastMessage?.role === 'assistant' &&
                                    lastMessage.content === '' &&
                                    regeneratingMessageId !== lastMessage.id && (
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 sm:h-9 sm:w-9">
                                                <Sparkles size={18} className="text-white" />
                                            </div>

                                            <div className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-400">
                                                <LoaderCircle size={16} className="animate-spin text-blue-400" />
                                                Nova is thinking...
                                            </div>
                                        </div>
                                    )}
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>
                </section>

                <footer className="shrink-0 border-t border-slate-800 bg-slate-950 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4 sm:py-4 md:px-8">
                    <form onSubmit={handleSend} className="mx-auto w-full max-w-4xl">
                        <div className="flex items-end gap-2 rounded-2xl border border-slate-700 bg-slate-900 p-2 transition focus-within:border-blue-500 sm:gap-3">
                            <textarea
                                ref={inputRef}
                                value={message}
                                onChange={(event) => setMessage(event.target.value)}
                                onKeyDown={handleInputKeyDown}
                                placeholder="Message Nova AI..."
                                rows={1}
                                disabled={loading || loggingOut}
                                className="max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-3 text-base text-white outline-none placeholder:text-slate-500 disabled:opacity-50 sm:px-3 sm:text-sm"
                            />

                            <button
                                type="submit"
                                disabled={!message.trim() || loading || loggingOut}
                                aria-label="Send message"
                                className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-500"
                            >
                                {loading ? <LoaderCircle size={19} className="animate-spin" /> : <Send size={18} />}
                            </button>
                        </div>

                        <p className="mt-2 text-center text-[10px] text-slate-600 sm:mt-3 sm:text-[11px]">
                            Nova AI can make mistakes. Check important information.
                        </p>
                    </form>
                </footer>
            </main>
        </div>
    );
}
