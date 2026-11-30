# Arc URL Shortener Frontend

Responsive React + TypeScript frontend for the separate Spring Boot URL Shortener API.

## Run locally

```sh
npm install
Copy-Item .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL` in `.env` to the backend origin. The default is `http://localhost:10000`; API requests use `/api/v1`. Vite proxies local `/api`, Swagger, and OpenAPI requests to port 10000 to avoid browser CORS during development. For a separately hosted production frontend, the backend must allow that frontend origin through CORS (the inspected backend has no explicit allowed-origin configuration). Start the backend and its configured PostgreSQL/Redis dependencies separately.

## Available pages

- `/` — landing page and URL creation form (create links after signing in).
- `/register` and `/login` — JWT account flows.
- `/dashboard` — real API link counts, click activity, recent links, and top links.
- `/links` — search, status filtering, pagination, copy, pause/resume, and delete.
- `/analytics` — supported click series and country/browser/device/link rankings; optional backend AI traffic summary.
- `/settings` — appearance preference, signed-in account, and Swagger link.

The frontend stores access and refresh tokens in local storage and refreshes an expired access token through `/api/v1/auth/refresh`. Use HTTPS in deployed environments. The backend's default short-link base URL is `http://localhost:8080`, configured separately on the server; `shortUrl` values returned by the API are used as provided.

## Checks

```sh
npm run lint
npm test
npm run build
```

No server-only credentials belong in Vite environment variables. Production builds embed `VITE_API_BASE_URL`, so set it to the public backend origin at build time.

Build and run the standalone container:

```sh
docker build --build-arg VITE_API_BASE_URL=https://api.example.com -t arc-frontend .
docker run --rm -p 8080:80 arc-frontend
```
