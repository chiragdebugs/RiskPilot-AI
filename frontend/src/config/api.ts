// Centralized API Configuration for RiskPilot AI
// Uses VITE_API_URL environment variable if set (for production deployments).
// Falls back to empty string so local development continues working through Vite proxy (/api -> http://localhost:8000).

const VITE_API_URL = import.meta.env.VITE_API_URL;
const API_BASE_URL = (typeof VITE_API_URL === 'string' ? VITE_API_URL : '').replace(/\/$/, '');

/**
 * Construct full URL for API requests.
 * @param path Relative path starting with /api (e.g., '/api/health')
 * @returns Full API URL string or relative path
 */
export function getApiUrl(path: string): string {
  const formattedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${formattedPath}`;
}

export { API_BASE_URL };
