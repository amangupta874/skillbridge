import axios from 'axios';

export class ApiError extends Error {
  constructor({ status, code, message, details }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});

let unauthorizedHandler = null;

export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
}

export function fallbackErrorForStatus(status) {
  if (status === 429) {
    return {
      code: 'RATE_LIMITED',
      message: 'The server is temporarily busy waking up. Please wait a moment and try again.',
    };
  }
  if (status >= 500) {
    return {
      code: 'SERVER_UNAVAILABLE',
      message: 'The server is waking up or temporarily unavailable. Please wait a moment and try again.',
    };
  }
  return {
    code: 'NETWORK_ERROR',
    message: 'Cannot reach the server. Check your connection and try again.',
  };
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status ?? 0;
    const body = error.response?.data?.error;
    const url = error.config?.url || '';

    // Non-auth 401 triggers the session expired handler if registered
    if (status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register') && !url.includes('/auth/me')) {
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }

    const fallback = fallbackErrorForStatus(status);
    return Promise.reject(
      new ApiError({
        status,
        code: body?.code ?? fallback.code,
        message: body?.message ?? fallback.message,
        details: body?.details ?? {},
      }),
    );
  },
);

// Turns { "body.email": ["Invalid email"] } into { email: "Invalid email" } for react-hook-form setError.
export function fieldErrorsFromApiError(error) {
  const fieldErrors = {};
  for (const [key, messages] of Object.entries(error?.details ?? {})) {
    const cleanKey = key.replace(/^(body|query|params)\./, '');
    fieldErrors[cleanKey] = Array.isArray(messages) ? messages[0] : messages;
  }
  return fieldErrors;
}

