import { create } from 'zustand';

export interface RateLimitPayload {
  message?: string;
  retryAfter?: number;
  errorCode?: string;
  endpoint?: string;
}

interface RateLimitState {
  isRateLimited: boolean;
  message: string;
  retryAfter: number;
  initialRetryAfter: number;
  resetAt: number | null;
  errorCode: string;
  endpoint: string | null;
  dismissed: boolean;
  triggerRateLimit: (payload: RateLimitPayload) => void;
  tick: () => void;
  dismiss: () => void;
  clear: () => void;
}

const DEFAULT_MESSAGE =
  'You have sent too many requests in a short time. Please wait for the cooldown timer before trying again.';

export const useRateLimitStore = create<RateLimitState>((set, get) => ({
  isRateLimited: false,
  message: DEFAULT_MESSAGE,
  retryAfter: 0,
  initialRetryAfter: 0,
  resetAt: null,
  errorCode: 'RATE_LIMITED',
  endpoint: null,
  dismissed: false,

  triggerRateLimit: (payload) => {
    const seconds = Math.max(1, Math.min(Number(payload.retryAfter) || 60, 3600));
    const resetAt = Date.now() + seconds * 1000;

    set({
      isRateLimited: true,
      message: payload.message || DEFAULT_MESSAGE,
      retryAfter: seconds,
      initialRetryAfter: seconds,
      resetAt,
      errorCode: payload.errorCode || 'RATE_LIMITED',
      endpoint: payload.endpoint || null,
      dismissed: false,
    });
  },

  tick: () => {
    const { isRateLimited, resetAt } = get();
    if (!isRateLimited || !resetAt) return;

    const remaining = Math.ceil((resetAt - Date.now()) / 1000);
    if (remaining <= 0) {
      set({
        isRateLimited: false,
        retryAfter: 0,
        resetAt: null,
        dismissed: false,
      });
    } else {
      set({ retryAfter: remaining });
    }
  },

  dismiss: () => set({ dismissed: true }),

  clear: () =>
    set({
      isRateLimited: false,
      retryAfter: 0,
      initialRetryAfter: 0,
      resetAt: null,
      dismissed: false,
    }),
}));
