# EventHub: Event Ticket Booking System

A full-stack event ticket booking app built test-first (TDD). Users can browse and search upcoming events, book tickets, and cancel bookings. Admins can create, edit and delete events and add seats.

**Live demo:** <link, if deployed> · **Repo:** <link>

## Features
- Register and log in (JWT authentication, bcrypt-hashed passwords)
- Browse upcoming events; search by name, venue, category, date range and price range
- Book tickets (choose a count; sold-out and started events are disabled)
- My Bookings with cancel (own bookings only, before the event starts, seats returned)
- Admin: add, edit and delete events (unique event codes) and add seats

## Tech stack
| Layer | Technology |
|---|---|
| Backend | Node.js, TypeScript, Express, Prisma, SQLite, Zod, JWT, bcrypt |
| Backend tests | Jest, Supertest |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router |
| Frontend tests | Vitest, React Testing Library |

## Project structure
```
backend/   Express API (routes -> controllers -> services -> repositories)
frontend/  React single-page app
docs/      Screenshots
prompts/   Raw AI chat history
```

## Run it locally

Requirements: Node.js <version>, npm.

### Backend
```bash
cd backend
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npx prisma generate
npx prisma db push
npm run seed                # creates an admin and sample events
npm run dev                 # http://localhost:4000
```
Demo admin (local only): `admin@example.com` / `Admin12345`. Register a normal user in the app.

### Frontend
```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxies /api to the backend)
```

### Environment variables
| Variable | Where | Purpose |
|---|---|---|
| `DATABASE_URL` | backend | SQLite file, e.g. `file:./dev.db` |
| `JWT_SECRET` | backend | Secret used to sign tokens. Use a long random value outside local use. |
| `PORT` | backend | API port (default 4000) |
| `VITE_API_URL` | frontend | API base URL in production (empty in development) |

## API
All endpoints except register and login need `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create an account |
| POST | `/api/auth/login` | public | Get a JWT |
| GET | `/api/auth/me` | user | Current user |
| GET | `/api/events` | user | Upcoming events |
| GET | `/api/events/search` | user | Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| POST | `/api/events` | admin | Create event |
| PUT | `/api/events/:id` | admin | Update event (not seats) |
| DELETE | `/api/events/:id` | admin | Delete event (409 if it has bookings) |
| POST | `/api/events/:id/add-seats` | admin | Add seats |
| POST | `/api/events/:id/book` | user | Book `{ "tickets": n }` |
| GET | `/api/bookings/me` | user | My bookings |
| POST | `/api/bookings/:id/cancel` | owner | Cancel a booking |

## Testing
```bash
cd backend && npm test          # add :cov for coverage (npm run test:cov)
cd frontend && npm test
```

### Test report
<Paste the real summary lines from both runs: suites, tests, pass/fail, time.>

**Backend coverage:** <paste table or key numbers>
**Frontend coverage:** <paste table or key numbers>

<One or two honest sentences about what is and isn't well covered.>

## How TDD was applied
Each feature was built in Red -> Green -> Refactor commits, visible in `git log`: a failing test is committed first (`test: ... (red)`), then the implementation (`feat: ... (green)`), then refactors. Backend business rules (unique codes, ticket limits, no past bookings, cancellation rules, no overselling) are covered by API-level tests.

## Design decisions
- **Layered backend** (routes, controllers, services, repositories) so business rules live in services and are easy to test.
- **Atomic booking:** reserving seats and creating the booking run in one transaction, and the seat check is part of the UPDATE, so concurrent requests cannot oversell.
- **Cancellation** uses a guarded update so a double cancel cannot return seats twice.
- **Price snapshot:** the total is calculated at booking time and stored, so later price changes don't alter old bookings.
- **Backend computes `canCancel`** so the UI never has to guess rules from the clock.
- **Frontend ignores stale responses** so a slow earlier search can't overwrite newer results.

## Known limitations
- SQLite is used for easy setup. For production I would use PostgreSQL (and `Decimal` for money instead of `Float`).
- The JWT is kept in `localStorage`, which is simple but exposed if an XSS bug exists. An httpOnly cookie would be safer.
- No rate limiting, refresh tokens or email verification.
- The admin table shows upcoming events only.
- Date-only search filters are interpreted in UTC.
- <Add anything else you know is missing.>

## Screenshots
| | |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Book dialog](docs/screenshots/book-dialog.png) |
| ![My bookings](docs/screenshots/my-bookings.png) | ![Admin](docs/screenshots/admin.png) |

## My AI Usage

**Tools used:** <list every tool, e.g. Claude (Anthropic) via the claude.ai chat interface>

**How I used them:**
<Write this in your own words. Draft below, then edit so it is exactly true.>
- Used Claude to compare stack options and to plan the order of work as a TDD roadmap.
- For each feature, asked Claude to draft the failing tests first, then the implementation. I ran the tests, committed the red and green steps separately, and reviewed the code before committing.
- Used Claude to explain error messages and suggest fixes, for example <your real example>.
- Used Claude to draft the README structure; I filled in the results, screenshots and this section myself.
- <Anything else, including other tools such as Copilot, and anything you did NOT use AI for.>

**What I changed or decided myself:** <Concrete examples: a rule you chose, a message you reworded, a bug you found, a refactor you did on your own.>

**Mistakes the AI made and how I caught them:** <Be specific. For example: a missing import in the cancellation code that the test run exposed as a ReferenceError.>

**Reflection:** <4 to 6 sentences in your own words. How did AI change your speed and your understanding? What did you have to double-check? What would you do differently?>

All commits where AI helped carry a `Co-authored-by` trailer. The full chat history is in `prompts/`.