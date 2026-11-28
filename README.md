# QuickDesk

A simple productivity mini-app for **HelenAI App Station**. After HelenAI posts a signed session to the app API with an API key, the user lands in a workspace with a notepad, todo list, and counter.

This repository matches the HelenAI listing description and is suitable for Valar source review.

## What’s in this repo

| Path | Contents |
|------|----------|
| `/api` | Express API — HelenAI `POST /session`, session lookup |
| `/web` | React (Vite) workspace UI (notes, todos, counter) |
| `/scripts` | Dev runner, session acceptance test, `source.zip` builder |
| `CREATE_FORM.md` | Exact HelenAI create-form fields to paste |
| `LICENSE` | MIT |
| `.env.example` | Default local env vars |

## Features

1. **HelenAI signed session login** — `POST /session` (also `POST /`)
2. **Workspace after login** — greets the HelenAI user by name/email
3. **Quick note** — write, copy, clear (saved in the browser)
4. **Todos** — add, check off, remove
5. **Counter** — +1 / −1 / reset

## Quick start (local)

Requirements: Node.js 18+.

```bash
npm run install:all
npm start
```

This builds the React app and starts the Express server on port **5055**.

Open: [http://127.0.0.1:5055/app](http://127.0.0.1:5055/app)

Or use **Try local demo login** on the gate screen.

### Default HelenAI local values

| Setting | Value |
|---------|-------|
| App API URL | `http://127.0.0.1:5055/session` |
| API key | `change-me-helen-demo-key` |
| Public base | `http://127.0.0.1:5055` |

Copy from `.env.example` to `.env` (already defaults to these values).

### Dev mode (API + Vite hot reload)

```bash
npm run install:all
npm run start:api
```

In a second terminal:

```bash
npm run dev:web
```

Vite: [http://127.0.0.1:5173](http://127.0.0.1:5173) (proxies `/api` and `/session` to the API).

## HelenAI integration

HelenAI will **POST a signed session** to your App API URL.

### Endpoint

- `POST /session` (also accepts `POST /`)

### Headers

- `Authorization: Bearer {API_KEY}`
- `X-Api-Key: {API_KEY}`
- `Accept: application/json`

### JSON body (from HelenAI)

```json
{
  "iss": "helenai",
  "sub": 123,
  "app": "slug",
  "session": 456,
  "name": "User Name",
  "email": "user@email.com",
  "iat": 123,
  "exp": 456,
  "helen_access": "payload.signature"
}
```

### Response (required)

```json
{ "url": "https://PUBLIC_BASE/app?sid=SESSION_ID" }
```

### Auth rules implemented

- Verifies API key via `Authorization: Bearer` or `X-Api-Key`
- Verifies `helen_access` as HMAC-SHA256 (`payload.signature`) with the API key when possible
- Allows browser **form-POST** fallback with `helen_access` (no Authorization header)
- Sets CSP `frame-ancestors` to allow `https://app.helenai.org` and localhost

### Env vars

```
PORT=5055
HELEN_API_KEY=change-me-helen-demo-key
PUBLIC_BASE_URL=http://127.0.0.1:5055
```

Set `PUBLIC_BASE_URL` to your public HTTPS origin in production so the returned `{ url }` is reachable by users.

## API routes (summary)

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/session`, `/` | HelenAI login handshake → `{ url }` |
| GET | `/api/me?sid=` | Current HelenAI user for the workspace |
| POST | `/api/demo-login` | Local-only demo session (not required by HelenAI) |
| GET | `/api/health` | Health check |

## Acceptance test

With the API running:

```bash
npm run test:session
```

## Create `source.zip` for Valar

```bash
npm run zip
```

Creates `source.zip` at the repo root with real source files. Excludes `node_modules`, `web/dist`, `.env`, and `.git`.

Upload that zip with the listing text from `CREATE_FORM.md`.

## Production deploy notes

Host API + static web on one Node host (Render, Railway, Fly.io, a VPS, etc.):

1. Set env vars:
   - `HELEN_API_KEY` — strong secret (same key you register in HelenAI)
   - `PUBLIC_BASE_URL` — e.g. `https://quickdesk.example.com` (no trailing slash)
   - `PORT` — as required by the host
2. Build & start:

```bash
npm run install:all
npm run build
npm run start:api
```

Express serves `web/dist` and the SPA at `/app`.

Register in HelenAI:

- **App API URL**: `https://YOUR-API-HOST/session`
- **API key**: same as `HELEN_API_KEY`

## Listing description (must match code)

**Name:** QuickDesk  

**Category:** Productivity  

**Short:** A simple HelenAI desk with a notepad, todo list, and counter after HelenAI signs the user in.

**Full:** QuickDesk is a lightweight productivity mini-app for HelenAI App Station. After HelenAI posts a signed session to the app API with an API key, the user lands in a simple workspace. They can write and copy a local note, add and check off todos, and use a basic counter. The project includes a React frontend, an Express API for HelenAI session login, environment-based API key config, and a README with setup instructions.

See `CREATE_FORM.md` for copy-paste fields.

## License

MIT — see `LICENSE`.
