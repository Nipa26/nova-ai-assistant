import {
    Bot,
    Code2,
    Lightbulb,
    LoaderCircle,
    LogOut,
    Menu,
    MessageSquare,
    PenLine,
    Plus,
    Search,
    Send,
    Settings,
    Sparkles,
    UserRound,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import api, { sendChatMessage } from '../../services/api';

const suggestions = [
    {
        icon: Code2,
        title: 'Write code',
        description: 'Build, debug and understand code',
        prompt: 'Help me write and understand code.',
    },
    {
        icon: Lightbulb,
        title: 'Brainstorm ideas',
        description: 'Explore creative ideas and solutions',
        prompt: 'Help me brainstorm some creative ideas.',
    },
    {
        icon: PenLine,
        title: 'Write something',
        description: 'Create emails, articles and content',
        prompt: 'Help me write professional content.',
    },
];

export default function Dashboard() {
    const navigate = useNavigate();
    const messagesEndRef = useRef(null);

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [message, setMessage] = useState('');
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);

    const user = JSON.parse(localStorage.getItem('nova_user') || '{}');

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: 'smooth',
        });
    }, [messages, loading]);

    const handleLogout = async () => {
        try {
            await api.post('/logout');
            toast.success('Logged out successfully!');
        } catch (error) {
            toast.error('Logout request failed. Please try again.');
            return;
        }

        localStorage.removeItem('nova_token');
        localStorage.removeItem('nova_user');
        navigate('/login');
    };

    const handleNewChat = () => {
        if (loading) return;

        setMessages([]);
        setMessage('');
        setSidebarOpen(false);
    };

    const handleSend = async (e) => {
        e.preventDefault();

        const userMessage = message.trim();

        if (!userMessage || loading) return;

        const conversation = [
            ...messages,
            {
                role: 'user',
                content: userMessage,
            },
        ].slice(-30);

        setMessage('');

        setMessages(conversation);
        setLoading(true);

        try {
            const response = await sendChatMessage(conversation);

            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    content: response.message,
                },
            ]);
        } catch (error) {
            const errorMessage = error.response?.data?.message || 'Something went wrong. Please try again.';

            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend(e);
        }
    };

    return (
        <div className="flex h-screen overflow-hidden bg-[#080b16] text-white">
            {sidebarOpen && (
                <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setSidebarOpen(false)} />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-white/10 bg-[#0d1220] transition-transform duration-300 lg:static ${
                    sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                }`}
            >
                <div className="flex h-20 items-center justify-between border-b border-white/10 px-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-violet-500 to-purple-700">
                            <Bot size={23} />
                        </div>

                        <span className="text-xl font-bold">
                            Nova<span className="text-violet-400">AI</span>
                        </span>
                    </div>

                    <button onClick={() => setSidebarOpen(false)} className="text-gray-400 hover:text-white lg:hidden">
                        <X size={21} />
                    </button>
                </div>

                <div className="p-4">
                    <button
                        onClick={handleNewChat}
                        className="flex w-full items-center gap-3 rounded-xl bg-violet-600 px-4 py-3 font-semibold text-white transition hover:bg-violet-500"
                    >
                        <Plus size={20} />
                        New Chat
                    </button>

                    <div className="mt-5">
                        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                            Workspace
                        </p>

                        <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-gray-300 transition hover:bg-white/5">
                            <Search size={19} />
                            Search Chats
                        </button>

                        <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-gray-300 transition hover:bg-white/5">
                            <MessageSquare size={19} />
                            Chat History
                        </button>
                    </div>

                    <div className="mt-8">
                        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                            Recent Chats
                        </p>

                        <p className="px-3 py-3 text-sm text-gray-500">No saved conversations yet</p>
                    </div>
                </div>

                <div className="mt-auto border-t border-white/10 p-4">
                    <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-gray-300 transition hover:bg-white/5">
                        <Settings size={19} />
                        Settings
                    </button>

                    <div className="mt-3 flex items-center gap-3 rounded-xl bg-white/5 p-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-600">
                            <UserRound size={20} />
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{user.name || 'Nova User'}</p>

                            <p className="truncate text-xs text-gray-500">{user.email || 'user@example.com'}</p>
                        </div>

                        <button
                            onClick={handleLogout}
                            title="Logout"
                            className="text-gray-400 transition hover:text-red-400"
                        >
                            <LogOut size={19} />
                        </button>
                    </div>
                </div>
            </aside>

            <main className="flex min-w-0 flex-1 flex-col">
                <header className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-4 sm:px-7">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="text-gray-400 hover:text-white lg:hidden"
                        >
                            <Menu size={23} />
                        </button>

                        <div>
                            <h2 className="font-semibold text-white">AI Assistant</h2>

                            <p className="text-xs text-gray-500">Your intelligent workspace</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-2">
                        <span className="h-2 w-2 rounded-full bg-violet-400" />
                        <span className="text-xs font-medium text-violet-300">Nova AI</span>
                    </div>
                </header>

                <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
                    {messages.length === 0 ? (
                        <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8">
                            <div className="w-full max-w-3xl">
                                <div className="mb-10 text-center">
                                    <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-violet-500 to-purple-700 shadow-xl shadow-purple-600/20">
                                        <Sparkles size={32} />
                                    </div>

                                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                                        Hello, {user.name?.split(' ')[0] || 'there'}!
                                    </h1>

                                    <p className="mt-3 text-base text-gray-400 sm:text-lg">
                                        What would you like to explore today?
                                    </p>
                                </div>

                                <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    {suggestions.map((item) => {
                                        const Icon = item.icon;

                                        return (
                                            <button
                                                key={item.title}
                                                onClick={() => setMessage(item.prompt)}
                                                className="group rounded-2xl border border-white/10 bg-[#111626] p-4 text-left transition hover:border-violet-500/50 hover:bg-[#171d30]"
                                            >
                                                <Icon
                                                    size={22}
                                                    className="mb-4 text-violet-400 transition group-hover:scale-110"
                                                />

                                                <h3 className="text-sm font-semibold text-white">{item.title}</h3>

                                                <p className="mt-2 text-xs leading-relaxed text-gray-500">
                                                    {item.description}
                                                </p>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-8">
                            <div className="space-y-6">
                                {messages.map((item, index) => (
                                    <div
                                        key={index}
                                        className={`flex gap-3 ${
                                            item.role === 'user' ? 'justify-end' : 'justify-start'
                                        }`}
                                    >
                                        {item.role === 'assistant' && (
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600">
                                                <Bot size={20} />
                                            </div>
                                        )}

                                        <div
                                            className={`max-w-[85%] whitespace-pre-wrap wrap-words rounded-2xl px-4 py-3 text-sm leading-7 sm:max-w-[75%] ${
                                                item.role === 'user'
                                                    ? 'rounded-br-sm bg-violet-600 text-white'
                                                    : 'rounded-bl-sm border border-white/10 bg-[#111626] text-gray-200'
                                            }`}
                                        >
                                            {item.content}
                                        </div>

                                        {item.role === 'user' && (
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#252b40]">
                                                <UserRound size={19} />
                                            </div>
                                        )}
                                    </div>
                                ))}

                                {loading && (
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600">
                                            <Bot size={20} />
                                        </div>

                                        <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#111626] px-4 py-3">
                                            <LoaderCircle size={17} className="animate-spin text-violet-400" />

                                            <span className="text-sm text-gray-400">Nova AI is thinking...</span>
                                        </div>
                                    </div>
                                )}

                                <div ref={messagesEndRef} />
                            </div>
                        </div>
                    )}

                    <div className="sticky bottom-0 bg-[#080b16] px-4 pb-5 pt-3 sm:px-8">
                        <div className="mx-auto w-full max-w-3xl">
                            <form
                                onSubmit={handleSend}
                                className="rounded-2xl border border-white/10 bg-[#111626] p-3 shadow-xl transition focus-within:border-violet-500/60"
                            >
                                <textarea
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Message Nova AI..."
                                    rows={3}
                                    disabled={loading}
                                    className="w-full resize-none bg-transparent px-3 py-2 text-sm text-white outline-none placeholder:text-gray-500 disabled:opacity-60"
                                />

                                <div className="flex items-center justify-between px-2 pb-1">
                                    <p className="text-xs text-gray-600">Nova AI Assistant</p>

                                    <button
                                        type="submit"
                                        disabled={!message.trim() || loading}
                                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        {loading ? (
                                            <LoaderCircle size={18} className="animate-spin" />
                                        ) : (
                                            <Send size={18} />
                                        )}
                                    </button>
                                </div>
                            </form>

                            <p className="mt-4 text-center text-xs text-gray-600">
                                Nova AI can make mistakes. Verify important information.
                            </p>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
