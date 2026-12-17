import axios from 'axios';
import { toast } from 'sonner';

const BASE_URL = import.meta.env.VITE_BASE_URL || 'http://localhost:3000/api/v1';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  withCredentials: true,
});

// ── Client-side TTL cache & in-flight deduplication ──────────────────
const CACHE_RULES = [
  { test: (url) => /\/home(\?|$)/.test(url), ttlMs: 60_000, authScoped: true },
  { test: (url) => /\/categories(\/|\?|$)/.test(url), ttlMs: 120_000, authScoped: false },
  { test: (url) => /\/settings\/public(\?|$)/.test(url), ttlMs: 300_000, authScoped: false },
];

const responseCache = new Map();
const inFlightRequests = new Map();

const getCacheRule = (url = '') => CACHE_RULES.find((r) => r.test(url)) || null;

const buildCacheKey = (url, params, authScoped) => {
  const sortedParams =
    params && typeof params === 'object'
      ? JSON.stringify(
          Object.keys(params)
            .sort()
            .reduce((acc, k) => {
              if (params[k] !== undefined && params[k] !== '') acc[k] = params[k];
              return acc;
            }, {})
        )
      : '';
  const authPart =
    authScoped && typeof window !== 'undefined'
      ? `|auth:${localStorage.getItem('access_token') ? '1' : '0'}`
      : '';
  return `${url}?${sortedParams}${authPart}`;
};

export const clearClientCache = (prefix) => {
  if (!prefix) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (key.includes(prefix)) responseCache.delete(key);
  }
};

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

let isLoggingOut = false;
let isRateLimitToasting = false;
let consecutiveNetworkErrors = 0;
let lastNetworkErrorAt = 0;

export const resetLogoutState = () => {
  isLoggingOut = false;
};

export const setupInterceptors = (onUnauthorized) => {
  api.interceptors.response.use(
    (res) => {
      consecutiveNetworkErrors = 0;
      return res;
    },
    (error) => {
      // Ignore intentionally aborted/canceled requests
      if (error?.code === 'ERR_CANCELED' || axios.isCancel?.(error)) {
        return Promise.reject(error);
      }

      // Only redirect to /health-check after sustained network failures (not a single transient glitch)
      if (
        (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) &&
        typeof window !== 'undefined' &&
        window.location.pathname !== '/health-check'
      ) {
        const now = Date.now();
        if (now - lastNetworkErrorAt > 15_000) {
          consecutiveNetworkErrors = 1;
        } else {
          consecutiveNetworkErrors += 1;
        }
        lastNetworkErrorAt = now;

        if (consecutiveNetworkErrors >= 3) {
          consecutiveNetworkErrors = 0;
          window.location.href = `/health-check?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        }
        return Promise.reject(error);
      }

      // Handle 429 Too Many Requests gracefully with debounced toast
      if (error.response?.status === 429) {
        error.__rateLimitHandled = true;
        if (!isRateLimitToasting) {
          isRateLimitToasting = true;
          const retryMsg =
            error.response?.data?.message ||
            'Too many requests. Please wait a moment and try again.';
          toast.warning(retryMsg);
          setTimeout(() => {
            isRateLimitToasting = false;
          }, 3000);
        }
        return Promise.reject(error);
      }

      if (error.response?.status === 401) {
        const url = error.config?.url || '';
        const isAuthCheck = url.includes('/auth/me') || url.includes('/auths/me');
        const isExplicitSilent = error.config?.__options?.silent || error.config?.silent;
        const isAuthPage =
          typeof window !== 'undefined' &&
          (window.location.pathname === '/login' ||
            window.location.pathname === '/register' ||
            window.location.pathname === '/forgot-password');

        // Do not trigger session expiry toast for routine initial auth check or if already on auth pages
        if (isAuthCheck || isExplicitSilent || isAuthPage) {
          return Promise.reject(error);
        }

        if (!isLoggingOut) {
          isLoggingOut = true;
          clearClientCache('/home');
          const message =
            error.response?.data?.message ||
            error.response?.data?.error ||
            'Session expired. Please login again.';
          onUnauthorized?.(message);
          setTimeout(() => {
            isLoggingOut = false;
          }, 3000);
        }
      }
      return Promise.reject(error);
    }
  );
};

export const getRequest = async (url, params = {}, headers = {}, signal) => {
  const rule = getCacheRule(url);
  if (rule && !headers?.['x-no-cache']) {
    const key = buildCacheKey(url, params, rule.authScoped);
    const cached = responseCache.get(key);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }

    if (inFlightRequests.has(key)) {
      return inFlightRequests.get(key);
    }

    const promise = api
      .get(url, { params, headers, signal })
      .then((res) => {
        responseCache.set(key, {
          data: res.data,
          expiresAt: Date.now() + rule.ttlMs,
        });
        return res.data;
      })
      .finally(() => {
        inFlightRequests.delete(key);
      });

    inFlightRequests.set(key, promise);
    return promise;
  }

  const response = await api.get(url, { params, headers, signal });
  return response.data;
};

const invalidateOnMutation = (url = '') => {
  if (/\/(wishlists|carts|orders|auths)/.test(url)) {
    clearClientCache('/home');
  }
};

export const postRequest = async (url, data = {}, headers = {}, signal) => {
  const response = await api.post(url, data, { headers, signal });
  invalidateOnMutation(url);
  return response.data;
};

export const putRequest = async (url, data = {}, headers = {}, signal) => {
  const response = await api.put(url, data, { headers, signal });
  invalidateOnMutation(url);
  return response.data;
};

export const patchRequest = async (url, data = {}, headers = {}, signal) => {
  const response = await api.patch(url, data, { headers, signal });
  invalidateOnMutation(url);
  return response.data;
};

export const deleteRequest = async (url, params = {}, headers = {}, signal) => {
  const response = await api.delete(url, { params, headers, signal });
  invalidateOnMutation(url);
  return response.data;
};

export const downloadFile = async (url, params, headers = {}, signal) => {
  let filename = 'download';
  const response = await api.get(url, {
    responseType: 'blob',
    headers,
    signal,
    params: { ...params, _t: Date.now() },
    validateStatus: null,
  });

  if (response.status >= 400) {
    const text = await response.data.text();
    let message = 'Export failed';
    try {
      const json = JSON.parse(text);
      message = json.message || json.error || message;
    } catch {}

    const err = new Error(message);
    err.response = { status: response.status, data: { message } };
    throw err;
  }

  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="(.+)"/);
  if (match) filename = match[1];

  const blobUrl = window.URL.createObjectURL(response.data);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(blobUrl);

  return filename;
};


