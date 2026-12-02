import {
    Bot,
    Code2,
    Lightbulb,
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
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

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

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [message, setMessage] = useState('');

    const user = JSON.parse(localStorage.getItem('nova_user') || '{}');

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

    const handleSend = (e) => {
        e.preventDefault();

        if (!message.trim()) return;

        toast('AI chat will be available after OpenAI integration.', {
            icon: '✨',
        });

        setMessage('');
    };

    return (
        <div className="h-screen overflow-hidden bg-[#080b16] text-white flex">
            {sidebarOpen && (
                <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setSidebarOpen(false)} />
            )}

            <aside
                className={`fixed lg:static inset-y-0 left-0 z-40 w-72 bg-[#0d1220] border-r border-white/10 flex flex-col transition-transform duration-300 ${
                    sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                }`}
            >
                <div className="h-20 px-5 flex items-center justify-between border-b border-white/10">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-linear-to-br from-violet-500 to-purple-700 flex items-center justify-center">
                            <Bot size={23} />
                        </div>

                        <span className="text-xl font-bold">
                            Nova<span className="text-violet-400">AI</span>
                        </span>
                    </div>

                    <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-400 hover:text-white">
                        <X size={21} />
                    </button>
                </div>

                <div className="p-4">
                    <button
                        onClick={() => setMessage('')}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold transition"
                    >
                        <Plus size={20} />
                        New Chat
                    </button>

                    <div className="mt-5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 px-3 mb-3">
                            Workspace
                        </p>

                        <button className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-gray-300 hover:bg-white/5 transition">
                            <Search size={19} />
                            Search Chats
                        </button>

                        <button className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-gray-300 hover:bg-white/5 transition">
                            <MessageSquare size={19} />
                            Chat History
                        </button>
                    </div>

                    <div className="mt-8">
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 px-3 mb-3">
                            Recent Chats
                        </p>

                        <p className="px-3 py-3 text-sm text-gray-500">No conversations yet</p>
                    </div>
                </div>

                <div className="mt-auto p-4 border-t border-white/10">
                    <button className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-gray-300 hover:bg-white/5 transition">
                        <Settings size={19} />
                        Settings
                    </button>

                    <div className="mt-3 flex items-center gap-3 p-3 rounded-xl bg-white/5">
                        <div className="w-10 h-10 rounded-full bg-violet-600 flex items-center justify-center shrink-0">
                            <UserRound size={20} />
                        </div>

                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold truncate">{user.name || 'Nova User'}</p>
                            <p className="text-xs text-gray-500 truncate">{user.email || 'user@example.com'}</p>
                        </div>

                        <button
                            onClick={handleLogout}
                            title="Logout"
                            className="text-gray-400 hover:text-red-400 transition"
                        >
                            <LogOut size={19} />
                        </button>
                    </div>
                </div>
            </aside>

            <main className="flex-1 min-w-0 flex flex-col">
                <header className="h-20 shrink-0 border-b border-white/10 flex items-center justify-between px-4 sm:px-7">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden text-gray-400 hover:text-white"
                        >
                            <Menu size={23} />
                        </button>

                        <div>
                            <h2 className="font-semibold text-white">AI Assistant</h2>
                            <p className="text-xs text-gray-500">Your intelligent workspace</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-violet-500/10 border border-violet-500/20">
                        <span className="w-2 h-2 rounded-full bg-violet-400" />
                        <span className="text-xs font-medium text-violet-300">Nova AI</span>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto flex flex-col items-center px-4 py-10 sm:px-8">
                    <div className="w-full max-w-3xl my-auto">
                        <div className="text-center mb-10">
                            <div className="w-16 h-16 mx-auto rounded-2xl bg-linear-to-br from-violet-500 to-purple-700 flex items-center justify-center shadow-xl shadow-purple-600/20 mb-6">
                                <Sparkles size={32} />
                            </div>

                            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                                Hello, {user.name?.split(' ')[0] || 'there'}!
                            </h1>

                            <p className="text-gray-400 mt-3 text-base sm:text-lg">
                                What would you like to explore today?
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
                            {suggestions.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <button
                                        key={item.title}
                                        onClick={() => setMessage(item.prompt)}
                                        className="text-left p-4 rounded-2xl bg-[#111626] border border-white/10 hover:border-violet-500/50 hover:bg-[#171d30] transition group"
                                    >
                                        <Icon
                                            size={22}
                                            className="text-violet-400 mb-4 group-hover:scale-110 transition"
                                        />

                                        <h3 className="font-semibold text-sm text-white">{item.title}</h3>

                                        <p className="text-xs text-gray-500 mt-2 leading-relaxed">{item.description}</p>
                                    </button>
                                );
                            })}
                        </div>

                        <form
                            onSubmit={handleSend}
                            className="bg-[#111626] border border-white/10 rounded-2xl p-3 focus-within:border-violet-500/60 transition shadow-xl"
                        >
                            <textarea
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Message Nova AI..."
                                rows={3}
                                className="w-full resize-none bg-transparent outline-none text-white placeholder:text-gray-500 px-3 py-2 text-sm"
                            />

                            <div className="flex items-center justify-between px-2 pb-1">
                                <p className="text-xs text-gray-600">Nova AI Assistant</p>

                                <button
                                    type="submit"
                                    disabled={!message.trim()}
                                    className="w-10 h-10 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition"
                                >
                                    <Send size={18} />
                                </button>
                            </div>
                        </form>

                        <p className="text-center text-xs text-gray-600 mt-5">
                            Nova AI can make mistakes. Verify important information.
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
}
