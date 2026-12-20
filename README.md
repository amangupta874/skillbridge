# SkillBridge

Full-stack student collaboration platform for discovering technical projects, ranking compatible teammates with an explainable matching engine, managing concurrency-safe team formation, and exchanging peer skills.

**Live App:** [skillbridge-seven-tau.vercel.app](https://skillbridge-seven-tau.vercel.app) · **API Health:** [skillbridge-6dhg.onrender.com/api/health](https://skillbridge-6dhg.onrender.com/api/health)

---

## Preview

| Project Discovery & Filters | Explainable Teammate Matching |
| --- | --- |
| ![Project discovery with search, filters and project cards](docs/screenshots/project-discovery.png) | ![Teammate match with a score breakdown and reasons](docs/screenshots/teammate-matches.png) |

| Skill Demand Trends (Desktop) | Skill Demand Trends (Mobile) |
| --- | --- |
| ![Skill trends table on desktop](docs/screenshots/skill-trends.png) | ![Skill trends stacked by skill on mobile](docs/screenshots/skill-trends-mobile.png) |

---

## Engineering Highlights

- **Concurrency-Safe Team Formation (`SELECT ... FOR UPDATE`):** Accepting a project application locks the parent project row inside a PostgreSQL transaction before checking `seatsTaken < maxTeamSize`, preventing two simultaneous requests from overfilling the final seat (verified with concurrent `Promise.all` integration tests).
- **Explainable Teammate Matching:** Pure scoring engine ([`scoreCandidate.js`](server/src/modules/matching/scoreCandidate.js)) ranks candidates `0–100` across skill coverage (`60%`), proficiency (`20%`), team gap-fill (`10%`), and learning alignment (`10%`), returning per-dimension breakdowns and human-readable reasons.
- **Database-Enforced Integrity (5NF PostgreSQL):** 19 normalized tables in [Prisma](server/prisma/schema.prisma) backed by raw PostgreSQL constraints ([`extra-constraints.sql`](server/prisma/extra-constraints.sql)): `CHECK` constraints, a partial unique index (`uq_active_exchange`) allowing duplicate exchanges only after closure, and a `skill_demand_supply` SQL view. Derived values (seat counts, match scores, unread counts, notification text) are computed rather than duplicated.
- **Session Auth & GitHub OAuth 2.0:** Passwords hashed with `bcryptjs` (cost 12) and timing-safe login comparison; opaque 32-byte session tokens stored in `HttpOnly` cookies (`sid`) with only SHA-256 hashes persisted in PostgreSQL. GitHub OAuth uses Authorization Code flow with `timingSafeEqual` CSRF `state` verification and verified-email matching.
- **API Hardening & Observability:** Layered Express 5 architecture (`routes → Zod validation → controller → service → Prisma`), Helmet security headers, `Origin` verification, auth rate limiting (`express-rate-limit`), structured Pino request-ID logging with credential/cookie redaction, and automatic expired-session cleanup.
- **Automated Quality Gate:** **320 automated tests** (197 server integration/unit tests against PostgreSQL + 123 React Testing Library client tests), ESLint, Oxlint, and production Vite builds enforced in GitHub Actions CI.

---

## Core Features

- **Profiles & Skill Catalogue:** Searchable catalogue of 74+ skills with alias resolution, proficiency levels, learning goals, interests, and external profile links.
- **Project Discovery & Lifecycle:** Multi-filter search (text, skills, category, difficulty, open seats, sort) synced with URL query params and role-gated status transitions (`DRAFT → OPEN → IN_PROGRESS → COMPLETED → ARCHIVED`).
- **Applications & Teammate Matching:** Full application review workflow (apply, withdraw, reopen, accept/reject) plus ranked candidate recommendations for project owners.
- **Peer Skill Exchanges:** Bidirectional skill-swap requests with role-based state transitions (`PENDING → ACCEPTED / REJECTED / CANCELLED → COMPLETED`).
- **Notifications & Skill Trends:** Transactional in-app notifications with dynamic message/link rendering, unread polling, and real-time supply-vs-demand analytics from `skill_demand_supply`.

---

## Architecture

Vercel hosts the React SPA and rewrites `/api/*` requests to the Express 5 API on Render, keeping browser requests on a single origin so `SameSite=Lax` `HttpOnly` session cookies work cleanly alongside CORS/Origin protections.

```mermaid
flowchart LR
  Browser[React 18 + Vite SPA] -->|Static assets & /api/*| Vercel[Vercel Edge + Rewrite]
  Vercel -->|Proxy /api/*| Express[Express 5 API on Render]
  Express --> Prisma[Prisma 6 ORM]
  Prisma --> PostgreSQL[(PostgreSQL 16 on Neon)]
```

### Project Structure

```text
client/src/
├── api/          Axios client (withCredentials) & typed API wrappers
├── components/   Reusable UI primitives, dialogs, SkillPicker, MatchCard, NotificationBell
├── context/      AuthProvider backed by TanStack Query (/auth/me)
├── layouts/      Auth & authenticated application shells
├── pages/        15+ routed views with URL-synced discovery & forms
└── schemas/      Zod client validation schemas

server/
├── prisma/       19-table schema, SQL migrations, extra-constraints.sql, catalogue & demo seeds
└── src/
    ├── config/       Env validation (Zod), Prisma client, Pino logger
    ├── middleware/   requireAuth, validate, originCheck, rateLimiters, errorHandler
    └── modules/      auth, oauth, users, skills, lookups, projects, applications, exchanges, matching, notifications, analytics
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, React Router, TanStack Query, Axios, React Hook Form, Zod, Tailwind CSS |
| **Backend** | Node.js 22, Express 5 (ES Modules), Zod, bcryptjs, Helmet, CORS, Express Rate Limit, Pino |
| **Database** | PostgreSQL 16, Prisma 6 (migrations, raw SQL constraints, transactions, views) |
| **Testing & CI** | Vitest, Supertest, React Testing Library, ESLint, Oxlint, GitHub Actions |
| **Deployment** | Vercel (Frontend + `/api` proxy), Render (Express API), Neon (Managed PostgreSQL) |

---

## Local Setup

### Prerequisites
- Node.js 22+
- PostgreSQL 16 (with `skillbridge_dev` and `skillbridge_test` databases)

### Installation & Run

```sh
git clone https://github.com/amangupta874/skillbridge.git
cd skillbridge
npm ci

cp server/.env.example server/.env
cp server/.env.test.example server/.env.test
```

Update `DATABASE_URL` in `server/.env` (`skillbridge_dev`) and `server/.env.test` (`skillbridge_test`), with `CLIENT_ORIGIN=http://localhost:5173`. Optional GitHub sign-in uses `OAUTH_GITHUB_CLIENT_ID` and `OAUTH_GITHUB_CLIENT_SECRET`.

```sh
cd server
npx prisma generate
npx prisma migrate dev
npx dotenv run -f .env.test -- prisma migrate deploy
npm run db:seed
cd ..

npm run dev
```

- **Frontend:** `http://localhost:5173` (Vite proxies `/api` to `:4000`)
- **API:** `http://localhost:4000`

### Verification Suite

Run lint (`eslint` + `oxlint`), all 320 server + client tests, and the client production build:

```sh
test_database_url="$(env -u DATABASE_URL node --env-file=server/.env.test -p 'process.env.DATABASE_URL')"
DATABASE_URL="${test_database_url:?Set DATABASE_URL in server/.env.test}" npm run verify
unset test_database_url
```

---

## Documentation

- [API Reference](docs/api.md) — endpoints, request/response envelopes, validation & error codes
- [OAuth 2.0 Walkthrough](docs/OAUTH.md) — GitHub Authorization Code flow, CSRF `state`, and security design
- [Server Code Tour](docs/CODE_TOUR.md) & [Client Code Tour](docs/CODE_TOUR_CLIENT.md) — module-by-module architecture notes
- [Deployment Runbook](docs/DEPLOYMENT_RUNBOOK.md) — Neon, Render, and Vercel configuration
- [Security Notes](docs/security-notes.md) & [Performance Notes](docs/performance-notes.md) — security review & SQL `EXPLAIN ANALYZE` query plans

---

## Contributors

| Contributor | Role | Focus Areas | GitHub |
| --- | --- | --- | --- |
| **Aman Gupta** | Backend & Project Lead | Express 5 API, PostgreSQL/Prisma 5NF schema, `FOR UPDATE` concurrency control, server-side sessions, GitHub OAuth 2.0, integration tests, Render & Neon deployment | [@amangupta874](https://github.com/amangupta874) |
| **Prateek Gupta** | Frontend Developer | React 18 + Vite UI, React Query state & routing, responsive design system, project/matching/exchange workflows, client tests | [@prateeekbuilds](https://github.com/prateeekbuilds) |
