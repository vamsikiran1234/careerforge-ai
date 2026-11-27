import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Send,
  Minimize2,
  Maximize2,
  Plus,
  User,
  Bot,
  Copy,
  Check,
  ArrowRight,
  History,
  MessageSquare,
  Compass,
  Target,
  BookOpen,
  Users,
  Calendar,
  LayoutDashboard,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useChatStore } from '@/store/chat';
import { useAuthStore } from '@/store/auth';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { cn } from '@/utils';

interface ContextConfig {
  badge: string;
  subtitle: string;
  prompts: Array<{ icon: string; label: string; prompt: string }>;
}

const CONTEXT_BY_ROUTE: Array<{ match: RegExp; config: ContextConfig }> = [
  {
    match: /^\/app\/career/,
    config: {
      badge: 'Career Trajectory Copilot',
      subtitle: 'Tailored to your active goal, milestones & skill gaps',
      prompts: [
        {
          icon: '🧭',
          label: 'Analyze My Progress',
          prompt: 'Review my progress, priority skill gaps, and tell me what I should focus on next.',
        },
        {
          icon: '☕',
          label: 'Java Full-Stack Projects',
          prompt: 'I want project ideas on Java Full Stack with Spring Boot and React that have less implementation complexity but high real-world impact.',
        },
        {
          icon: '📅',
          label: '30-Day Execution Plan',
          prompt: 'Break my current target role down into an actionable 30-day sprint plan with weekly deliverables.',
        },
        {
          icon: '✨',
          label: 'About CareerForge AI',
          prompt: 'What is CareerForge AI and how do I use its features?',
        },
      ],
    },
  },
  {
    match: /^\/app\/mentors|^\/app\/sessions|^\/app\/messages/,
    config: {
      badge: 'Mentorship & Interview Copilot',
      subtitle: 'Get ready for 1-on-1 sessions, mock interviews & critiques',
      prompts: [
        {
          icon: '🤝',
          label: 'How to Book a Mentor',
          prompt: 'How do I find and book a 1-on-1 session with a mentor on CareerForge AI?',
        },
        {
          icon: '🎯',
          label: 'Mock Interview Prep',
          prompt: 'What are the most critical system design and algorithm topics to prepare for my upcoming mentor mock interview?',
        },
        {
          icon: '📝',
          label: 'Questions for My Mentor',
          prompt: 'Suggest 5 high-impact questions I should ask my mentor during a portfolio and architecture review.',
        },
        {
          icon: '🎓',
          label: 'Become a Mentor',
          prompt: 'How do I apply to become a mentor on CareerForge AI?',
        },
      ],
    },
  },
  {
    match: /^\/app\/quiz/,
    config: {
      badge: 'Assessment & Readiness Copilot',
      subtitle: 'Turn your quiz diagnostics into a focused study plan',
      prompts: [
        {
          icon: '🧠',
          label: 'How Quiz Works',
          prompt: 'How does the 5-stage adaptive Career Quiz work and how are results calculated?',
        },
        {
          icon: '🧭',
          label: 'My Next Best Action',
          prompt: 'Review my progress and latest quiz score, and tell me what I should focus on next.',
        },
        {
          icon: '🚀',
          label: 'AI Engineer Roadmap',
          prompt: 'Can you give me a comprehensive 5-phase career roadmap to become an AI Engineer as a fresher?',
        },
        {
          icon: '⚡',
          label: 'Production RAG Architecture',
          prompt: 'Explain the 5-stage production RAG architecture with vector databases, hybrid search, and cross-encoder reranking.',
        },
      ],
    },
  },
];

const DEFAULT_CONTEXT: ContextConfig = {
  badge: 'CareerForge AI Copilot',
  subtitle: 'Context-aware career strategist, code mentor & platform guide',
  prompts: [
    {
      icon: '🧭',
      label: 'My Progress & Next Steps',
      prompt: 'Review my progress, skill gaps, and tell me what I should focus on next.',
    },
    {
      icon: '✨',
      label: 'About CareerForge AI',
      prompt: 'What is CareerForge AI and how do I use its features like mentorship, career quizzes, and trajectory?',
    },
    {
      icon: '☕',
      label: 'Java Full-Stack Projects',
      prompt: 'I want project ideas on Java Full Stack with Spring Boot and React that have less implementation complexity but high real-world impact.',
    },
    {
      icon: '🚀',
      label: 'AI Engineer Roadmap',
      prompt: 'Can you give me a comprehensive 5-phase career roadmap to become an AI Engineer as a fresher?',
    },
  ],
};

const QUICK_ROUTES = [
  { label: 'Dashboard', path: '/app/dashboard', icon: LayoutDashboard },
  { label: 'Quiz', path: '/app/quiz', icon: BookOpen },
  { label: 'Trajectory', path: '/app/career', icon: Target },
  { label: 'Mentors', path: '/app/mentors', icon: Users },
  { label: 'Sessions', path: '/app/sessions', icon: Calendar },
];

export const FloatingAIChat: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const location = useLocation();
  const navigate = useNavigate();

  const routeContext = useMemo(() => {
    const found = CONTEXT_BY_ROUTE.find((entry) => entry.match.test(location.pathname));
    return found ? found.config : DEFAULT_CONTEXT;
  }, [location.pathname]);

  const { user } = useAuthStore();
  const {
    currentSession,
    sessions,
    isLoading,
    isTyping,
    sendMessage,
    createNewSession,
    loadSessions,
    loadSession,
  } = useChatStore();

  // Listen for custom trigger events from top navbar or anywhere in the app
  useEffect(() => {
    const handleOpenChat = () => setIsOpen(true);
    const handleToggleChat = () => setIsOpen((prev) => !prev);

    window.addEventListener('open-ai-chat', handleOpenChat);
    window.addEventListener('toggle-ai-chat', handleToggleChat);

    return () => {
      window.removeEventListener('open-ai-chat', handleOpenChat);
      window.removeEventListener('toggle-ai-chat', handleToggleChat);
    };
  }, []);

  // Load chat sessions on mount only if not already loaded, and select the latest session
  useEffect(() => {
    const state = useChatStore.getState();
    if (state.sessions.length > 0) {
      if (!state.currentSession) {
        state.loadSession(state.sessions[0].id);
      }
      return;
    }

    loadSessions().then(() => {
      const updated = useChatStore.getState();
      if (!updated.currentSession && updated.sessions.length > 0) {
        updated.loadSession(updated.sessions[0].id);
      }
    });
  }, [loadSessions]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [currentSession?.messages, isTyping, isOpen]);

  // Focus textarea when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 150);
    }
  }, [isOpen]);

  const handleSend = async (text?: string) => {
    const message = (text || inputMessage).trim();
    if (!message || isTyping) return;

    if (!text) {
      setInputMessage('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }

    try {
      if (!currentSession) {
        await createNewSession(message);
      } else {
        await sendMessage(message);
      }
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  const handleNewChat = async () => {
    await createNewSession();
    setShowHistory(false);
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputMessage(e.target.value);
    const target = e.target;
    target.style.height = 'auto';
    target.style.height = `${Math.min(target.scrollHeight, 120)}px`;
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const messages = currentSession?.messages || [];

  return (
    <>
      {/* Floating Copilot Drawer */}
      {isOpen && (
        <div
          className={cn(
            'fixed z-50 flex flex-col bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xl rounded-2xl overflow-hidden transition-all duration-300 ease-out',
            isExpanded
              ? 'bottom-20 right-4 sm:right-6 w-[calc(100vw-2rem)] sm:w-[680px] h-[calc(100vh-7rem)] max-h-[800px]'
              : 'bottom-20 right-4 sm:right-6 w-[calc(100vw-2rem)] sm:w-[420px] h-[590px] max-h-[calc(100vh-7rem)]'
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-indigo-950 via-purple-900 to-indigo-950 text-white border-b border-purple-800/50">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center shadow-lg shadow-purple-500/30 flex-shrink-0">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold leading-none flex items-center gap-1.5 truncate">
                  <span>{routeContext.badge}</span>
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" title="Online" />
                </h3>
                <p className="text-[11px] text-purple-200/80 mt-0.5 truncate">
                  {routeContext.subtitle}
                </p>
              </div>
            </div>

            {/* Header Controls */}
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                onClick={() => setShowHistory(!showHistory)}
                className={cn(
                  'p-1.5 rounded-lg text-purple-200 hover:text-white hover:bg-white/10 transition-colors',
                  showHistory && 'bg-white/20 text-white'
                )}
                title="View Chat History"
              >
                <History className="w-4 h-4" />
              </button>
              <button
                onClick={handleNewChat}
                className="p-1.5 rounded-lg text-purple-200 hover:text-white hover:bg-white/10 transition-colors"
                title="New Conversation"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 rounded-lg text-purple-200 hover:text-white hover:bg-white/10 transition-colors hidden sm:inline-flex"
                title={isExpanded ? 'Restore size' : 'Expand'}
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-purple-200 hover:text-white hover:bg-white/10 transition-colors"
                title="Minimize"
              >
                <Minimize2 className="w-4 h-4 sm:hidden" />
                <span className="hidden sm:inline text-xs font-bold px-1">✕</span>
              </button>
            </div>
          </div>

          {/* Chat History Dropdown */}
          {showHistory && (
            <div className="bg-indigo-950/95 text-white border-b border-purple-800 p-3 max-h-56 overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-purple-700">
              <div className="flex items-center justify-between text-[11px] font-semibold text-purple-300 uppercase tracking-wider px-1 mb-1">
                <span>Recent Conversations ({sessions.length})</span>
                <button
                  onClick={() => {
                    handleNewChat();
                    setShowHistory(false);
                  }}
                  className="flex items-center gap-1 text-purple-200 hover:text-white"
                >
                  <Plus className="w-3 h-3" />
                  <span>New</span>
                </button>
              </div>
              {sessions.length === 0 ? (
                <p className="text-xs text-purple-400 py-2 text-center">No previous conversations</p>
              ) : (
                sessions.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      loadSession(s.id);
                      setShowHistory(false);
                    }}
                    className={cn(
                      'w-full text-left px-2.5 py-1.5 rounded-lg text-xs truncate flex items-center gap-2 transition-colors',
                      currentSession?.id === s.id
                        ? 'bg-purple-800 text-white font-medium'
                        : 'text-purple-200 hover:bg-purple-900/60'
                    )}
                  >
                    <MessageSquare className="w-3.5 h-3.5 flex-shrink-0 text-purple-400" />
                    <span className="truncate">{s.title || 'Untitled Session'}</span>
                  </button>
                ))
              )}
            </div>
          )}

          {/* Active Session & Quick Navigation Bar */}
          <div className="flex items-center justify-between px-3.5 py-1.5 bg-purple-50/90 dark:bg-gray-800/90 border-b border-gray-200/70 dark:border-gray-800 text-[11px] text-gray-600 dark:text-gray-400">
            <span className="truncate font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-500 flex-shrink-0" />
              <span className="truncate">{currentSession?.title || 'New Copilot Session'}</span>
            </span>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="text-purple-600 dark:text-purple-400 hover:underline flex-shrink-0 font-medium ml-2"
            >
              {showHistory ? 'Hide history' : 'Switch chat'}
            </button>
          </div>

          {/* Messages Container */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50/60 dark:bg-gray-900/70 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-3 py-4 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600/15 to-purple-600/20 dark:from-blue-500/20 dark:to-purple-500/25 border border-purple-500/20 flex items-center justify-center">
                  <Compass className="w-7 h-7 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-gray-900 dark:text-white">
                    Hi {user?.name?.split(' ')[0] || 'there'}! I&apos;m your CareerForge Copilot
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-xs mx-auto leading-relaxed">
                    I understand your active goals, quiz scores, and this platform. Ask me anything about your career or how to use CareerForge AI.
                  </p>
                </div>

                {/* Page-Aware Smart Prompts */}
                <div className="w-full grid grid-cols-1 gap-2 pt-1">
                  {routeContext.prompts.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSend(item.prompt)}
                      className="flex items-center justify-between text-left px-3.5 py-2.5 rounded-xl bg-white dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700/80 hover:border-purple-400 dark:hover:border-purple-500/60 hover:shadow-md transition-all group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-base flex-shrink-0">{item.icon}</span>
                        <span className="text-xs font-medium text-gray-700 dark:text-gray-200 group-hover:text-purple-600 dark:group-hover:text-purple-300 truncate">
                          {item.label}
                        </span>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-purple-500 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                    </button>
                  ))}
                </div>

                {/* Quick In-App Navigation Pills */}
                <div className="w-full pt-2 border-t border-gray-200/70 dark:border-gray-800">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
                    Quick Jump
                  </p>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {QUICK_ROUTES.map((route) => {
                      const Icon = route.icon;
                      const isActive = location.pathname.startsWith(route.path);
                      return (
                        <button
                          key={route.path}
                          onClick={() => navigate(route.path)}
                          className={cn(
                            'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors',
                            isActive
                              ? 'bg-purple-600 text-white border-purple-600'
                              : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-purple-400'
                          )}
                        >
                          <Icon className="w-3 h-3" />
                          <span>{route.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        'flex gap-2.5 max-w-full',
                        isUser ? 'justify-end' : 'justify-start'
                      )}
                    >
                      {!isUser && (
                        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                          <Bot className="w-3.5 h-3.5 text-white" />
                        </div>
                      )}

                      <div
                        className={cn(
                          'group relative rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm max-w-[85%] break-words',
                          isUser
                            ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-tr-sm shadow-sm'
                            : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 border border-gray-200 dark:border-gray-700/80 rounded-tl-sm shadow-sm'
                        )}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        ) : (
                          <div className="prose prose-sm dark:prose-invert max-w-none prose-p:leading-relaxed prose-pre:p-0 prose-pre:bg-transparent prose-headings:text-sm prose-headings:font-bold prose-headings:mt-2 prose-headings:mb-1">
                            <ReactMarkdown
                              components={{
                                code({ inline, className, children, ...props }: any) {
                                  if (!inline) {
                                    return (
                                      <CodeBlock className={className}>
                                        {String(children).replace(/\n$/, '')}
                                      </CodeBlock>
                                    );
                                  }
                                  return (
                                    <code
                                      className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-purple-600 dark:text-purple-300 font-mono text-xs"
                                      {...props}
                                    >
                                      {children}
                                    </code>
                                  );
                                },
                              }}
                            >
                              {msg.content}
                            </ReactMarkdown>
                          </div>
                        )}

                        {!isUser && (
                          <button
                            onClick={() => copyToClipboard(msg.content, msg.id)}
                            className="absolute -bottom-2 -right-2 opacity-0 group-hover:opacity-100 p-1 rounded-md bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 shadow-sm text-gray-500 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 transition-all"
                            title="Copy response"
                          >
                            {copiedId === msg.id ? (
                              <Check className="w-3 h-3 text-emerald-500" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        )}
                      </div>

                      {isUser && (
                        <div className="w-7 h-7 rounded-lg bg-gray-200 dark:bg-gray-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <User className="w-3.5 h-3.5 text-gray-600 dark:text-gray-300" />
                        </div>
                      )}
                    </div>
                  );
                })}

                {isTyping && (
                  <div className="flex gap-2.5 justify-start">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                      <Bot className="w-3.5 h-3.5 text-white" />
                    </div>
                    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700/80 rounded-2xl rounded-tl-sm px-4 py-2.5 shadow-sm flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" />
                      </div>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        Thinking with your CareerForge context...
                      </span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Input Box */}
          <div className="p-3 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
            <div className="flex items-end gap-2 bg-gray-50 dark:bg-gray-800/90 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-purple-500/40 focus-within:border-purple-500 transition-all">
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputMessage}
                onChange={handleTextareaInput}
                onKeyDown={handleKeyDown}
                placeholder="Ask about your career, skills, code, or this app..."
                className="flex-1 bg-transparent text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none resize-none max-h-28 py-0.5"
                disabled={isLoading || isTyping}
              />
              <button
                onClick={() => handleSend()}
                disabled={!inputMessage.trim() || isLoading || isTyping}
                className={cn(
                  'p-2 rounded-lg transition-all flex-shrink-0',
                  inputMessage.trim() && !isTyping
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md hover:shadow-lg hover:scale-105'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                )}
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between mt-1.5 px-1">
              <span className="text-[10px] text-gray-400 dark:text-gray-500">
                Enter to send · Shift+Enter for new line
              </span>
              <span className="text-[10px] text-purple-600 dark:text-purple-400 font-medium">
                Context-Aware Copilot
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button (FAB) */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'fixed bottom-5 right-5 z-50 group flex items-center gap-2 rounded-full p-3.5 shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95',
          isOpen
            ? 'bg-gray-900 dark:bg-gray-800 text-white border border-gray-700 shadow-purple-900/30'
            : 'bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 text-white shadow-purple-600/40 hover:shadow-purple-600/60'
        )}
        title={isOpen ? 'Close CareerForge AI Copilot' : 'Ask CareerForge AI Copilot'}
      >
        <div className="relative flex items-center justify-center">
          {!isOpen && (
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
            </span>
          )}
          <Sparkles className="w-5 h-5 transition-transform group-hover:rotate-12" />
        </div>
        {!isOpen && (
          <span className="text-xs font-bold tracking-wide pr-1 hidden sm:inline">
            AI Copilot
          </span>
        )}
      </button>
    </>
  );
};
