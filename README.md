# EventHub: Event Ticket Booking System

![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)
![Jest](https://img.shields.io/badge/Jest-C21325?logo=jest&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)

A full-stack event ticket booking app, built test-first (TDD). Users can browse and search upcoming events, book tickets and cancel bookings. Admins can create, edit and delete events and add seats.

| | |
|---|---|
| **Live demo** | https://event-ticket-booking-puce.vercel.app/ |
| **API (health check)** | https://YOUR-API.onrender.com/api/health |
| **Repository** | https://github.com/hiraljj05/event-ticket-booking |

> **Demo notes:** The frontend is hosted on Vercel and the API on a free Render instance. The API goes to sleep after 15 minutes without traffic, so the **first request can take about a minute**. If the app says it cannot reach the server, wait a moment and retry. The demo database is re-created from seed data every time the API starts, so accounts and bookings you create may disappear.
>
> **Demo admin:** `admin@example.com` / `Admin12345` (demo data only). Anyone can also register a normal user.

## Contents
[Screenshots](#screenshots) · [Quick tour](#quick-tour) · [Features](#features) · [Business rules](#business-rules) · [Tech stack](#tech-stack) · [Architecture](#architecture) · [Run it locally](#run-it-locally) · [API](#api) · [Testing](#testing) · [How TDD was applied](#how-tdd-was-applied) · [Design decisions](#design-decisions) · [Deployment](#deployment) · [Known limitations](#known-limitations) · [My AI Usage](#my-ai-usage)

## Screenshots

| Dashboard with search | Book dialog |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Book dialog](docs/screenshots/book-dialog.png) |

| My bookings | Admin |
|---|---|
| ![My bookings](docs/screenshots/my-bookings.png) | ![Admin](docs/screenshots/admin.png) |

## Quick tour

1. Open the [live demo](https://event-ticket-booking-puce.vercel.app/) (allow up to a minute on the first load).
2. **Register** a new account, or log in as the demo admin.
3. On the dashboard, try the **search filters**: name, venue, category, date range, price range.
4. Click **Book tickets** on an event, choose a number of tickets, and confirm. The seat count updates.
5. Open **My Bookings** and **cancel** the booking (two clicks, to prevent accidents). The seats go back to the event.
6. Log in as the admin and open **Manage events** to add, edit and delete events, or **Add seats**.
7. Look for the special cases the seed data includes: a **sold-out** event, a **free** event and one with **few seats left**.

## Features

**For users**
- Register and log in (JWT authentication, passwords hashed with bcrypt)
- Browse upcoming events and search by name, venue, category, date range and price range
- Book tickets with a live total price; the button is disabled for sold-out or already-started events
- My Bookings with a Cancel button on bookings that can still be cancelled

**For admins**
- Add, edit and delete events (unique event codes)
- Add seats to an event

## Business rules

All rules are enforced by the API and covered by automated tests.

| Rule | Behaviour |
|---|---|
| Unique event code | Codes are stored upper-case. A duplicate on create or update is rejected with `409` and a clear message. |
| Ticket count | Must be a whole number of at least 1 and no more than the seats available. Invalid input gives `400`; too many tickets or a sold-out event gives `409`. Seats never change on a failed request. |
| No past events | An event that has already started cannot be booked (`409`). |
| Booking record | Stores the user, event, number of tickets, total price (ticket price at booking time x tickets, rounded to 2 decimals), booking time and status (`confirmed` or `cancelled`). |
| Cancellation | Only the user who made the booking can cancel (`403` for anyone else, admins included), only before the event starts, and never twice (`409`). Cancelling returns the tickets to the event's seats. |
| Admin only | Creating, updating and deleting events and adding seats return `403` for non-admins. |
| Event updates | `PUT` cannot change seat counts; seats change only through booking, cancelling and add-seats. |
| Deleting events | An event that has bookings cannot be deleted (`409`). |

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Node.js, TypeScript, Express, Prisma ORM, SQLite, Zod (validation), JWT, bcrypt |
| Backend tests | Jest, Supertest |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router |
| Frontend tests | Vitest, React Testing Library |
| Hosting | Vercel (frontend), Render (API) |

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|loads the app| V[Vercel: React SPA]
  B -->|REST + JWT| R[Render: Express API]
  R --> D[(SQLite via Prisma)]
```

The backend is layered so business rules live in services and are easy to test:

```
routes -> controllers -> services -> repositories -> Prisma / SQLite
            |               |
        validation      business rules,
         (Zod)           transactions
```

A booking is a single database transaction:

```mermaid
sequenceDiagram
  participant UI as React app
  participant API as Express API
  participant DB as Database
  UI->>API: POST /api/events/:id/book {tickets}
  API->>DB: BEGIN
  API->>DB: read event (exists? started? enough seats?)
  API->>DB: UPDATE seats WHERE seats >= tickets (guarded)
  API->>DB: INSERT booking (price snapshot)
  API->>DB: COMMIT
  API-->>UI: 201 booking, or 409 with a clear message
```

### Project structure
```
backend/     Express API: src/{routes,controllers,services,repositories,middleware,validation}, prisma/, tests/
frontend/    React app: src/{api,components,context,pages,utils}
docs/        Screenshots
prompts/     Raw AI chat history
```

## Run it locally

**Requirements:** Node.js 22 (the version used for deployment) and npm.

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npx prisma generate
npx prisma db push
npm run seed                # creates the demo admin and sample events
npm run dev                 # http://localhost:4000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxies /api to the backend)
```
Open http://localhost:5173 and log in with the demo admin above, or register.

### Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `DATABASE_URL` | backend | SQLite file, for example `file:./dev.db` |
| `JWT_SECRET` | backend | Secret used to sign tokens. The server will not start without it. Use a long random value outside local use. |
| `PORT` | backend | API port (default `4000`) |
| `CORS_ORIGIN` | backend | Comma-separated list of allowed browser origins. If unset, any origin is allowed (fine for local use). |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | backend (seed) | Optional: override the demo admin created by `npm run seed` |
| `VITE_API_URL` | frontend | API base URL in production, with no trailing slash. Empty in development. |

### Useful scripts

| Folder | Command | What it does |
|---|---|---|
| `backend` | `npm run dev` | Start the API with auto-reload |
| `backend` | `npm test` / `npm run test:cov` | Run tests / with coverage |
| `backend` | `npm run typecheck` | Type-check without emitting files |
| `backend` | `npm run seed` | Create the demo admin and sample events (safe to re-run) |
| `backend` | `npm run build` / `npm start` | Compile and run the production build |
| `frontend` | `npm run dev` | Start the app with hot reload |
| `frontend` | `npm test` / `npm run test:cov` | Run tests / with coverage |
| `frontend` | `npm run build` | Type-check and create the production build |

## API

All endpoints except register and login need the header `Authorization: Bearer <token>`. Errors are returned as `{ "error": "message" }`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create an account |
| POST | `/api/auth/login` | public | Log in and receive a JWT |
| GET | `/api/auth/me` | user | The current user |
| GET | `/api/events` | user | Upcoming events, soonest first |
| GET | `/api/events/search` | user | Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| POST | `/api/events` | admin | Create an event |
| PUT | `/api/events/:id` | admin | Update an event (not its seats) |
| DELETE | `/api/events/:id` | admin | Delete an event (`409` if it has bookings) |
| POST | `/api/events/:id/add-seats` | admin | Add seats: `{ "seats": 50 }` |
| POST | `/api/events/:id/book` | user | Book tickets: `{ "tickets": 2 }` |
| GET | `/api/bookings/me` | user | The logged-in user's bookings, newest first |
| POST | `/api/bookings/:id/cancel` | owner | Cancel a booking |

**Status codes:** `400` invalid input, `401` not logged in, `403` not allowed, `404` not found, `409` conflict with the current state (duplicate code, sold out, event started, already cancelled).

### Try it with curl
```bash
API=https://YOUR-API.onrender.com

# 1. Log in and copy the "token" from the response
curl -X POST $API/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin12345"}'

# 2. List upcoming events
curl $API/api/events -H "Authorization: Bearer <token>"

# 3. Book 2 tickets for event 1
curl -X POST $API/api/events/1/book -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" -d '{"tickets":2}'
```

## Testing

```bash
cd backend  && npm test        # coverage: npm run test:cov
cd frontend && npm test        # coverage: npm run test:cov
```

Backend tests are API-level (Jest + Supertest) against a separate SQLite test database that is reset before each run. Frontend tests (Vitest + React Testing Library) cover the API client, authentication, forms, pages and the booking and admin flows.

### Test report

TODO: paste the real results from both runs, then delete this line.

| Suite | Test files | Tests | Result |
|---|---|---|---|
| Backend (Jest + Supertest) | TODO | TODO | TODO |
| Frontend (Vitest + React Testing Library) | TODO | TODO | TODO |

**Backend coverage:** TODO (paste the summary table or the key percentages)

**Frontend coverage:** TODO (paste the summary table or the key percentages)

TODO: one or two honest sentences about what is and is not well covered.

## How TDD was applied

Each feature was built in Red -> Green -> Refactor steps, committed separately so the history tells the story:

1. `test: ... (red)`: a failing test that describes the behaviour
2. `feat: ... (green)`: the smallest implementation that makes it pass
3. `refactor: ...`: cleanup with the tests as a safety net

Browse it with `git log --oneline --reverse`. The backend was built slice by slice: health check, registration, login and auth middleware, events CRUD, search, booking, add seats, My Bookings and cancellation. The frontend followed the same pattern for the API client, authentication, events dashboard, booking dialog, My Bookings and the admin screens.

## Design decisions

- **Layered backend.** Business rules sit in services, data access in repositories, so each can be tested and changed on its own.
- **Atomic booking.** Reserving seats and creating the booking happen in one transaction, and the seat check is part of the `UPDATE` itself, so two simultaneous requests cannot oversell. A concurrency test covers this.
- **Safe cancellation.** A guarded update means a double cancel cannot return the seats twice.
- **Price snapshot.** The total is calculated and stored at booking time, so later price changes do not alter old bookings.
- **Backend decides `canCancel`.** The UI shows a Cancel button based on the server's answer instead of guessing from the clock.
- **Validation in two places.** Forms validate for fast feedback; the API validates everything again with Zod, because the API is the real gatekeeper.
- **Admin is enforced on the server.** The UI hides admin links from regular users, but the API returns `403` regardless.
- **Frontend ignores stale responses.** If a slow earlier search finishes after a newer one, its result is discarded.
- **One API client.** All requests go through a single module that adds the token, normalises errors and clears an expired token.

## Deployment

| Part | Host | Notes |
|---|---|---|
| Frontend | Vercel | Root directory `frontend`, Vite preset. `vercel.json` rewrites every path to `index.html` so client-side routes survive a refresh. |
| API | Render (free web service) | Builds from `backend/`, creates the database and seeds demo data on every start. |

| Setting | Where | Value |
|---|---|---|
| `VITE_API_URL` | Vercel | The Render service URL, no trailing slash. It is read at build time, so redeploy after changing it. |
| `CORS_ORIGIN` | Render | The Vercel site's origin: `https://event-ticket-booking-puce.vercel.app` |
| `JWT_SECRET` | Render | A generated random secret |
| `DATABASE_URL` | Render | `file:/tmp/eventhub.db` |

## Known limitations

- **The live demo database is temporary.** Render's free plan has an ephemeral filesystem, so the SQLite database is lost whenever the service restarts or sleeps, and the app re-seeds on start. A real deployment would use PostgreSQL.
- **Cold starts.** The free API sleeps after 15 minutes without traffic and takes about a minute to wake.
- **Money is stored as `Float`** because SQLite has no decimal type. With PostgreSQL I would use `Decimal` (or integer minor units).
- **The JWT is stored in `localStorage`.** That is simple, but readable by injected scripts if an XSS bug exists. An httpOnly cookie would be safer.
- **No rate limiting, refresh tokens or email verification.**
- **The admin table lists upcoming events only**, because it uses the same endpoint as the dashboard.
- **Date-only search filters are interpreted in UTC.**
- **Name and venue search** relies on SQLite's case-insensitive matching for ASCII text; PostgreSQL would need an explicit case-insensitive mode.

## My AI Usage

> This section is written in the first person and must be accurate. TODO: edit everything below until it is exactly true, remove this note, and fill in every TODO.

**Tools used:** Claude (Anthropic) through the claude.ai chat interface. TODO: list any other AI tool you used (for example GitHub Copilot or ChatGPT), or state that you used none.

**How I used them:**
- I used Claude to compare stack options, choose Node.js/TypeScript with Express, Prisma and SQLite, and plan the build as a step-by-step TDD roadmap.
- For each feature I asked Claude to draft the failing tests first and then the implementation. I ran the tests myself, committed the red and green steps separately, and reviewed the code before committing.
- I used Claude to explain error messages and suggest fixes.
- I used Claude to plan the deployment (Render and Vercel) and to draft the structure of this README.
- TODO: add anything else, and say what you did **not** use AI for.

**What I decided or changed myself:** TODO: give concrete examples, such as a rule you chose, an error message you reworded, a bug you found, or a refactor you did on your own.

**Mistakes the AI made and how I caught them:**
- During the cancellation step, the instructions left out an import. My test run failed with `ReferenceError: BookingStatus is not defined`, and the stack trace pointed to the exact line, so I could fix it and re-run the suite. After that I added a `typecheck` script so this kind of mistake is caught earlier.
- TODO: add other real examples, or anything you had to correct or double-check.

**Reflection:** TODO: write 4 to 6 sentences in your own words. How did AI change your speed and your understanding? What did you have to double-check? What would you do differently next time?

Every commit where AI helped carries a `Co-authored-by` trailer, and the complete, unedited chat history is in [`prompts/`](prompts/).

---

Built by [@hiraljj05](https://github.com/hiraljj05).
