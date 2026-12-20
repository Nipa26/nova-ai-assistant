import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import remarkGfm from 'remark-gfm';

export default function MarkdownMessage({ content = '' }) {
    const [copiedCode, setCopiedCode] = useState(null);

    const handleCopyCode = async (code, index) => {
        try {
            await navigator.clipboard.writeText(code);
            setCopiedCode(index);
            toast.success('Code copied!');

            setTimeout(() => {
                setCopiedCode(null);
            }, 2000);
        } catch {
            toast.error('Failed to copy code.');
        }
    };

    return (
        <div className="markdown-message min-w-0 max-w-full text-sm leading-7 text-slate-200">
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    pre: ({ children }) => <>{children}</>,
                    code: ({ className, children, ...props }) => {
                        const match = /language-(\w+)/.exec(className || '');
                        const code = String(children).replace(/\n$/, '');

                        if (match) {
                            const language = match[1];
                            const codeIndex = `${language}-${code.slice(0, 30)}`;

                            return (
                                <div className="my-4 min-w-0 max-w-full overflow-hidden rounded-xl border border-slate-700 bg-[#0f172a]">
                                    <div className="flex items-center justify-between border-b border-slate-700 px-4 py-2">
                                        <span className="text-xs font-medium text-slate-400">{language}</span>

                                        <button
                                            type="button"
                                            onClick={() => handleCopyCode(code, codeIndex)}
                                            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-300 transition hover:bg-slate-700 hover:text-white"
                                        >
                                            {copiedCode === codeIndex ? (
                                                <>
                                                    <Check size={14} />
                                                    Copied
                                                </>
                                            ) : (
                                                <>
                                                    <Copy size={14} />
                                                    Copy code
                                                </>
                                            )}
                                        </button>
                                    </div>

                                    <SyntaxHighlighter
                                        language={language}
                                        style={oneDark}
                                        PreTag="div"
                                        wrapLongLines
                                        customStyle={{
                                            margin: 0,
                                            padding: '16px',
                                            background: '#0f172a',
                                            fontSize: '13px',
                                            lineHeight: '1.7',
                                            overflowX: 'auto',
                                        }}
                                    >
                                        {code}
                                    </SyntaxHighlighter>
                                </div>
                            );
                        }

                        return (
                            <code
                                className="rounded bg-slate-700/70 px-1.5 py-0.5 font-mono text-xs text-sky-300"
                                {...props}
                            >
                                {children}
                            </code>
                        );
                    },
                    p: ({ children }) => <p className="mb-3 whitespace-pre-wrap last:mb-0">{children}</p>,
                    h1: ({ children }) => <h1 className="mb-3 mt-5 text-xl font-bold text-white">{children}</h1>,
                    h2: ({ children }) => <h2 className="mb-3 mt-5 text-lg font-bold text-white">{children}</h2>,
                    h3: ({ children }) => <h3 className="mb-2 mt-4 text-base font-semibold text-white">{children}</h3>,
                    ul: ({ children }) => <ul className="mb-3 ml-5 list-disc space-y-1">{children}</ul>,
                    ol: ({ children }) => <ol className="mb-3 ml-5 list-decimal space-y-1">{children}</ol>,
                    li: ({ children }) => <li className="pl-1">{children}</li>,
                    blockquote: ({ children }) => (
                        <blockquote className="my-3 border-l-4 border-blue-500 pl-4 italic text-slate-400">
                            {children}
                        </blockquote>
                    ),
                    a: ({ href, children }) => (
                        <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-400 underline hover:text-blue-300"
                        >
                            {children}
                        </a>
                    ),
                    table: ({ children }) => (
                        <div className="my-4 max-w-full overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">{children}</table>
                        </div>
                    ),
                    th: ({ children }) => (
                        <th className="border border-slate-600 bg-slate-700 px-3 py-2 font-semibold text-white">
                            {children}
                        </th>
                    ),
                    td: ({ children }) => <td className="border border-slate-700 px-3 py-2">{children}</td>,
                    hr: () => <hr className="my-5 border-slate-700" />,
                }}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
}
