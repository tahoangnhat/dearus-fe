# DearUs Frontend

React 19 + TypeScript + Vite frontend for DearUs.

## Deploy to Vercel

Import `tahoangnhat/dearus-fe` as a Vercel project. Use the repository root as the **Root Directory**; Vercel detects Vite and uses `npm run build` with `dist` as the output directory.

Deploy the backend repository [`dearus-be`](https://github.com/tahoangnhat/dearus-be) to Render as well. `vercel.json` forwards `/api/*` to `https://dearus-api-0977.onrender.com`, keeping API calls and session cookies on the Vercel origin. If the Render service receives a different hostname, update the rewrite destination in `vercel.json` and redeploy.

After the first Vercel deployment, copy the production domain into Render's `FRONTEND_ORIGIN` and `FRONTEND_URL` settings. Use the same exact origin with no trailing slash.

## Run locally

Requirements: Node.js 22+.

```powershell
npm ci
npm run dev
```

Vite serves the frontend at `http://localhost:5173` and proxies `/api` to `http://localhost:8080` by default. Set `VITE_API_PROXY` to change the local API target.

See [REQUIREMENTS.md](./REQUIREMENTS.md) for the product requirements.
