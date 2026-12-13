// Centralized API Configuration for RiskPilot AI
// Uses VITE_API_URL environment variable if set (for production deployments).
// Accepts either full URLs (https://...) or Render service hostnames (e.g., riskpilot-ai-backend.onrender.com).
// Falls back to empty string so local development works through Vite proxy (/api -> http://localhost:8000).

function normalizeApiBaseUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';

  const hasScheme = /^https?:\/\//i.test(trimmed);
  const schemeMatch = trimmed.match(/^(https?):\/\/(.*)$/i);
  const protocol = schemeMatch ? schemeMatch[1].toLowerCase() : null;
  const hostPart = schemeMatch ? schemeMatch[2] : trimmed;

  const isLocalHost = /^(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(hostPart);
  if (isLocalHost) {
    return `${protocol || 'http'}://${hostPart}`;
  }

  // Render Blueprint `fromService.property: host` resolves to an internal single-label slug
  // (e.g., "riskpilot-ai-backend") rather than its public "<slug>.onrender.com" FQDN.
  const isBareRenderSlug = !hostPart.includes('.') && !hostPart.includes(':') && !hostPart.includes('/');
  if (isBareRenderSlug) {
    return `https://${hostPart}.onrender.com`;
  }

  return hasScheme ? `${protocol}://${hostPart}` : `https://${hostPart}`;
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);

/**
 * Construct full URL for API requests.
 * @param path Relative path starting with /api (e.g., '/api/health')
 * @returns Full API URL string or relative path
 */
export function getApiUrl(path: string): string {
  const formattedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${formattedPath}`;
}

export class ApiError extends Error {
  status: number;
  detail?: string;

  constructor(message: string, status: number, detail?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

export interface RetryOptions {
  retries?: number;
  timeoutMs?: number;
  retryDelayMs?: number;
}

const TRANSIENT_STATUS_CODES = new Set([502, 503, 504]);

/**
 * Bounded fetch wrapper that handles Render free-tier cold starts and transient gateway errors
 * with finite retries and request timeouts (never infinite retries).
 */
export async function fetchWithRetry(
  path: string,
  init?: RequestInit,
  options: RetryOptions = {}
): Promise<Response> {
  const { retries = 2, timeoutMs = 15000, retryDelayMs = 1500 } = options;
  const url = getApiUrl(path);
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...init,
        signal: init?.signal ?? controller.signal,
      });
      window.clearTimeout(timer);

      if (!TRANSIENT_STATUS_CODES.has(response.status) || attempt === retries) {
        return response;
      }
    } catch (err) {
      window.clearTimeout(timer);
      lastError = err;
      // Do not retry caller-initiated aborts
      if (init?.signal?.aborted || attempt === retries) {
        throw err;
      }
    }

    const backoff = retryDelayMs * Math.pow(2, attempt);
    await new Promise((resolve) => window.setTimeout(resolve, backoff));
  }

  throw lastError instanceof Error ? lastError : new Error('Request failed after bounded retries');
}

/**
 * Typed JSON API helper that verifies HTTP response status and handles malformed
 * or non-JSON error payloads safely.
 */
export async function apiRequest<T>(
  path: string,
  init?: RequestInit,
  options: RetryOptions = {}
): Promise<{ data: T; response: Response }> {
  const response = await fetchWithRetry(path, init, options);
  const contentType = response.headers.get('content-type') || '';

  let parsedBody: unknown = null;
  if (contentType.includes('application/json')) {
    try {
      parsedBody = await response.json();
    } catch {
      if (!response.ok) {
        throw new ApiError(`HTTP ${response.status} with malformed JSON error body`, response.status);
      }
      throw new ApiError('Server returned malformed JSON response.', response.status);
    }
  } else {
    const textBody = await response.text().catch(() => '');
    if (!response.ok) {
      throw new ApiError(
        textBody.slice(0, 160) || `Request failed with HTTP ${response.status}`,
        response.status
      );
    }
    throw new ApiError('Unexpected non-JSON response received from API.', response.status);
  }

  if (!response.ok) {
    const errObj = (parsedBody && typeof parsedBody === 'object' ? parsedBody : {}) as Record<string, unknown>;
    const detail =
      typeof errObj.detail === 'string'
        ? errObj.detail
        : typeof errObj.message === 'string'
        ? errObj.message
        : `Request failed with HTTP ${response.status}`;
    throw new ApiError(detail, response.status, detail);
  }

  return { data: parsedBody as T, response };
}

export { API_BASE_URL };
