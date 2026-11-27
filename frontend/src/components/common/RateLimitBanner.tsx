import React, { useEffect } from 'react';
import { ShieldAlert, Clock, RefreshCw, X, Info } from 'lucide-react';
import { useRateLimitStore } from '@/store/rateLimit';

const RATE_LIMIT_EXPLANATIONS: Record<string, { title: string; reason: string }> = {
  AI_RATE_LIMITED: {
    title: 'AI Service Cooldown Active',
    reason:
      'You have reached the short-term limit for AI-powered requests. Because AI generation uses dedicated compute, requests are temporarily paused.',
  },
  CHAT_RATE_LIMITED: {
    title: 'Chat Message Limit Reached',
    reason:
      'You are sending chat messages very quickly. To keep CareerForge AI responsive for everyone, messaging is paused briefly.',
  },
  QUIZ_RATE_LIMITED: {
    title: 'Quiz Request Limit Reached',
    reason:
      'Too many quiz actions were submitted in a short window. Take a short breather before continuing your assessment.',
  },
  MENTOR_RATE_LIMITED: {
    title: 'Mentor Search Cooldown',
    reason:
      'Too many mentor search requests were sent in a short period. Search will resume automatically once the timer ends.',
  },
  AUTH_RATE_LIMITED: {
    title: 'Too Many Login Attempts',
    reason:
      'For your account security, authentication requests are temporarily paused after multiple rapid attempts.',
  },
  RATE_LIMITED: {
    title: 'Too Many Requests (HTTP 429)',
    reason:
      'The application has temporarily paused requests because too many API calls were made in a short time. Everything will work normally again once the cooldown finishes.',
  },
};

function formatCountdown(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  if (mins > 0) {
    return `${mins}m ${rem.toString().padStart(2, '0')}s`;
  }
  return `${rem}s`;
}

export const RateLimitBanner: React.FC = () => {
  const {
    isRateLimited,
    message,
    retryAfter,
    initialRetryAfter,
    errorCode,
    dismissed,
    tick,
    dismiss,
    clear,
  } = useRateLimitStore();

  useEffect(() => {
    if (!isRateLimited) return;
    const interval = setInterval(() => {
      tick();
    }, 1000);
    return () => clearInterval(interval);
  }, [isRateLimited, tick]);

  if (!isRateLimited || dismissed) {
    return null;
  }

  const info = RATE_LIMIT_EXPLANATIONS[errorCode] || RATE_LIMIT_EXPLANATIONS.RATE_LIMITED;
  const progressPercent =
    initialRetryAfter > 0
      ? Math.max(0, Math.min(100, ((initialRetryAfter - retryAfter) / initialRetryAfter) * 100))
      : 0;

  const handleRetry = () => {
    clear();
    window.location.reload();
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-xl animate-in fade-in slide-in-from-top-3 duration-200"
    >
      <div className="relative overflow-hidden rounded-2xl border border-amber-300/80 dark:border-amber-500/40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md shadow-2xl shadow-amber-950/15 dark:shadow-black/50">
        {/* Top animated cooldown progress bar */}
        <div className="h-1 w-full bg-amber-100 dark:bg-amber-950/60">
          <div
            className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-1000 ease-linear"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-start gap-3.5">
            {/* Warning Icon */}
            <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                    {info.title}
                  </h3>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                    429 Rate Limit
                  </span>
                </div>

                <button
                  onClick={dismiss}
                  className="p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  aria-label="Dismiss rate limit notice"
                  title="Dismiss"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Plain-English explanation of WHY app is not working */}
              <p className="mt-1.5 text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                {info.reason}
              </p>

              {/* Backend detail message if distinct */}
              {message && (
                <div className="mt-2 flex items-start gap-1.5 text-xs text-amber-800 dark:text-amber-300/90 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/40 rounded-lg px-2.5 py-1.5">
                  <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                  <span>{message}</span>
                </div>
              )}

              {/* Footer: Countdown & Action */}
              <div className="mt-3 flex items-center justify-between gap-3 flex-wrap">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300">
                  <Clock className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                  <span>
                    Try again in{' '}
                    <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                      {formatCountdown(retryAfter)}
                    </span>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={dismiss}
                    className="px-2.5 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  >
                    Dismiss
                  </button>
                  <button
                    onClick={handleRetry}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
