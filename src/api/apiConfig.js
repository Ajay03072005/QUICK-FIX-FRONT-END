const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || '/api';
const withoutTrailingSlash = (value) => value.replace(/\/+$/, '');
const normalizedConfiguredApiBaseUrl = (() => {
  const baseUrl = withoutTrailingSlash(configuredApiBaseUrl);
  return /\/api$/i.test(baseUrl) ? baseUrl : `${baseUrl}/api`;
})();

// Vercel proxies /api requests to Catalyst, so browser API calls remain same-origin.
// Local development uses the Vite /api proxy; a custom local API URL remains supported.
export const API_BASE_URL = import.meta.env.PROD && /^https?:\/\//i.test(normalizedConfiguredApiBaseUrl)
  ? '/api'
  : normalizedConfiguredApiBaseUrl;

export const getTrackingWebSocketUrl = () => {
  const configuredSocketUrl = import.meta.env.VITE_TRACKING_WS_URL?.trim();
  const socketUrl = configuredSocketUrl
    ? new URL(configuredSocketUrl, window.location.origin)
    : new URL(normalizedConfiguredApiBaseUrl, window.location.origin);

  if (!configuredSocketUrl) {
    socketUrl.pathname = `${withoutTrailingSlash(socketUrl.pathname.replace(/\/api\/?$/i, ''))}/ws`;
  }

  if (socketUrl.protocol === 'https:') socketUrl.protocol = 'wss:';
  if (socketUrl.protocol === 'http:') socketUrl.protocol = 'ws:';
  if (window.location.protocol === 'https:' && socketUrl.protocol === 'ws:') {
    socketUrl.protocol = 'wss:';
  }

  socketUrl.search = '';
  socketUrl.hash = '';
  return socketUrl.toString();
};
