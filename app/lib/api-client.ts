/**
 * Browser-side API client.
 *
 * Every dashboard request goes through `apiClient`, which attaches the
 * `x-active-context` header (read from localStorage, written by
 * ContextProvider) so the backend resolves the active team account.
 *
 * On top of the raw `Response`-returning `apiClient`, `apiRequest` adds JSON
 * encoding/decoding and turns non-2xx responses into a typed `ApiError`
 * built from the backend's `{ error: string, code?: string }` error body.
 */

export interface ApiRequestOptions extends RequestInit {
  /** Send the `x-active-context` header. Defaults to `true`. */
  includeContext?: boolean;
}

/** Error body returned by every API route. */
export interface ApiErrorBody {
  error: string;
  code?: string;
}

const ACTIVE_CONTEXT_STORAGE_KEY = 'activeContext';
const PERSONAL_CONTEXT = 'personal';

function readActiveContext(): string {
  if (typeof window === 'undefined') return PERSONAL_CONTEXT;
  return localStorage.getItem(ACTIVE_CONTEXT_STORAGE_KEY) || PERSONAL_CONTEXT;
}

/**
 * `fetch` wrapper that adds the active-context header.
 * Returns the raw `Response`; prefer `apiRequest` for JSON endpoints.
 */
export async function apiClient(url: string, options: ApiRequestOptions = {}): Promise<Response> {
  const { includeContext = true, headers = {}, ...restOptions } = options;

  const requestHeaders: Record<string, string> = {
    ...(headers as Record<string, string>),
  };

  // Let the browser set the multipart boundary for FormData uploads.
  const isFormData = typeof FormData !== 'undefined' && restOptions.body instanceof FormData;
  if (!isFormData && !('Content-Type' in requestHeaders)) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const activeContext = readActiveContext();
  if (includeContext && activeContext !== PERSONAL_CONTEXT) {
    requestHeaders['x-active-context'] = activeContext;
  }

  return fetch(url, {
    ...restOptions,
    headers: requestHeaders,
  });
}

/** Error thrown by `apiRequest` for non-2xx responses. */
export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  /** Parsed response body (if it was JSON), for endpoints with richer error payloads. */
  readonly body: unknown;

  constructor(message: string, status: number, body: unknown, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
    this.code = code;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** Best-effort human readable message for any thrown value. */
export function getErrorMessage(error: unknown, fallback = 'An unexpected error occurred.'): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  return fallback;
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function hasErrorField(body: unknown): body is ApiErrorBody {
  return typeof body === 'object' && body !== null && typeof (body as ApiErrorBody).error === 'string';
}

export interface ApiJsonRequestOptions extends Omit<ApiRequestOptions, 'body'> {
  /** Value to JSON-encode as the request body. */
  json?: unknown;
  /** Raw body (e.g. FormData). Ignored when `json` is set. */
  body?: BodyInit | null;
  /** Message used when the error response has no `error` field. */
  errorMessage?: string;
}

/**
 * Perform a request and decode the JSON response.
 * Throws `ApiError` (with the backend's `error` message) on non-2xx status.
 */
export async function apiRequest<T>(url: string, options: ApiJsonRequestOptions = {}): Promise<T> {
  const { json, body, errorMessage, ...rest } = options;
  const response = await apiClient(url, {
    ...rest,
    body: json !== undefined ? JSON.stringify(json) : body,
  });

  const data = await readBody(response);

  if (!response.ok) {
    const message = hasErrorField(data)
      ? data.error
      : errorMessage || `Request failed with status ${response.status}`;
    const code = hasErrorField(data) ? data.code : undefined;
    throw new ApiError(message, response.status, data, code);
  }

  return data as T;
}

/** Fetch a binary resource (with the context header) as a Blob. */
export async function apiBlob(url: string, options: ApiRequestOptions = {}): Promise<Blob> {
  const response = await apiClient(url, options);
  if (!response.ok) {
    throw new ApiError(`Request failed with status ${response.status}`, response.status, undefined);
  }
  return response.blob();
}

/**
 * Legacy hook-style accessor kept for existing callers (e.g. ContextProvider).
 * New code should use the typed modules in `app/features/<feature>/api.ts`.
 */
export function useApiClient() {
  const withBody = (method: string) => (url: string, data?: unknown, options?: ApiRequestOptions) =>
    apiClient(url, {
      ...options,
      method,
      body: data !== undefined ? JSON.stringify(data) : undefined,
    });

  return {
    apiClient,
    get: (url: string, options?: ApiRequestOptions) => apiClient(url, { ...options, method: 'GET' }),
    post: withBody('POST'),
    put: withBody('PUT'),
    delete: withBody('DELETE'),
    patch: withBody('PATCH'),
  };
}
