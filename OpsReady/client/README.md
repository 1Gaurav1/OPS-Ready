# OpsReady Client

The client is a React 19 single-page application built with Vite and Tailwind CSS. Its routes, page layouts, reusable UI components, and API clients live in `src/`; the root `OpsReady/README.md` documents the complete application architecture and backend API.

## Local development

From the repository root, install the client dependencies and start the Vite development server:

```powershell
cd OpsReady\client
npm install
npm run dev
```

The Vite server runs on `http://localhost:5173` and proxies `/api` requests to the Express server at `http://localhost:5000`. Set `VITE_API_URL` when the API is hosted at a different origin.

## Checks

```powershell
npm test
npm run lint
npm run build
```
