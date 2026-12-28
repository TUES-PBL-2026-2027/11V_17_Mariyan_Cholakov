# Deuce

Find someone at your level, play, and see where you stand.

Deuce is a community for hobby tennis players in Sofia. Amateur players organise their games in Viber, WhatsApp and Facebook groups, where "anyone up for tomorrow at 18:00?" gets buried, nobody knows the level of whoever replies, and nobody knows who is actually better. Deuce plugs into those chats: post a game, share the link to your group, play, confirm the score, and watch your rating and the leaderboards move.

*Deuce* is 40–40 in tennis: two players exactly level.

## Features

- **Profiles:** sign in with Google or email and password. Your self-rated NTRP level (2.5–5.0) seeds your rating.
- **Game posts:** post a game at a club with a level range, share the link with a preview card, and let others join. The feed shows the open games in the city and can be narrowed by distance, level and date.
- **Groups:** invite links, members and admins, a leaderboard per group, and past results entered by an admin.
- **Matches:** the score is entered set by set and the opponent confirms it. If they disagree they settle it between themselves or the match does not count, and a score nobody answers is accepted after 48 hours.
- **Rating:** Glicko-2 with the margin of victory taken into account, a provisional period for new players, and the full rating history.
- **Rankings:** Sofia-wide, by district, by age group (35+, 45+, 55+) and by group.
- **Notifications:** the app tells you when something needs you.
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

```mermaid
flowchart TB
    ui["Next.js frontend"] -->|"HTTP + JSON"| web
    subgraph backend["Spring Boot backend"]
        web["web: controllers, requests"] --> service["service: use cases, transactions"]
        service --> domain["domain: entities, rules"]
        service --> repository["repository: queries"]
        repository --> domain
    end
    repository --> db[("PostgreSQL + PostGIS")]
```

- **web** turns an HTTP request into a method call and the result into JSON. It makes no decisions.
- **service** holds one method per thing a user can do and runs it in a transaction.
- **domain** holds the rules: which scores are valid, who may confirm, how a rating changes. It knows nothing about HTTP or SQL.
- **repository** is the only layer that talks to the database.

The code is packaged by feature, and each feature has these layers inside. A feature may use another feature's services and domain, never its repositories:

```mermaid
flowchart TB
    player --> match & game
    ranking --> group & club & rating
    match --> game & group
    game --> group & club & rating
    group --> user
    notification --> user
    user --> club & rating
```

The diagram leaves out the direct use of `user` where a feature already reaches it through another one, and the direct link from `player` to `rating`. `common` holds what every feature shares: events, error handling, security and the clock.

An [ArchUnit test](backend/src/test/java/bg/deuce/ArchitectureTest.java) fails the build if a layer or a feature uses something it shouldn't, or if two features depend on each other in a circle.

## Design patterns

### State: the life of a match

```mermaid
stateDiagram-v2
    [*] --> AwaitingConfirmation: score entered
    AwaitingConfirmation --> Confirmed: opponent confirms, or 48 hours pass
    AwaitingConfirmation --> Disputed: opponent proposes another score
    AwaitingConfirmation --> Voided: opponent says it was not played
    Disputed --> Resolved: other side accepts, or 48 hours pass
    Disputed --> Voided: other side rejects
    Confirmed --> [*]
    Resolved --> [*]
    Voided --> [*]
```

- **Problem:** every action on a match is allowed in some statuses and forbidden in others. With `if (status == ...)` checks in every service, the same rule is written in many places and one of them is soon forgotten.
- **Pattern:** each status has its own state object. The `MatchState` interface refuses every action by default, and a state overrides only the ones it allows. `Match` passes each call to its current state.
- **Why it fits:** the rules for one status are in one small class. A forbidden action is refused without anyone writing a check for it.
- **Where:** [`MatchState`](backend/src/main/java/bg/deuce/match/domain/MatchState.java) with `AwaitingConfirmation`, `Confirmed`, `Disputed`, `Resolved` and `Voided`; [`MatchStatus`](backend/src/main/java/bg/deuce/match/domain/MatchStatus.java) links the value in the database to its state.

### Strategy: the leaderboards

- **Problem:** the same leaderboard is shown for the whole city, a district, an age group or a group. Only the choice of players differs, but one method with a `switch` would grow with every new leaderboard.
- **Pattern:** each leaderboard is a class that implements `RankingScope` and says which players it ranks. `RankingService` picks one by the `scope` in the request.
- **Why it fits:** a new leaderboard is one new class. Spring finds it by itself, and `RankingService` doesn't change.
- **Where:** [`RankingScope`](backend/src/main/java/bg/deuce/ranking/service/RankingScope.java) with `CityScope`, `DistrictScope`, `AgeGroupScope` and `GroupScope`.

### Observer: what follows a confirmed match

- **Problem:** a confirmed match changes both ratings, and players are told about joins, scores and disputes. If the match code called those features directly, it would depend on all of them and change with every new reaction.
- **Pattern:** the match code publishes a `MatchConfirmedEvent` and doesn't know who listens. The listener reacts on its own, after the match is saved.
- **Why it fits:** a new reaction is a new listener, and the match code stays the same. If a listener fails, the match is still confirmed. The price is that the failed reaction isn't repeated.
- **Where:** [`MatchConfirmedPublisher`](backend/src/main/java/bg/deuce/match/service/MatchConfirmedPublisher.java) publishes; [`RatingUpdater`](backend/src/main/java/bg/deuce/rating/service/RatingUpdater.java) listens. Notifications work the same way with their own events, in [`GameNotifier`](backend/src/main/java/bg/deuce/notification/service/GameNotifier.java) and [`MatchNotifier`](backend/src/main/java/bg/deuce/notification/service/MatchNotifier.java).

All the code rules are in [`docs/CODING.md`](docs/CODING.md).

## Repository

```
backend/    Spring Boot API (Maven) and Flyway migrations
frontend/   Next.js app
docs/       plans, code rules, database schema, design
```

| Document | What it holds |
|---|---|
| [`docs/BACKEND.md`](docs/BACKEND.md) | Phase 2 plan: the backend split into parts, with progress |
| [`docs/FRONTEND.md`](docs/FRONTEND.md) | The plan for the frontend, split into parts |
| [`docs/CODING.md`](docs/CODING.md) | Code rules: architecture, SOLID, patterns, clean code, testing |
| [`docs/schema.sql`](docs/schema.sql) | The full database schema (18 tables, 3 of them for the tournaments bonus) |
| [`docs/INFRA.md`](docs/INFRA.md) | Docker, Kubernetes and CI/CD plan |
| [`DESIGN.md`](DESIGN.md) | Colours, type and components of the interface |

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

4. Start the frontend (Node 24) and open http://localhost:3000. It passes `/api` on to the backend at `API_ORIGIN`, by default http://localhost:8080:

   ```sh
   cd frontend
   npm ci
   npm run dev
   ```

   For the Google button, copy `frontend/.env.example` to `frontend/.env.local` and put the same client id in it. Google only accepts the addresses registered for that id, so the app has to run on port 3000.

## Demo data

`demo/seed.mjs` fills an empty database with invented players, groups, results, upcoming games and tournaments, so that the app has something to show. It needs Node 24 and nothing else, and works only through the API of a running backend, so ratings, rankings and notifications are the real ones.

Give the demo its own database. Create it once, then start the backend on it:

```sh
docker exec deuce-db createdb -U deuce deuce_demo
cd backend
DB_URL=jdbc:postgresql://localhost:5432/deuce_demo SERVER_PORT=8083 ./mvnw spring-boot:run
```

In a second terminal, from the repository root, choose a password of at least 8 characters for the demo accounts and run the script:

```sh
read -s DEMO_PASSWORD && export DEMO_PASSWORD
DEMO_API_URL=http://localhost:8083 node demo/seed.mjs
```

At the end it prints the e-mail to sign in with (`nikolay.petrov@example.com`), what that player sees and the invite link of the busiest group, so that another account can join it.

To see the result, start the frontend against the same backend and open http://localhost:3000 (stop a frontend that is already running first):

```sh
cd frontend
API_ORIGIN=http://localhost:8083 npm run dev
```

- `DEMO_API_URL` is the backend's address and has no default, so that the everyday database on port 8080 is not filled by accident. `DEMO_WEB_URL` is the frontend's, used in the invite link, by default http://localhost:3000.
- An address other than `localhost` or `127.0.0.1` is refused unless you add `--allow-remote`.
- It fills only an empty database. On one that has accounts it stops; if the presenter's account was not there yet, that one account has been made by then. To start over, stop the backend and run `docker exec deuce-db dropdb -U deuce deuce_demo`, then create the database again.
- All dates count from the day of the run, so run it on the day of the presentation or the day before. After 48 hours the score waiting for confirmation is accepted by itself, and games leave the feed once they start.

## Tests

```sh
cd backend
./mvnw verify
```

This runs every test and the format check, and takes about 4 minutes. Docker Desktop must be running, because the integration tests start their own PostgreSQL. `./mvnw spotless:apply` formats the code.

- **Unit tests** check one rule without a database: valid scores, match states, the Glicko-2 example from the paper.
- **Integration tests** send real requests to the API and use a real database.
- **[Flow tests](backend/src/test/java/bg/deuce/flow/PlayerFlowTest.java)** follow players from sign-up through a game and its score to the rating and the ranking.
- **Architecture tests** guard the layers and the features.

The frontend has its own checks:

```sh
cd frontend
npm run lint && npm run typecheck && npm test
npm run e2e
```

`npm run e2e` builds the app and opens it in a browser. It creates throwaway accounts, so it uses a second backend on port 8081 with its own database:

```sh
docker exec deuce-db createdb -U deuce deuce_e2e   # only the first time
cd backend
DB_URL=jdbc:postgresql://localhost:5432/deuce_e2e SERVER_PORT=8081 ./mvnw spring-boot:run
```

## Status

The backend is complete, except for the tournaments bonus. The frontend is in progress; see [`docs/FRONTEND.md`](docs/FRONTEND.md).
