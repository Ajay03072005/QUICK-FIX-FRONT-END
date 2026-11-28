# React + Vite

## Production environment

Set `VITE_API_BASE_URL` in the Vercel project to the deployed backend origin (for example, `https://quickfix-backend-10140168701.development.catalystappsail.com`). The frontend adds `/api` centrally, so the value should not include the `/api` suffix. The production build also reads this value from `.env.production` and has the same centralized production fallback. Without it in local development, Vite proxies `/api` to `http://localhost:8082`. Set `VITE_TRACKING_WS_URL` only when the WebSocket URL cannot be derived; it should point to the backend `/ws` endpoint, using `wss://` in production.

The backend must be configured separately with `TIDB_URL`, `TIDB_USERNAME`, `TIDB_PASSWORD`, `APP_JWT_SECRET` (at least 32 characters), `APP_SEED_ENABLED=false`, and `WEBSOCKET_ALLOWED_ORIGINS` (comma-separated exact origins). The application follows a direct-to-provider payment model; its API order creation and checkout verification routes are disabled.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
