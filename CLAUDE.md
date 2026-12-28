# Deuce

School project: a web app that builds a community for hobby tennis players in Sofia. Anyone can find a game with people from their city, friends can follow how they improve, and a rating and leaderboard add some fun to friendly matches.

These are amateurs who play for pleasure, not professionals. The rating matters, but it serves the community: finding a fair game and seeing your progress. It never turns friendly tennis into a competition.

*Deuce* is 40–40 in tennis: two players exactly level. The name is a nod to fair games with someone close to your level.

Solo project. Due around 2026-12-23 (one month from 2026-11-23).

## The idea
- **Problem:** amateur players in Sofia organise games in Viber, WhatsApp and Facebook groups. "Anyone up for tomorrow at 18:00?" gets buried under other messages, you don't know the level of whoever replies, someone has to call clubs to find a free court, people don't show up, and nobody knows who is actually better.
- **Users:** amateur players, mostly in existing groups. The first real group is a tennis group in Sofia that the author's father belongs to. It is the pilot, and its numbers go into the presentation.
- **Payers:** tennis clubs (a booking fee or a monthly listing, because Deuce fills empty courts), players (premium stats), monthly city tournaments (entry fee), and sponsors such as tennis shops.
- **Growth:** other cities (Plovdiv, Varna), then other racket sports (padel).
- **Strategy:** Deuce does not replace the group chat. It plugs into it. A game post is a link shared into the group, with a preview card.

## Core loop
1. Post a game: time, area, level range, singles.
2. Share the link into the group chat. The preview shows the time, area, level and free spots.
3. Someone joins. You see their level, reliability and your head-to-head record.
4. Find or book a court.
5. After the match, both players enter the score and confirm it.
6. Ratings update and the leaderboards change.

## Modules
Core (must have):
1. **Users and profiles:** sign-in with Google or email and password (BCrypt). Players rate their own starting level (NTRP 2.5–5.0), which seeds their rating. Also birth year (for age groups) and home district.
2. **Groups:** invite links, members, admins and a leaderboard per group. A group admin can enter past results so ratings don't start from zero.
3. **Game posts:** create, filter by level, area and time, join, cancel, and a share link with a server-rendered preview card.
4. **Matches and results:** score set by set, confirmation by the opponent, auto-confirm after 48 hours. The players settle disputes themselves: whoever disputes proposes the right score, the other side accepts or rejects it within 48 hours, and silence accepts it. A rejected score, or a match someone says was not played, is voided: it never counts and nobody's rating moves, but a player's page shows how many of their matches ended that way. Groups are optional and play no part in disputes: anyone can post and join games in the city feed without one.
5. **Rating engine:** Glicko-2, with the margin of victory taken into account, a provisional period for new players, and full rating history.
6. **Rankings:** Sofia-wide, by district, by age group (35+, 45+, 55+), and by group.

Product (should have):
7. **Reliability:** late cancellations lower a player's score, and others can filter by it. Players don't report each other for not turning up: whoever can't come cancels, and the rest is trust.
8. **Clubs:** Sofia clubs from Click&Play (name, link, location, district; no surface or prices) with a link to book there. No bookings or payments of our own.
9. **Doubles games:** doubles can be posted and joined (four players), but they are friendly and never touch the rating. Ratings, rankings and tournaments are singles only.
10. **Notifications:** someone joined your game, a score is waiting for your confirmation, you moved up in the ranking. In the app only (no email, no web push) for now.

Bonus (built last; dropped if time runs out):
11. **Tournaments:** seeding from ratings, a bracket (single elimination or round robin), and court scheduling without clashes. The bracket loads over REST; no WebSocket.

Future work (not built, for the presentation): seasons and badges, rated doubles, web push, payments, live scoring, a native mobile app, other cities, padel.

## Stack
- **Backend:** Java 25 and Spring Boot 4 (web, Spring Security with JWT, Data JPA, validation, scheduling). **All business logic lives in Java**: ratings, match rules, validation, scheduled jobs. The project is graded on its Java backend.
- **Database:** PostgreSQL 16 with PostGIS (own image built `FROM postgres:16`, because ВОТ requires an official base image). Schema migrations with Flyway.
- **Frontend:** Next.js (App Router), TypeScript and Tailwind. It only displays data and calls the Spring Boot REST API. No business logic in Next.js server actions or API routes. Server rendering is used for the share-link preview cards (`generateMetadata`).
- **App type:** a mobile-first web app, installable as a PWA. No native app.
- **Tests:** JUnit, with Testcontainers against a real PostgreSQL. The rating engine has unit tests.
- **Local development:** Docker Compose (db, backend and frontend, each in its own container; custom network, named volume for the database).
- **Deploy (ВОТ):** a local Kubernetes cluster (Minikube) with plain YAML manifests. GitHub Actions builds and tests, pushes images tagged with the commit SHA to GHCR, and deploys to the cluster through a self-hosted runner on the laptop. Full requirements and plan: `docs/INFRA.md`.

## Layout (planned)
```
backend/    Spring Boot API (Maven), Flyway migrations in src/main/resources/db/migration; Dockerfile, .dockerignore
frontend/   Next.js app; Dockerfile, .dockerignore
db/         Dockerfile: postgres:16 + PostGIS
k8s/        Kubernetes manifests (namespace, ConfigMap, Secret example, PV/PVC, StatefulSet, Deployments, Services, Ingress)
.github/workflows/ci-cd.yml   build & test → push to GHCR → deploy to K8s
docker-compose.yml
.env.example
docs/       spec, schema notes, presentation material
```

## Database
19 tables (full schema in `docs/schema.sql`, the E/R model in `docs/phase1-plan/`):
```
users, player_profiles, districts
groups, group_members
clubs
game_posts, game_participants
matches, match_players, match_sets, disputes
ratings, rating_history
tournaments, tournament_entries, tournament_matches
reliability_events, notifications
```

PostgreSQL features to use on purpose:
- An `EXCLUDE USING gist (tournament_id WITH =, court_label WITH =, tstzrange(starts_at, ends_at) WITH &&)` constraint on tournament matches, so the database itself refuses two matches on one court at once
- Window functions (`RANK() OVER (PARTITION BY ...)`) for every leaderboard
- PostGIS for the distance to a game and "games within N km"
- Partial indexes, for example on open game posts only

## Plan (4 weeks)
- **Week 1:** project setup, the full schema, auth, profiles, groups, game posts, and the Next.js skeleton (login, feed of game posts, the post-a-game form). Dockerfiles, `docker-compose.yml`, and the CI build/test/push jobs.
- **Week 2:** matches and score confirmation, Glicko-2 with unit tests, leaderboards, share-link previews. Minikube + `k8s/` manifests, then the self-hosted runner and the automatic deploy job. Deploy, then **launch the pilot group**.
- **Week 3:** clubs, reliability, district and age leaderboards, notifications.
- **Week 4:** tournaments (bonus), PWA polish, seed data for the demo, integration tests, the presentation with real pilot numbers, and a rehearsal of the ВОТ live demo (`docs/INFRA.md` §4).

## Open questions
- Which Sofia clubs to seed

## Infrastructure (ВОТ)
Docker, Kubernetes and CI/CD are graded separately in the ВОТ course: 25 points each, plus 25 for the defence. Each of the three needs at least 30% of its points, or there is no grade at all. Everything that has to be built, and the defence checklist, is in `docs/INFRA.md`.

## Code rules
How the code is written (architecture, SOLID, the State / Strategy / Observer patterns, clean code, testing) lives in `docs/CODING.md`. Read it before writing any code; it maps to the school's assessment criteria.

## Git
- **No AI trail at all.** No `Co-Authored-By` line, no "Generated with Claude Code" footer, and no mention of AI in commit messages, PR descriptions, code comments or docs. Every commit must look like the author's own work.
- **Commit like a real developer.** One commit per meaningful, working piece: a feature, a module, a migration with the code that uses it, or a real fix. Write clean, specific messages in the imperative ("Add game post creation and join flow"), not "update" or "wip".
- **Don't commit every small change.** A typo, a renamed variable or one tweaked style goes into the next real commit, not its own.
- **Don't bundle everything into one huge commit either.** Unrelated work goes into separate commits.
- **Space commits out over time.** Never build something and then fire off many commits back to back. Commit when a piece is done, then move on to building the next piece. The history should read like steady day-by-day progress, not bursts.
