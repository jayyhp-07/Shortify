# Shortify frontend

Shortify is a responsive React + TypeScript frontend for a URL shortener. The backend is separate; this app communicates with it through a typed fetch client and does not provide mock accounts, sample links, demo analytics, or locally persisted user data.

## Requirements

- Node.js 22.18+ recommended (Vite and some current dependencies declare this minimum)
- npm
- A Shortify API server implementing the endpoints in the API contract below

## Setup

```sh
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set `VITE_API_BASE_URL` to the backend API base URL (including any `/api` prefix). If it is unset, requests use the same origin. The frontend sends cookies with `credentials: include`; the API must configure CORS and cookie attributes for the deployment origin. Authentication tokens and passwords are never saved to browser storage. The selected display theme is saved locally.

## Commands

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

## API integration

The client in `src/api.ts` uses JSON requests and includes credentials. It expects successful response bodies in these shapes:

- `GET /auth/me`, `POST /auth/login`, `POST /auth/signup`, `PATCH /users/me`: a `User` object (`id`, `name`, `email`)
- `GET /links`: either an array of `ShortLink` objects or `{ "items": ShortLink[], "total": number }`
- `POST /links`, `GET /links/:id`, `PATCH /links/:id`, `POST /public/links`: a `ShortLink`
- Analytics endpoints: `AnalyticsOverview` (`totalClicks`, `clicksToday`, `averageDailyClicks`, `activity`, `topLinks`, and optional device/country/timezone data)
- `GET /stats/public`: any returned `totalLinks` and `totalClicks` values are displayed only when present

Requests that change server state include a CSRF token header when `GET /auth/csrf` returns `{ "csrfToken": "..." }`. The API should return `{ "message": "...", "errors": { "field": "reason" } }` for readable validation failures and configure the expected error status codes. For an update of link status, `PATCH /links/:id` accepts `{ "status": "active" | "disabled" }`.

All authenticated pages require `GET /auth/me` to confirm a signed-in session. If the backend is unavailable, the UI shows an error on data views rather than inventing saved data. A short link's redirect is served by the backend; `/link-unavailable` is the frontend fallback page.

## Features

- Public landing page, URL shortening form, authentication and password reset screens, privacy and terms
- Protected overview, link list/create/edit/details, QR export, analytics, profile/security/account settings
- Light, dark and system theme; responsive navigation; keyboard-operable forms and dialogs
- Typed API errors, loading/empty/error states, search/filter/sort/pagination, analytics chart and accessible text summary
- No production demo mode; no fabricated statistics or testimonials

## Assumptions

- API responses use the field names in `src/types.ts`. Link objects use `originalUrl`, `shortUrl`, `alias`, and `status`.
- API requests are relative to the configured base URL. Use a same-site session cookie (or properly configured cross-origin cookie) and CSRF protection on the backend.
- `expiresAt` values are ISO-8601 timestamps. Analytics dates are returned as date strings and counts as numbers.
- Device and country breakdowns are omitted unless the API returns real data.
- The exact reset-password token is passed in the `/reset-password/:token` path.
- The user profile update endpoint accepts both `name` and `email`; delete-account accepts `{ "currentPassword": "..." }`.
