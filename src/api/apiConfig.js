const productionApiOrigin = 'https://quickfix-backend-10140168701.development.catalystappsail.com';
const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
  || (import.meta.env.PROD ? productionApiOrigin : '/api');
const withoutTrailingSlash = (value) => value.replace(/\/+$/, '');

export const API_BASE_URL = (() => {
  const baseUrl = withoutTrailingSlash(configuredApiBaseUrl);
  return /\/api$/i.test(baseUrl) ? baseUrl : `${baseUrl}/api`;
})();

export const getTrackingWebSocketUrl = () => {
  const configuredSocketUrl = import.meta.env.VITE_TRACKING_WS_URL?.trim();
  const socketUrl = configuredSocketUrl
    ? new URL(configuredSocketUrl, window.location.origin)
    : new URL(API_BASE_URL, window.location.origin);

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
