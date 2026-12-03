# SkillBridge

Students can have a hard time finding project teammates with the skills they need, or peers who can teach them something new. SkillBridge brings student profiles, project discovery, team applications, explainable teammate matching, and peer skill exchanges into one collaboration platform. It is a two-student capstone for Advanced Programming and Data Engineering.

**Live app:** [skillbridge-seven-tau.vercel.app](https://skillbridge-seven-tau.vercel.app)

**API health:** [skillbridge-6dhg.onrender.com/api/health](https://skillbridge-6dhg.onrender.com/api/health)

## Table of contents

- [Overview](#overview)
- [Problem statement](#problem-statement)
- [Features](#features)
- [Demo](#demo)
- [Demo and screenshots](#demo-and-screenshots)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Folder structure](#folder-structure)
- [Frontend](#frontend)
- [Backend](#backend)
- [Database](#database)
- [API documentation](#api-documentation)
- [Documentation](#documentation)
- [Prerequisites](#prerequisites)
- [Installation and setup](#installation-and-setup)
- [Environment variables](#environment-variables)
- [Run locally](#run-locally)
- [How to use](#how-to-use)
- [Testing](#testing)
- [Deployment](#deployment)
- [Security decisions](#security-decisions)
- [Core Engineering Team](#core-engineering-team)
- [Future improvements](#future-improvements)
- [Known limitations](#known-limitations)
- [Acknowledgements and AI usage](#acknowledgements-and-ai-usage)

## Overview

SkillBridge is a student collaboration platform built as a two-student capstone for Advanced Programming and Data Engineering. It brings project discovery, teammate matching, team applications, and peer skill exchange into one place.

## Problem statement

Students may have difficulty finding teammates with the skills a project needs, or finding peers who can help them learn. SkillBridge lets students describe what they know and want to learn, find projects and people, and coordinate project teams and skill exchanges.

## Features

- Student accounts with server-side sessions and editable profiles, skills, learning goals, interests, and links.
- Password sign-in and optional GitHub OAuth sign-in, linked to the same student account and session.
- Searchable skill catalogue with categories and aliases.
- Project creation, editing, discovery filters, and project status changes.
- Applications and team formation. Accepting an application locks the project row while checking capacity, so simultaneous accepts cannot take the same last seat.
- Peer skill exchanges with participant-specific actions and state transitions.
- Ranked teammate suggestions with a score breakdown and plain-language reasons.
- In-app notifications, unread counts, and read actions.
- Aggregated skill demand data from the `skill_demand_supply` SQL view.
- Dashboard shortcuts and recent notifications.
- Skill trends showing open-project demand, skills students know, and skills they want to learn.

## Technology stack

Versions below are the package manifest ranges; Node and PostgreSQL versions are taken from the engine/CI configuration.

| Area | Packages and versions |
|---|---|
| Runtime and database | Node.js `>=22` (CI uses 22); PostgreSQL 16 |
| Server | Express `^5.3.0`, Prisma and `@prisma/client` `^6.19.3`, Zod `^4.6.7` |
| Server security and logging | bcryptjs `^3.0.3`, helmet `^8.3.0`, cors `^2.8.6`, cookie-parser `^1.4.7`, express-rate-limit `^8.7.1`, pino `^10.4.0`, pino-http `^11.0.0`, dotenv `^18.0.9` |
| Client | React and React DOM `^18.3.1`, Vite `^8.3.4`, React Router DOM `^7.18.7`, TanStack Query `^5.104.5`, axios `^1.20.0`, react-hook-form `^7.91.0`, `@hookform/resolvers` `^5.9.2`, Zod `^4.6.7`, Tailwind CSS and `@tailwindcss/vite` `^4.3.3` |
| Quality | Vitest `^5.0.5`, Supertest `^7.3.1`, Testing Library `^16.3.3`, oxlint `^1.88.0`, ESLint `^9`, GitHub Actions |

## Architecture

The browser runs a React single-page app. Vercel serves the client and rewrites `/api/*` requests to the Express API on Render. The API validates requests, runs authorization and business rules in feature services, and uses Prisma to access PostgreSQL on Neon. The API is a modular monolith; the browser never accesses the database directly.

```mermaid
flowchart LR
  Browser[Browser: React 18 and Vite app] -->|page assets| Vercel[Vercel static frontend]
  Browser -->|/api requests| Vercel
  Vercel -->|rewrite /api/*| Express[Express 5 API on Render]
  Express --> Prisma[Prisma 6]
  Prisma --> PostgreSQL[(PostgreSQL 16 on Neon)]
```

The database has 19 tables. This diagram shows the main columns and foreign-key relationships; `id` is the primary key unless a composite key is shown.

```mermaid
erDiagram
  COLLEGES {
    int id PK
    string name
  }
  USERS {
    string id PK
    string email
    string password_hash
    string full_name
    int college_id FK
  }
  USER_LINKS {
    string user_id PK
    enum link_type PK
    string url
  }
  SESSIONS {
    string id PK
    string user_id FK
    datetime expires_at
  }
  OAUTH_ACCOUNTS {
    string provider PK
    string provider_account_id PK
    string user_id FK
    datetime created_at
  }
  SKILL_CATEGORIES {
    int id PK
    string name
  }
  SKILLS {
    int id PK
    string name
    int category_id FK
  }
  SKILL_ALIASES {
    string alias PK
    int skill_id FK
  }
  USER_SKILLS {
    string user_id PK
    int skill_id PK
    enum level
  }
  USER_LEARNING_GOALS {
    string user_id PK
    int skill_id PK
  }
  INTERESTS {
    int id PK
    string name
  }
  USER_INTERESTS {
    string user_id PK
    int interest_id PK
  }
  PROJECT_CATEGORIES {
    int id PK
    string name
  }
  PROJECTS {
    string id PK
    string owner_id FK
    int category_id FK
    enum status
    int max_team_size
  }
  PROJECT_SKILLS {
    string project_id PK
    int skill_id PK
    enum min_level
  }
  PROJECT_APPLICATIONS {
    string id PK
    string project_id FK
    string applicant_id FK
    enum status
  }
  PROJECT_MEMBERS {
    string project_id PK
    string user_id PK
    datetime joined_at
  }
  SKILL_EXCHANGES {
    string id PK
    string sender_id FK
    string recipient_id FK
    int offered_skill_id FK
    int requested_skill_id FK
    enum status
  }
  NOTIFICATIONS {
    string id PK
    string recipient_id FK
    enum type
    string application_id FK
    string exchange_id FK
    boolean is_read
  }

  COLLEGES ||--o{ USERS : college
  USERS ||--o{ USER_LINKS : links
  USERS ||--o{ SESSIONS : sessions
  USERS ||--o{ OAUTH_ACCOUNTS : external_accounts
  SKILL_CATEGORIES ||--o{ SKILLS : groups
  SKILLS ||--o{ SKILL_ALIASES : aliases
  USERS ||--o{ USER_SKILLS : knows
  SKILLS ||--o{ USER_SKILLS : known_skill
  USERS ||--o{ USER_LEARNING_GOALS : wants
  SKILLS ||--o{ USER_LEARNING_GOALS : goal_skill
  USERS ||--o{ USER_INTERESTS : has
  INTERESTS ||--o{ USER_INTERESTS : interest
  USERS ||--o{ PROJECTS : owns
  PROJECT_CATEGORIES ||--o{ PROJECTS : category
  PROJECTS ||--o{ PROJECT_SKILLS : needs
  SKILLS ||--o{ PROJECT_SKILLS : required_skill
  PROJECTS ||--o{ PROJECT_APPLICATIONS : receives
  USERS ||--o{ PROJECT_APPLICATIONS : applies
  PROJECTS ||--o{ PROJECT_MEMBERS : includes
  USERS ||--o{ PROJECT_MEMBERS : joins
  USERS ||--o{ SKILL_EXCHANGES : sends
  USERS ||--o{ SKILL_EXCHANGES : receives
  SKILLS ||--o{ SKILL_EXCHANGES : offered
  SKILLS ||--o{ SKILL_EXCHANGES : requested
  USERS ||--o{ NOTIFICATIONS : receives
  PROJECT_APPLICATIONS ||--o{ NOTIFICATIONS : application_reference
  SKILL_EXCHANGES ||--o{ NOTIFICATIONS : exchange_reference
```

### Normalization

Independent many-to-many facts are kept in junction tables such as `user_skills`, `user_interests`, and `project_skills`, rather than repeated in profile or project rows. This is the schema's 5NF-oriented decomposition: each table records one kind of fact and keys constrain duplicate relationships. Derived values are computed when needed: team size and seats, match scores, unread counts, and notification message/link text are not stored as snapshots.

## Folder structure

```text
client/src/api/          API client functions
client/src/components/   Shared UI components
client/src/context/      Authentication context
client/src/layouts/      App and auth layouts
client/src/pages/        Route pages
client/src/schemas/      Client form schemas
server/prisma/           Prisma schema, migrations, and seed scripts
server/src/modules/      Feature routes, schemas, controllers, services, tests
server/src/middleware/   Authentication, validation, origin, and error handling
server/tests/            Shared server test helpers
docs/                    API, deployment, design, and project documentation
scripts/                 Local demonstration utilities
```

## Frontend

The client is a React single-page application. React Router defines routes, TanStack Query loads and updates server data, Axios sends API requests with session credentials, and React Hook Form with Zod handles form input. Vite serves the local development app and builds the static production files.

## Backend

The API uses Express 5 and JavaScript ES modules. Feature modules cover authentication, users, skills and lookups, projects, applications, exchanges, matching, notifications, and skill demand analytics. Zod validates request data, services enforce authorization and business rules, and Prisma accesses PostgreSQL.

## Database

PostgreSQL stores student, skill, project, application, exchange, session, and notification records. Prisma schema and migrations are in `server/prisma/`. The `skill_demand_supply` view aggregates known skills, learning goals, and open-project demand. Team seats, match scores, unread counts, and notification message/link text are derived rather than stored as duplicate state.

## API documentation

See the [API reference](docs/api.md) for mounted endpoints, authentication, request fields, response shapes, and examples. The root API prefix is `/api`; the health check is `GET /api/health`.

## Documentation

- [API reference](docs/api.md) — endpoints, request fields, response shapes, and examples.
- [OAuth 2.0 walkthrough](docs/OAUTH.md) — GitHub sign-in flow, configuration, and security decisions.
- [Server code tour](docs/CODE_TOUR.md) and [client code tour](docs/CODE_TOUR_CLIENT.md) — module maps and implementation notes.
- [Deployment runbook](docs/DEPLOYMENT_RUNBOOK.md) — hosting configuration, release steps, and health checks.
- [Demo script](docs/DEMO_SCRIPT.md) — prepared data and a walkthrough of the main workflows.
- [Design system](docs/DESIGN_SYSTEM.md) — interface colors, typography, components, and layout rules.
- [Security notes](docs/security-notes.md) — security review findings and dependency advisories.
- [Performance notes](docs/performance-notes.md) — database query plans and performance observations.
- [Stage 1 design document](docs/reference/SkillBridge_Stage1_Design_Document.pdf) — original project design, including the ER diagram and data-flow diagrams.
- [Screenshots](docs/screenshots/) — screenshots of discovery, matching, and skill trends.

## Prerequisites

- Node.js 22 or newer (CI uses Node.js 22)
- PostgreSQL 16 with `skillbridge_dev` and `skillbridge_test` databases
- Git and npm

## Installation and setup

```sh
git clone https://github.com/amangupta874/skillbridge.git
cd skillbridge
npm ci
cp server/.env.example server/.env
cp server/.env.test.example server/.env.test
```

Set `DATABASE_URL` in `server/.env` to the development database and in `server/.env.test` to the separate test database. Keep both files private.

The API also requires `CLIENT_ORIGIN` in both files. For local use, set it to `http://localhost:5173`.

## Environment variables

The API reads `server/.env` for development and `server/.env.test` during tests. The client can use `client/.env` only when the API is on a different origin; the recommended local proxy and deployed Vercel rewrite leave `VITE_API_URL` empty.

Example shape with local placeholders (never commit real credentials):

```dotenv
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/skillbridge_dev
CLIENT_ORIGIN=http://localhost:5173
SESSION_DAYS=7
COOKIE_SAMESITE=lax
LOG_LEVEL=info
```

For `server/.env.test`, use `NODE_ENV=test` and the separate `skillbridge_test` database. Do not run tests against production data.

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development`, `test`, or `production`; defaults to `development`. |
| `PORT` | API listen port; defaults to `4000` locally. The host supplies it in production. |
| `DATABASE_URL` | PostgreSQL connection string; required. Use a separate test database. |
| `CLIENT_ORIGIN` | Exact frontend origin allowed by CORS and the state-changing request origin check; required. |
| `SESSION_DAYS` | Session lifetime in days; defaults to `7`. |
| `COOKIE_SAMESITE` | Session cookie policy (`lax`, `strict`, or `none`); defaults to `lax`. |
| `LOG_LEVEL` | Pino log level; defaults to `info`. |
| `OAUTH_GITHUB_CLIENT_ID` | Optional GitHub OAuth app client ID. Set with the secret below to enable the GitHub button. |
| `OAUTH_GITHUB_CLIENT_SECRET` | Optional GitHub OAuth app secret. Store it in the API host's private environment settings, never in source control. |
| `VITE_API_URL` | Optional full API base ending in `/api`; leave empty to use the Vite or Vercel proxy. |

## Run locally

Apply the development migration, migrate the separate test database, and seed the development catalogue. Then start the frontend and API together:

```sh
cd server
npx prisma generate
npx prisma migrate dev
npx dotenv run -f .env.test -- prisma migrate deploy
npm run db:seed
cd ..
npm run dev
```

The client runs at `http://localhost:5173` and the API at `http://localhost:4000`. To run the project quality gate, pass the test database URL. This ensures Prisma starts with the test database even when a test imports it before the API configuration loads.

```sh
test_database_url="$(env -u DATABASE_URL node --env-file=server/.env.test -p 'process.env.DATABASE_URL')"
DATABASE_URL="${test_database_url:?Set DATABASE_URL in server/.env.test}" npm run verify
unset test_database_url
```

`verify` runs lint, server and client tests, and the client production build.

## How to use

1. Register and complete your profile with skills, interests, and learning goals.
2. Browse open projects or search for people by skill.
3. Create a project or apply to join one. Project owners review applications and manage the team.
4. View teammate suggestions for a project and compare their score breakdown and reasons.
5. Send or respond to peer skill exchange requests, then follow updates in notifications.
6. Review skill trends drawn from open-project demand and student profiles.

## Tests

Server integration tests use Vitest, Supertest, and a real PostgreSQL test database. They cover routes, validation, authorization, state changes, notifications, and the simultaneous last-seat accept case. Client tests use Vitest and Testing Library. CI provisions PostgreSQL 16, generates the Prisma client, applies migrations, and runs `npm run verify` on pushes to `main` and pull requests.

The latest verification run found **197 server tests and 123 client tests (320 total)**; lint and the Vite production build also passed.

## Deployment

The frontend is hosted on Vercel, the Express service on Render, and PostgreSQL on Neon. Vercel proxies `/api/*` to Render so browser requests use the frontend origin for session cookies. Render runs Prisma migrations during its build. See the [deployment runbook](docs/DEPLOYMENT_RUNBOOK.md) for environment settings, release steps, and health checks. Free hosting can sleep while idle.

## Security decisions

- Passwords are hashed with bcryptjs at cost 12. Session tokens are random; only their SHA-256 hashes are stored. The `sid` cookie is `httpOnly`, expires with the session, and is `Secure` in production.
- Services check ownership, membership, and participation for protected actions. UI visibility is not treated as authorization.
- Application acceptance uses a transaction and a PostgreSQL row lock before rechecking project status and available seats.
- Zod validates request bodies, query strings, and parameters. Authenticated routes use session checks, and login/register requests are rate limited.
- Helmet sets security headers, CORS is limited to `CLIENT_ORIGIN`, and state-changing browser requests with an `Origin` header are checked against that origin.
- Pino redacts credentials and cookies from logs; public profiles do not include email addresses.
- GitHub OAuth uses a random `state` value checked on callback, a server-only client secret, a server-to-server code exchange, and a short-lived state cookie. The access token is used to read the GitHub profile and is not stored. OAuth callbacks and starts are rate limited, only verified primary email is used, and provider error text is not returned in redirects. OAuth details and the code map are in [docs/OAUTH.md](docs/OAUTH.md).

## Demo

See [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) for the demo workflow and seeded accounts. The simultaneous last-seat scenario is available in [`scripts/concurrency-demo.mjs`](scripts/concurrency-demo.mjs); it expects the demo data and `API_URL` and `DEMO_PASSWORD` environment variables.

## Demo and screenshots

These screenshots use local demo records and the real API.

| Project discovery | Teammate matching |
| --- | --- |
| ![Project discovery with search, filters and project cards](docs/screenshots/project-discovery.png) | ![Teammate match with a score breakdown and reasons](docs/screenshots/teammate-matches.png) |

| Skill trends on desktop | Skill trends on mobile |
| --- | --- |
| ![Skill trends table on desktop](docs/screenshots/skill-trends.png) | ![Skill trends stacked by skill on mobile](docs/screenshots/skill-trends-mobile.png) |

The trends page uses the `skill_demand_supply` SQL view. The data engineering analysis is in [the query plan notes](docs/performance-notes.md).

## Core Engineering Team

| Contributor | Role | Scope and engineering contributions | GitHub profile |
| --- | --- | --- | --- |
| Prateek Gupta | Frontend developer · teammate | React and Vite client, page and component design, responsive UI, project and application workflows, API integration, and client tests. | [@prateeekbuilds](https://github.com/prateeekbuilds) |
| Aman Gupta | Backend developer · project owner | Express API and feature services, session and GitHub OAuth authentication, Prisma and PostgreSQL schema and migrations, authorization and business rules, server integration tests, and deployment work. | [@amangupta874](https://github.com/amangupta874) |

## Future improvements

- Add password reset and email notifications.
- Add an administrative role and moderation tools.
- Continue improving accessibility and mobile usability based on user feedback.

## Known limitations

- There is no password reset or email sending.
- Free hosting may sleep when idle.
- There is no admin role or admin panel.

## Acknowledgements and AI usage

The project uses React, React DOM, Vite, Tailwind CSS, React Router, TanStack Query, axios, react-hook-form, `@hookform/resolvers`, Zod, Express, Prisma, PostgreSQL, pino, pino-http, helmet, cors, cookie-parser, express-rate-limit, bcryptjs, dotenv, Vitest, Supertest, Testing Library, oxlint, ESLint, Prettier, and GitHub Actions.

Claude by Anthropic was used for design and documentation. The interface mockups were designed with Google Stitch and implemented by the team with Codex's help. All code was reviewed and tested by the team.
