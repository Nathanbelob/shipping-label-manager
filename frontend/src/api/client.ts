import axios, { AxiosError } from 'axios';

const TOKEN_STORAGE_KEY = 'slm_auth_token';

type UnauthorizedListener = () => void;

const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);

  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function notifyUnauthorized(): void {
  unauthorizedListeners.forEach((listener) => listener());
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage failures in restricted environments.
  }
}

export function clearStoredToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage failures in restricted environments.
  }
}

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  public readonly status: number;
  public readonly errorCode?: string;
  public readonly fieldErrors: FieldErrors;

  constructor(
    message: string,
    status: number,
    options?: { errorCode?: string; fieldErrors?: FieldErrors },
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errorCode = options?.errorCode;
    this.fieldErrors = options?.fieldErrors ?? {};
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

interface LaravelErrorPayload {
  message?: string;
  error?: string;
  errors?: Record<string, string[]>;
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<LaravelErrorPayload>;
    const status = axiosError.response?.status ?? 0;
    const data = axiosError.response?.data;

    if (status === 0) {
      return new ApiError(
        'Unable to reach the server. Please check your connection and try again.',
        0,
        { errorCode: 'network_error' },
      );
    }

    const message =
      (typeof data?.message === 'string' && data.message.trim() !== ''
        ? data.message
        : null) ??
      (status === 401
        ? 'Your session has expired. Please sign in again.'
        : status === 403
          ? 'You do not have permission to access this resource.'
          : status === 404
            ? 'The requested resource was not found.'
            : 'An unexpected error occurred. Please try again.');

    return new ApiError(message, status, {
      errorCode: typeof data?.error === 'string' ? data.error : undefined,
      fieldErrors: data?.errors ?? {},
    });
  }

  if (error instanceof Error) {
    return new ApiError(error.message, 0);
  }

  return new ApiError('An unexpected error occurred.', 0);
}

const baseURL = (
  import.meta.env.VITE_API_URL || 'http://localhost:8000/api'
).replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeApiError(error);

    if (normalized.status === 401) {
      const requestUrl = axios.isAxiosError(error) ? error.config?.url ?? '' : '';
      const isAuthSubmission =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

      if (!isAuthSubmission && getStoredToken()) {
        clearStoredToken();
        notifyUnauthorized();
      }
    }

    return Promise.reject(normalized);
  },
);
