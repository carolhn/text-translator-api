import type {
  ApiError,
  LanguagesResponse,
  TranslateRequest,
  TranslateResponse,
  UsageResponse,
} from '@translator/shared';

const DEFAULT_TIMEOUT_MS = 15_000;

export const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3333'
).replace(/\/+$/, '');

/** The API answered with an error status. */
export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
  }
}

/** The API could not be reached, or did not answer in time. */
export class NetworkError extends Error {
  readonly reason: 'network' | 'timeout';

  constructor(reason: 'network' | 'timeout') {
    super(reason === 'timeout' ? 'The request timed out' : 'Could not reach the API');
    this.name = 'NetworkError';
    this.reason = reason;
  }
}

export interface CallOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

interface RequestOptions extends CallOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
}

async function toApiRequestError(response: Response): Promise<ApiRequestError> {
  try {
    const data = (await response.json()) as Partial<ApiError>;
    if (typeof data.code === 'string' && typeof data.message === 'string') {
      return new ApiRequestError(response.status, data.code, data.message);
    }
  } catch {
    // the body is not JSON: fall through to the generic error
  }
  return new ApiRequestError(
    response.status,
    'UNKNOWN_ERROR',
    response.statusText || 'Request failed',
  );
}

async function request<T>(
  path: string,
  { method = 'GET', body, signal, timeoutMs = DEFAULT_TIMEOUT_MS }: RequestOptions = {},
): Promise<T> {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: combinedSignal,
    });
  } catch (error) {
    if (signal?.aborted) throw error; // cancelled by the caller
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new NetworkError('timeout');
    }
    throw new NetworkError('network');
  }

  if (!response.ok) throw await toApiRequestError(response);
  return (await response.json()) as T;
}

export function translate(payload: TranslateRequest, options?: CallOptions) {
  return request<TranslateResponse>('/translate', { method: 'POST', body: payload, ...options });
}

export function getUsage(options?: CallOptions) {
  return request<UsageResponse>('/usage', options);
}

export function getLanguages(options?: CallOptions) {
  return request<LanguagesResponse>('/languages', options);
}
