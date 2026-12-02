import { Bot, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

export default function Auth() {
    const [isLogin, setIsLogin] = useState(true);
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        toast.success(isLogin ? 'Login UI is working!' : 'Register UI is working!');
    };

    return (
        <div className="min-h-screen bg-[#080b16] flex items-center justify-center px-4 py-10">
            <div className="w-full max-w-md">
                <Link to="/" className="flex items-center justify-center gap-3 mb-8">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center shadow-lg shadow-purple-500/20">
                        <Bot size={27} className="text-white" />
                    </div>
                    <span className="text-2xl font-bold text-white">
                        Nova<span className="text-violet-400">AI</span>
                    </span>
                </Link>

                <div className="bg-[#111626] border border-white/10 rounded-3xl p-7 sm:p-9 shadow-2xl">
                    <div className="text-center mb-8">
                        <h1 className="text-3xl font-bold text-white">
                            {isLogin ? 'Welcome back' : 'Create your account'}
                        </h1>
                        <p className="text-gray-400 mt-2 text-sm">
                            {isLogin
                                ? 'Sign in to continue your AI conversations'
                                : 'Join Nova AI and explore something amazing'}
                        </p>
                    </div>

                    <div className="grid grid-cols-2 bg-[#080d1b] rounded-xl p-1 mb-7">
                        <button
                            type="button"
                            onClick={() => setIsLogin(true)}
                            className={`py-3 rounded-lg text-sm font-semibold transition ${
                                isLogin ? 'bg-violet-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'
                            }`}
                        >
                            Login
                        </button>

                        <button
                            type="button"
                            onClick={() => setIsLogin(false)}
                            className={`py-3 rounded-lg text-sm font-semibold transition ${
                                !isLogin ? 'bg-violet-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'
                            }`}
                        >
                            Register
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {!isLogin && (
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Full Name</label>
                                <div className="relative">
                                    <UserRound
                                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                                        size={19}
                                    />
                                    <input
                                        type="text"
                                        placeholder="Enter your name"
                                        required
                                        className="w-full bg-[#080d1b] border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder:text-gray-600 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition"
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Email Address</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={19} />
                                <input
                                    type="email"
                                    placeholder="you@example.com"
                                    required
                                    className="w-full bg-[#080d1b] border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder:text-gray-600 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
                            <div className="relative">
                                <LockKeyhole
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                                    size={19}
                                />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="Enter your password"
                                    required
                                    minLength={8}
                                    className="w-full bg-[#080d1b] border border-white/10 rounded-xl py-3.5 pl-12 pr-12 text-white placeholder:text-gray-600 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                                >
                                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                                </button>
                            </div>
                        </div>

                        {isLogin && (
                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    className="text-sm text-violet-400 hover:text-violet-300 transition"
                                >
                                    Forgot password?
                                </button>
                            </div>
                        )}

                        <button
                            type="submit"
                            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold shadow-lg shadow-violet-600/20 transition duration-200"
                        >
                            {isLogin ? 'Sign In' : 'Create Account'}
                        </button>
                    </form>

                    <p className="text-center text-sm text-gray-500 mt-7">
                        {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
                        <button
                            onClick={() => setIsLogin(!isLogin)}
                            className="text-violet-400 hover:text-violet-300 font-semibold"
                        >
                            {isLogin ? 'Sign up' : 'Sign in'}
                        </button>
                    </p>
                </div>

                <p className="text-center text-xs text-gray-600 mt-7">© 2026 Nova AI Assistant. All rights reserved.</p>
            </div>
        </div>
    );
}
