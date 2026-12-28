# Backend plan (Phase 2)

Phase 2 builds the business logic and the database: the Spring Boot API and the Flyway migrations. The frontend, Docker and Kubernetes come later.

- **Deadline:** 28.12.2026.
- **Pace:** no fixed schedule. Parts are done in order, as time allows: some days none, some days several. A part is finished when it works and its tests pass, and it usually ends up as several commits (see the Git rules in `CLAUDE.md`).
- **Order of work inside every part:**
  `Flyway migration → entity + repository → domain rules + unit tests → service → controller + integration test`
- **Rules:** `docs/CODING.md` applies to every line. The tables come from `docs/schema.sql`. Each part adds only the tables it uses, as its own migration.
- **Database locally:** PostgreSQL 16 with PostGIS in a single container started with `docker run` (see the README). Dockerfiles and Compose are not part of this phase. The integration tests use Testcontainers, so Docker Desktop has to be running.

## Overview

| # | Part | Tables | Pattern / key rule |
|---|---|---|---|
| 0 | Skeleton and common code | (extensions) | `BaseEntity`, `DomainException`, ArchUnit |
| 1 | Sign-up and sign-in | `users` | BCrypt, JWT |
| 2 | Profiles, districts, clubs | `districts`, `player_profiles`, `clubs`, `ratings` | NTRP seeds the starting rating |
| 3 | Groups | `groups`, `group_members` | invite code, admin rights |
| 4 | Game posts: create and join | `game_posts`, `game_participants` | full game, level range |
| 5 | Feed and share card | – | PostGIS distance, partial index |
| 6 | Match domain | `matches`, `match_players`, `match_sets`, `disputes` | **State**, set validation |
| 7 | Results API and auto-confirm | – | `@Scheduled` 48 h, injected `Clock` |
| 8 | Rating engine | `rating_history` | Glicko-2, **Observer** |
| 9 | Rankings | – | **Strategy**, window functions |
| 10 | Reliability and notifications | `reliability_events`, `notifications` | **Observer** listeners |
| 11 | Google sign-in, my games, player page, API gaps | – | what the UI needs |
| 12 | Hardening and README | – | integration flows, patterns write-up |
| B | Tournaments (bonus) | `tournaments`, `tournament_entries`, `tournament_matches` | **Strategy** formats, `EXCLUDE` |

Parts 0–10 are the core and are not dropped. If time runs short, the bonus goes first, then Google sign-in from part 11; the frontend needs the rest of it.

---

## Part 0 – Skeleton and common code

**Goal:** an empty application that starts, connects to the database and has the shared building blocks in place.

- Maven project in `backend/`: Java 25, Spring Boot 4 (web, security, data-jpa, validation, actuator), Flyway, PostgreSQL driver, Hibernate Spatial, Testcontainers, AssertJ, ArchUnit, Spotless (Google Java Format).
- `application.yml` with `${...}` placeholders only; `.env.example` lists the names.
- `V1__extensions.sql`: `postgis`, `btree_gist`, `citext`.
- `common`: `BaseEntity` (`id`, `createdAt`), `DomainException` with its HTTP status, `ApiExceptionHandler` → `ProblemDetail`, a `Clock` bean.
- `ArchitectureTest`: web → service → domain ← repository, no package cycles.
- `/actuator/health` returns `UP`.

**Done when:** `./mvnw verify` passes and the app starts against a local database.

## Part 1 – Sign-up and sign-in

- `V2__users.sql`.
- `POST /api/auth/register`, `POST /api/auth/login` → JWT; `GET /api/me`.
- BCrypt for passwords, a stateless JWT filter, every endpoint protected except auth and the public share card.
- Errors: `EmailTakenException`, `InvalidCredentialsException`.

**Tests:** register → login → `/me`; wrong password; duplicate email (case-insensitive); request without a token → 401.

## Part 2 – Profiles, districts, clubs

- `V3__districts_and_profiles.sql` with the 24 Sofia districts seeded (each with a centre point for the feed).
- `V4__clubs.sql`, seeded from `docs/data/clubs-sofia.csv`.
- `V5__ratings.sql`: when a profile is created, a `ratings` row is seeded from the self-rated NTRP (provisional).
- `PUT /api/me/profile` (NTRP 2.5–5.0 in steps of 0.5, birth year, district) creates the profile on the first call and updates it later; the rating is seeded only on the first call, so editing the NTRP never resets it. `GET /api/me/profile` returns it (404 until it exists).
- `GET /api/districts`, `GET /api/clubs?districtId=`.
- Starting rating: `rating = 1500 + (ntrp − 3.5) × 300`, RD 350, volatility 0.06 (2.5 → 1200, 3.5 → 1500, 5.0 → 1950).

**Tests:** NTRP 5.5 and 3.3 are refused; the starting rating matches the NTRP mapping; a second PUT updates the profile but leaves the single rating row unchanged.

## Part 3 – Groups

- `V6__groups.sql`.
- `POST /api/groups` (the creator becomes ADMIN), `GET /api/groups/{id}`, `POST /api/groups/join/{inviteCode}`, `GET /api/groups/{id}/members`, `PATCH /api/groups/{id}/members/{userId}` (role), `DELETE /api/groups/{id}/members/{userId}`, `GET /api/me/groups`.
- Leaving a group is `DELETE` on your own `userId`; any member may do it.
- Only an admin changes roles or removes someone else (403 for a plain member). The last admin can neither leave nor be demoted or removed (409): role changes and removals lock the group row first, so two admins acting at the same moment cannot both pass the check.
- Non-members get 404 for a group and its members, so a group's existence is revealed only to someone who holds its invite code.
- `POST /api/groups/{id}/invite-code` (admin) replaces the invite code, so a removed member cannot come back with the old one.
- `DELETE /api/groups/{id}` (admin) marks the group as deleted (`V9__deleted_groups.sql`), ends every membership and cancels the group's upcoming games.

**Tests:** joining twice; a member trying to remove someone; the last admin leaving; two admins demoting themselves at the same moment.

## Part 4 – Game posts: create and join

- `V7__game_posts.sql`.
- `POST /api/games` (club, start and end, level range, singles/doubles, optional group, court booked, note), `GET /api/games/{id}`, `POST /api/games/{id}/join`, `DELETE /api/games/{id}/join`, `POST /api/games/{id}/cancel`. All of them answer with the game and its players.
- Rules in the domain: capacity 2 or 4, status becomes `FULL` when full and `OPEN` again when someone leaves, no joining twice, no two games at overlapping times for one player. Posting and joining need a profile, so every player has a rating. A game starts in the future, at most 30 days ahead, and lasts at most an hour. Once it has started, been played or been cancelled, nobody can join, leave or cancel.
- A group game exists only for its members and those already playing in it (so someone removed from the group can still leave or cancel); everyone else gets the same 404 as for a missing game.
- The author is the first player, cannot leave and is the only one who can cancel. A player's level is not checked against the level range.
- Leaving keeps the row and sets `left_at`; rejoining clears it. Join, leave and cancel lock the game row, so two players cannot take the last place.
- `share_code` generated on creation.

**Tests:** `GameFullException`, two players after the last place at once, joining a cancelled game, leaving frees a spot, a non-member joining a group game.

## Part 5 – Feed and share card

No migration: the partial index on open games and the spatial index on clubs already exist.

**Feed:** `GET /api/games?near=me&levelMin=&levelMax=&from=&to=&groupId=&minReliability=&maxDistanceKm=&page=&size=`

- Open games that have not started, in the whole city, sorted by start time, then id. One query returns a whole page.
- Public games and the games of the caller's groups. `groupId` narrows to one group; a non-member gets the same 404 as for the group itself. A club without a location is never in the feed.
- `maxDistanceKm` (1–100) keeps the games at clubs that close to the centre of the player's district (PostGIS `ST_DWithin`). Left out, nothing is hidden: some districts have no club for 10 km, and their players would only see an empty list.
- The caller's own games and the ones already joined are listed too. A player's level does not filter anything unless asked for.
- `near` may be left out: `me` is the only mode. `levelMin`/`levelMax` (NTRP steps) keep games whose level range overlaps; `from`/`to` bound the start time, both ends included, within the years 2000–2100.
- Pages count from 0; `size` is 20 by default and at most 50. The answer is `{items, page, size, hasNext}`.
- Each item: id, club id and name, format, start, end, level range, free spots, capacity, group id, court booked, distance in km (one decimal).
- A caller without a profile gets 404; a bad parameter gets 400.

**Share card:** `GET /api/public/games/{shareCode}`, no token.

- Only start, end, club name, format, level range, free spots and status: no ids, names, note or group. Holding the code is the permission, so it works for group games too. An unknown code is 404.
- The status is the stored one, so a game that has started still reads as it did before; the start time tells the difference.
- Security opens only `GET /api/public/**`.

**Tests (integration):** without a distance a game 25 km away is in the feed; within 5 km a game 4 km away is listed and one 6 km away is not; cancelled, full and past games and other groups' games are hidden; the share card works without a token and has exactly those fields.

## Part 6 – Match domain

Pure domain and unit tests, no API yet.

- `V10__matches.sql` (`matches`, `match_players`, `match_sets`, `disputes`).
- `MatchSet` value object: refuses 6–5, 8–6 without a tiebreak, 7–6 without tiebreak points.
- **State pattern:** `MatchState` with `AwaitingConfirmation`, `Confirmed`, `Disputed`, `Resolved`, `Voided`. `Match` delegates `confirm`, `dispute`, `acceptDispute`, `rejectDispute` and `autoConfirm` to its current state. An illegal move throws `IllegalMatchTransitionException`.
- `MatchRules`: `AUTO_CONFIRM_AFTER = 48h` and the other set constants.

**Tests:** every legal transition and every illegal one, confirming your own score, confirming twice, disputing a confirmed match, the winner derived from the sets.

## Part 7 – Results API and auto-confirm

- `POST /api/games/{id}/result` (score after a game), `GET /api/games/{id}/result` (for its players: the match entered for the game, or whether one can be entered), `POST /api/groups/{id}/past-results` (admin enters an older match), `POST /api/matches/{id}/confirm`, `POST /api/matches/{id}/dispute`, `POST /api/matches/{id}/dispute/accept`, `POST /api/matches/{id}/dispute/reject`, `GET /api/me/matches?status=`.
- The players settle a dispute themselves; a group admin has no part in it, because someone who did not watch the match can only guess and the guess would move ratings. The rules are the same with a group, without one and after the group is deleted:
  - `WRONG_SCORE` comes with the score the player proposes. The match is `DISPUTED` and waits, for another 48 hours, for any player of the side across from them. Accepting makes it `RESOLVED` with the proposed score; rejecting makes it `VOIDED`. There is one round only.
  - `DIDNT_PLAY` voids the match at once, and takes no proposed score.
- `MatchDetails.canAnswer` is about an entered score, `canAnswerDispute` about a proposed one, and `confirmDeadline` is the end of whichever wait is open.
- Migration `V15__players_settle_disputes.sql` replaces the job's index, adds the `SCORE_DISPUTED` notification kind and gives disputes left open for an admin either a new 48 hours (those with a proposed score) or the end they would get now (voided). Disputes settled before keep the reason `OTHER` and the resolution `KEPT_SCORE`, which are read and no longer written.
- `@Scheduled` `AutoConfirmJob` (every 5 minutes, `deuce.matches.auto-confirm-every`): `AutoConfirmService` takes every match past `confirm_deadline`, confirming an unanswered score and accepting an unanswered proposal, each in its own transaction, skipping any a player answered meanwhile. Time comes from the injected `Clock`. Scheduling is switched off in tests (`deuce.scheduling.enabled=false`).
- When a match starts to count, `ConfirmationService`, `DisputeService` (accept) and `AutoConfirmService` publish `MatchConfirmedEvent` through `MatchConfirmedPublisher` (consumed in part 8).

**Tests:** only the opponent confirms; only the side across from the disputer answers a proposal; 47 h 59 min vs 48 h with a fixed `Clock`, counted again from the dispute; a match said not to be played is voided at once.

## Part 8 – Rating engine

- `V11__rating_history.sql`.
- `RatingEngine` interface, `Glicko2RatingEngine` implementation: margin of victory taken into account, provisional for the first 3 matches.
- **Observer:** `RatingUpdater` listens to `MatchConfirmedEvent` (`@TransactionalEventListener`, after commit) and writes the new rating and a history row for both players, each rated against the other's values from before the match. Doubles never touch the rating.
- `GET /api/players/{id}/rating-history`.

**Tests:** the reference example from the Glicko-2 paper; a win against a stronger player moves you more; a provisional player moves more; doubles are ignored.

## Part 9 – Rankings

- **Strategy:** `RankingScope` with `CityScope`, `DistrictScope`, `AgeGroupScope` (35+, 45+, 55+) and `GroupScope` (a deleted group has no ranking); Spring collects them into a map by key.
- `GET /api/rankings?scope=city|district|age|group&key=`, positions via `RANK() OVER (...)`, provisional players excluded, the caller's own row returned too.

**Tests:** each scope filters the right players; ties share a position; an unknown scope → 400.

## Part 10 – Reliability and notifications

- `V13__reliability_and_notifications.sql`.
- Reliability: a no-show or leaving a game less than N hours before the start adds a `reliability_event` and lowers the score (0–100). Others can filter the feed by it.
- **Observer:** `ReliabilityUpdater` and `MatchNotifier` as further listeners; notifications also for "someone joined your game" and "a score waits for your confirmation".
- About a dispute, `MatchNotifier` writes: `SCORE_DISPUTED` (`matchId`, `disputedById`) to the players who have to answer; `DISPUTE_SETTLED` (`matchId`, `settledById`) when the proposal is accepted, to every player but the one who accepted, or to all of them with no `settledById` when nobody did in time; `MATCH_VOIDED` (`matchId`) to every player but the one who caused it.
- `GET /api/notifications`, `POST /api/notifications/{id}/read`, `POST /api/notifications/read-all`.
- `V14__game_notifications.sql` adds two kinds, both written by `GameNotifier`:
  - `PLAYER_LEFT` (`gameId`, `leaverId`): tells the author that a player left.
  - `GAME_CANCELLED` (`gameId`, `cancelledById`): tells the others still in the game that the author cancelled it. When the game is cancelled because its group was deleted, every player is told, the author too, there is no `cancelledById`, and nobody loses reliability.

**Tests:** a late cancellation lowers the score, an early one does not; each step of a dispute notifies the right players exactly once.

## Part 11 – Google sign-in, my games, player page, API gaps

- `POST /api/auth/google`: verify the Google ID token, create or link the user by `google_subject`.
- `GET /api/me/games` (upcoming and past), `GET /api/players/{id}` (profile, rating, `levelProgress` (the NTRP level the rating has reached, the next one and the percent of the way there; null while provisional), reliability, head-to-head with the caller, and `unagreedMatches`: how many of the player's matches ended voided, on either side and in any format, so that someone it keeps happening to shows).

- What the screens need and no endpoint returns yet (see `docs/FRONTEND.md`):
  - the game behind a share code, for a signed-in player: its id, to open and join it;
  - rating, level and reliability of the players on the game page;
  - whether the caller is already in a game, in the feed;
  - a group's name and size behind an invite code, before joining;
  - the author marks the court as booked after posting;
  - changing the display name;
  - the players' names in the notifications list.
- A 400 for a bad body or query string keeps `title`, `status` and `detail`, and adds `errors`: a list of `{field, code, message}`, ordered by field and then code. `field` is the JSON path (for example `sets[0].games1`), `code` is the name of the rule (`NotBlank`, `Size`, `Email`, `typeMismatch`) for the frontend to translate. The rejected value is never sent back.

**Tests:** linking a Google account to an existing email; head-to-head counts only confirmed matches; the public share card still returns no ids; only the author can mark the court as booked.

## Part 12 – Hardening and README

- End-to-end integration tests for the main flow: register → profile → post a game → join → result → confirm → rating and ranking change.
- Go through the "Before each commit" list in `docs/CODING.md` for the whole codebase: no warnings, no `TODO`, no dead code.
- README: how to run, the architecture diagram, and the patterns section (problem, pattern, why it fits, where it is).

## Bonus – Tournaments

- `V15__tournaments.sql` with the `EXCLUDE` constraint on court and time.
- **Strategy:** `TournamentFormat` with `SingleElimination` and `RoundRobin`; seeding from ratings.
- `POST /api/tournaments`, `POST /api/tournaments/{id}/entries`, `POST /api/tournaments/{id}/draw`, `GET /api/tournaments/{id}/bracket`.

**Tests:** each entrant appears exactly once; byes for a non-power-of-two draw; two matches on one court at once are refused by the database.

---

## Progress

| Part | Status |
|---|---|
| 0 Skeleton | ☑ |
| 1 Auth | ☑ |
| 2 Profiles, districts, clubs | ☑ |
| 3 Groups | ☑ |
| 4 Game posts | ☑ |
| 5 Feed and share card | ☑ |
| 6 Match domain | ☑ |
| 7 Results and auto-confirm | ☑ |
| 8 Rating engine | ☑ |
| 9 Rankings | ☑ |
| 10 Reliability and notifications | ☑ |
| 11 Google, my games, player page, API gaps | ☑ |
| 12 Hardening and README | ☑ |
| B Tournaments | ☐ |
