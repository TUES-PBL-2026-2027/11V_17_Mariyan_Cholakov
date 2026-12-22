# Deuce

Find someone at your level, play, and see where you stand.

Deuce is a community for hobby tennis players in Sofia. Amateur players organise their games in Viber, WhatsApp and Facebook groups, where "anyone up for tomorrow at 18:00?" gets buried, nobody knows the level of whoever replies, and nobody knows who is actually better. Deuce plugs into those chats: post a game, share the link to your group, play, confirm the score, and watch your rating and the leaderboards move.

*Deuce* is 40–40 in tennis: two players exactly level.

## Features

- **Profiles:** sign in with Google or email and password. Your self-rated NTRP level (2.5–5.0) seeds your rating.
- **Game posts:** post a game at a club with a level range, share the link with a preview card, and let others join. The feed shows open games within 5 km.
- **Groups:** invite links, members and admins, a leaderboard per group, and past results entered by an admin.
- **Matches:** the score is entered set by set and the opponent confirms it. Disputes are settled by a group admin, and a match is confirmed automatically after 48 hours.
- **Rating:** Glicko-2 with the margin of victory taken into account, a provisional period for new players, and the full rating history.
- **Rankings:** Sofia-wide, by district, by age group (35+, 45+, 55+) and by group.
- **Reliability and notifications:** no-shows and late cancellations lower a player's score, and in-app notifications tell you when something needs you.
- **Doubles:** friendly games for four players that never touch the rating.
- **Tournaments (bonus):** seeding from ratings, single elimination or round robin, and court scheduling without clashes.

## Stack

| Part | Technology |
|---|---|
| Backend | Java 25, Spring Boot 4 (Web, Security + JWT, Data JPA, Validation, Scheduling) |
| Database | PostgreSQL 16 + PostGIS, Flyway migrations |
| Frontend | Next.js (App Router), TypeScript, Tailwind, installable PWA |
| Tests | JUnit 5, AssertJ, Testcontainers, ArchUnit |
| Infrastructure | Docker, Kubernetes (Minikube), GitHub Actions |

All business logic lives in the Java backend. The frontend only shows data and calls the REST API.

## Architecture

The backend is packaged by feature (`user`, `group`, `game`, `match`, `rating`, `ranking`, `reliability`, `club`, `notification`, `tournament`), and every feature is layered the same way:

```
web (controllers, DTOs) → service (use cases) → domain (entities, rules) ← repository (Spring Data)
```

Dependencies only point that way, and an ArchUnit test fails the build if they don't. Three design patterns solve real problems in the code:

- **State:** the match lifecycle (awaiting confirmation, confirmed, disputed, resolved, voided).
- **Strategy:** ranking scopes (city, district, age group, group) and tournament formats.
- **Observer:** a confirmed match publishes an event, and the rating, reliability and notifications react to it on their own.

The full write-up is in [`docs/CODING.md`](docs/CODING.md).

## Repository

```
backend/    Spring Boot API (Maven) and Flyway migrations
frontend/   Next.js app
docs/       plans, code rules, database schema, design
```

| Document | What it holds |
|---|---|
| [`docs/BACKEND.md`](docs/BACKEND.md) | Phase 2 plan: the backend split into parts, with progress |
| [`docs/CODING.md`](docs/CODING.md) | Code rules: architecture, SOLID, patterns, clean code, testing |
| [`docs/schema.sql`](docs/schema.sql) | The full database schema (19 tables) |
| [`docs/INFRA.md`](docs/INFRA.md) | Docker, Kubernetes and CI/CD plan |

## Running locally

You need JDK 25 and Docker Desktop (running). Maven comes with the project (`mvnw`).

1. Create your settings file and put a database password in it, and a `JWT_SECRET` of at least 32 characters (`openssl rand -base64 48` makes one). `GOOGLE_CLIENT_ID` is optional; without it only Google sign-in is off:

   ```sh
   cp .env.example .env
   ```

2. Start the database, with the same password (only the first time; later `docker start deuce-db`):

   ```sh
   docker run -d --name deuce-db -p 127.0.0.1:5432:5432 \
     -e POSTGRES_DB=deuce -e POSTGRES_USER=deuce -e POSTGRES_PASSWORD=<password> \
     -v deuce-db-data:/var/lib/postgresql/data postgis/postgis:16-3.4
   ```

3. Start the backend and check it on http://localhost:8080/actuator/health:

   ```sh
   cd backend
   ./mvnw spring-boot:run
   ```

Run all tests and the format check with `./mvnw verify`; `./mvnw spotless:apply` formats the code.

## Status

Phase 2 (backend) is in progress until 28.12.2026. See [`docs/BACKEND.md`](docs/BACKEND.md) for what is done.
