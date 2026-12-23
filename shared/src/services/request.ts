// JSON requests with the customer session cookie + CSRF token (storefront), also used for public reads.
import { API_BASE, API_CREDENTIALS } from '@shared/config/runtime';

export class ApiError extends Error {
  status: number;
  code?: string;
  errors?: Record<string, string>;
  constructor(message: string, status: number, code?: string, errors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

let csrfToken = '';
export const setCsrfToken = (token: string) => { csrfToken = token; };

export async function request<T>(path: string, options: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const method = options.method || 'GET';
  const headers: Record<string, string> = { Accept: 'application/json' };
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (options.body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && csrfToken) headers['X-CSRF-Token'] = csrfToken;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: API_CREDENTIALS,
      body: options.body === undefined ? undefined : isForm ? (options.body as FormData) : JSON.stringify(options.body)
    });
  } catch {
    throw new ApiError('Network error - please check your connection and try again.', 0, 'NETWORK');
  }

  let data: any = null;
  try { data = await res.json(); } catch { /* empty body */ }

  if (!res.ok) {
    if (res.status === 401 && options.auth !== false && (data?.code === 'SESSION_EXPIRED' || data?.code === 'AUTH_REQUIRED')) {
      window.dispatchEvent(new CustomEvent('mtap:session-expired', { detail: { code: data?.code } }));
    }
    throw new ApiError(data?.message || `Request failed (${res.status})`, res.status, data?.code, data?.errors);
  }
  return data as T;
}
