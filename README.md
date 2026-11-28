# Ticketing system

Next.js and MUI frontend, NestJS API, and PostgreSQL. 

OpenAPI specification is in [openapi.yaml](./docs/openapi.yaml).

Database design Mermaid diagram in  [database.mmd](./docs/database.mmd).

## Set up

Run commands from the repository root.

### With Docker

With Docker running and the images `node:26.13.1-bookworm-slim` and `postgres:17.5` available locally:

```bash
docker compose up --build -d
```

NOTE: I have not used a slim PostgreSQL image because I was having issues fetching images, so I used what I already had locally. Feel free to change it to a smaller image.

### Without Docker

Install Node.js 26.13.1 or newer within version 26, and run PostgreSQL locally. Create the database using a PostgreSQL administrator account:

```sql
CREATE USER ticketing WITH PASSWORD 'ticketing_local_only';
CREATE DATABASE ticketing OWNER ticketing;
```

Then start both apps:

```bash
npm ci
npm run dev
```

The API defaults to PostgreSQL at `localhost:5432`, with database/user `ticketing` and password `ticketing_local_only`. Override these using `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, and `PGPASSWORD`.

To run only PostgreSQL in Docker, use `docker compose up -d db`, then run the apps with npm as above.

Open the frontend at <http://localhost:3000>. The API runs at <http://localhost:3001/api>. Schema and seed migrations run when the API starts. Demo login uses an email such as `alice@example.com`; authentication and payments are not production-ready.

Run `npm test`, `npm run lint`, and `npm run typecheck` to check the project. Tests use the configured database directly, defaulting to the local connection above; use `TRANSACTION_TEST_DATABASE_URL` for another connection. If an already-applied initial migration changes, the local database needs resetting.

## My approach

A shared inventory counter would be simple, but locking one row can become a bottleneck and does not naturally extend to allocated seating.

I chose individual ticket rows and row locks, including for unallocated tickets. This makes available tickets easy to select without calculating quantities from reservations, and provides a foundation for holding specific seats later. Reservation records are still checked for ownership and expiry. Relational databases suit this entity-based model; the performance trade-off needs testing at scale.

Confirmation currently changes a reservation's status, so reservations and orders effectively share one model. I would separate them to support better order history.

## How I worked

I started with the OpenAPI specification and database design, which evolved as requirements changed. I used `create-next-app` to initialise the project, installed MUI and Codex, and used Codex to build a basic template from my description and proposed API.

I wrote the main event and reservation modules largely manually while learning TypeScript and working through the more complex logic. I then used AI to help build other modules following the conventions already established.

## How I leveraged AI

- Generating the main frontend template with MUI.
- Reviewing the API specification and database design.
- Learning JavaScript/TypeScript practices, ORMs, and migrations.
- Creating seed data.
- Creating and decorating TypeORM entities
- Reviewing completed modules when completed and the final code.
- Building integration tests that pause a transaction to validate concurrency.
- Tidying this README.

## Review and risk

- **Concurrency and database design:** These deserve particular review because schema changes become harder once embedded. Individual ticket rows simplify handling unallocated tickets and future allocated seats consistently, but storage and locking performance need validation at scale. The intention is to archive past events.
- **Idempotency:** This is a basic implementation to prevent duplicate reservations. Payments would also need idempotency protection, potentially extending the wrapper to handle external payment processing and recovery.
- **Project conventions:** I would want the structure and practices reviewed against company standards so developers can move between projects with minimal effort.

## Test cases

- **Last-ticket concurrency:** Bob locks the last ticket during a paused reservation transaction, so Alice cannot reserve it either while his transaction is open or after he confirms it.
- **Expired reservation:** After Bob's hold expires, Alice can reserve and confirm the released ticket, while Bob can no longer confirm his old reservation.
- **Reservation idempotency:** Missing or invalid keys are rejected, failed claims roll back so their keys can be retried, concurrent or repeated requests create only one reservation (including with an uppercase pool ID), and reusing a key for a different quantity is rejected.

Run `npm test` from the repository root after installing dependencies with `npm ci` and starting PostgreSQL (for example, with `docker compose up -d db`). Tests start their own API instance, apply migrations, create temporary fixtures, and clean them up afterwards; you do not need to run the frontend or API separately. They default to the local test connection described above; set `TRANSACTION_TEST_DATABASE_URL` to use another database.


## Product question

A promoter tells you their last onsale oversold by 40 tickets. What do you ask them first, and why?

I would first ask which event and was it is a specific ticket type/pool that was oversold? This would be the minimal amount of information to be able to review the hisotry of the reservations/orders for that scenario.
