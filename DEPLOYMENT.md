# Netlify deployment

## Local development

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

For local backend work, set `VITE_API_BASE_URL=http://localhost:10000` in `.env`. Vite proxies local API, Swagger, and OpenAPI requests to port 10000. Without a local override, `.env.example` points to the deployed Render service.

## Deploy to Netlify

1. Push this frontend repository to your Git provider. Do not include `.env`; it is ignored by Git.
2. In Netlify, choose **Add new site → Import an existing project** and connect the frontend repository.
3. Set the base directory to the repository root, build command to `npm run build`, and publish directory to `dist`. These values are also in `netlify.toml`.
4. In **Site configuration → Environment variables**, add `VITE_API_BASE_URL` with value `https://urlshortener-api-3897.onrender.com` for the production deploy context.
5. Trigger a deploy. Changes to the environment variable require a new deploy because Vite embeds it in the build.

The Netlify redirect in `netlify.toml` serves `index.html` for client-side React Router routes such as `/dashboard`, `/links`, and `/analytics`.

## Render API and CORS

The frontend API client adds `/api/v1` to `VITE_API_BASE_URL`, sends JSON requests, and attaches the stored JWT as an Authorization header. The backend's API base URL is therefore `https://urlshortener-api-3897.onrender.com/api/v1`.

The inspected backend enables Spring Security CORS support but has no explicit allowed-origin configuration. Local development works through the Vite proxy. A deployed Netlify hostname must be allowed by the backend before browser API calls can succeed. After creating the Netlify site, add its exact origin (for example, `https://your-site.netlify.app`) to the backend's CORS allowlist while preserving any existing origins. Do not use `*` with authorization headers. No backend files were changed as part of this frontend work; no backend change is required until the actual Netlify hostname is known. If CORS still blocks the integration, provide the actual hostname and the backend CORS configuration for the smallest safe update.

## Post-deploy checks

1. Open the Netlify homepage and navigate directly to `/login`, `/register`, `/dashboard`, `/links`, and `/analytics`, including refreshing each route.
2. Register or sign in. Confirm the dashboard loads backend data and that protected routes redirect to sign-in when logged out.
3. Create a link, copy it, open the returned short URL, and confirm it redirects through Render.
4. Search in **My links**: typing and clearing should wait for the 400 ms debounce and only send non-empty query parameters.
5. Check link status, editing, deletion confirmation, and analytics.
6. Repeat at a narrow mobile width. Check the browser console and Network panel for CORS, 401, or failed API calls.

## Troubleshooting

- **CORS:** Confirm the deployed origin exactly matches a backend allowed origin, including scheme and hostname. Authorization headers cause a preflight request; allow the needed methods and headers on the backend.
- **401:** Sign in again. The client refreshes access tokens using the backend refresh endpoint; if the refresh token is expired or rejected, sign in again.
- **404 on refresh:** Confirm `netlify.toml` is deployed and its publish directory is `dist`.
- **Failed Netlify build:** Confirm the base directory is this repository root, Node supports the lockfile, and build command/publish directory are `npm run build` and `dist`.
- **API connection failure:** Confirm the Netlify `VITE_API_BASE_URL` value has no extra path suffix and redeploy after changing it.
- **Render cold start:** The first request may take longer while the service wakes. Retry after the service becomes available; network and server errors are shown in the UI.
- **Cookies:** This frontend uses bearer JWT tokens in the Authorization header, not cookie-based authentication. No credentialed cookie requests are configured.
