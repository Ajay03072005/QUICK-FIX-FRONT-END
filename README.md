# React + Vite

## Production environment

Set `VITE_API_BASE_URL` in the Vercel project to the deployed backend origin (for example, `https://quickfix-backend-10140168701.development.catalystappsail.com`). The frontend adds `/api` centrally. In production, browser HTTP calls use the same-origin `/api` path and Vercel forwards them to Catalyst using the first rewrite in `vercel.json`; this avoids browser CORS preflight for the REST API. The configured backend origin is used to derive the secure `/ws` socket URL. Local development proxies `/api` and `/ws` to `http://localhost:9000` by default; set `VITE_DEV_BACKEND_URL` to override that backend origin.

The backend must be configured separately with `TIDB_URL`, `TIDB_USERNAME`, `TIDB_PASSWORD`, `APP_JWT_SECRET` (at least 32 characters), `APP_SEED_ENABLED=false`, and `WEBSOCKET_ALLOWED_ORIGINS` (comma-separated exact origins). Payment order creation and verification require an authenticated customer who owns the booking or payment, and real Razorpay orders require gateway credentials on the backend.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
