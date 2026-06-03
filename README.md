# 🔥 RoastMyCode

AI code review that doesn't hold back. Paste code, pick a language, and get a
brutally honest, streamed PR-style review — bugs, time complexity, bad practices,
and a cleaner rewrite — powered by Groq (`llama-3.1-8b-instant`).

## Stack

- **Frontend:** React (Vite), React Router, Tailwind CSS, recharts, react-simple-code-editor + highlight.js
- **Backend:** Node.js + Express, better-sqlite3, Groq streaming, JWT auth
- **DB:** SQLite (`server/schema.sql`)

## Features

- ✍️ Syntax-highlighted code editor, language dropdown, optional context
- 🔥 **Streaming** review rendered section-by-section with a typing indicator
- 📜 Six-section review: verdict, bugs, performance, style, improvements, rewrite
- 💾 History (per user) with view + delete
- 🔗 Public share links — `/review/:shareId`, no auth needed
- 📊 Home stats: total reviews + most-reviewed-languages bar chart
- 🔐 JWT auth + **guest mode** (3 free roasts before sign-up prompt)

## Local setup

```bash
# 1. Backend env
cp server/.env.example server/.env
#   then edit server/.env and set GROQ_API_KEY + JWT_SECRET
#   (free Groq key: https://console.groq.com/keys)

# 2. Install everything
npm run install:all

# 3. Run backend (port 5000) and frontend (port 5173) in two terminals
npm run dev:server
npm run dev:client
```

Open http://localhost:5173. The Vite dev server proxies `/api` to the backend,
so streaming works end-to-end.

## Production build

```bash
npm run install:all
npm run build        # builds client into client/dist
npm start            # Express serves the API + the built client on PORT
```

## API

| Method | Route                    | Auth    | Purpose                              |
|--------|--------------------------|---------|--------------------------------------|
| POST   | `/api/auth/signup`       | —       | Create account, returns JWT          |
| POST   | `/api/auth/login`        | —       | Log in, returns JWT                  |
| POST   | `/api/review`            | optional| **Streams** the review (text/plain)  |
| GET    | `/api/reviews`           | yes     | Current user's history               |
| GET    | `/api/reviews/:id`       | yes     | Full owned review                    |
| DELETE | `/api/reviews/:id`       | yes     | Delete an owned review               |
| GET    | `/api/review/:shareId`   | —       | Public shared review                 |
| GET    | `/api/stats`             | —       | Total count + per-language counts    |

`POST /api/review` returns the new review's id on the `X-Share-Id` response header.

## Deploy (Render)

A `render.yaml` blueprint is included. Create a new Blueprint instance from this
repo and set `GROQ_API_KEY` in the dashboard (`JWT_SECRET` is auto-generated).
The single web service builds the client and serves it from Express.
