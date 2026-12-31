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
| 10 | Notifications | `notifications` | **Observer** listeners |
| 11 | Google sign-in, my games, player page, API gaps | – | what the UI needs |
| 12 | Hardening and README | – | integration flows, patterns write-up |
| B | Tournaments | `tournaments`, `tournament_entries`, `tournament_matches` | **Strategy** formats, `EXCLUDE` |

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
- Errors: `EmailTakenException`, `InvalidCredentialsException`, `TooManyLoginAttemptsException`.
- A token carries its user's `token_version` (`V21__token_versions.sql`) as the claim `ver`. The check is part of decoding the token, so it covers every endpoint: a token without the claim, or with another version than the user has now, gets the same plain 401 as an expired one.
- After 10 failed sign-ins for one email within 15 minutes, further attempts get 429 until the window has passed, the right password too, and the password is not checked. It is the same for an email without an account. A successful sign-in clears the count. Counted per email, not per IP address, which is the frontend proxy's for every request. Kept in memory, for at most 10,000 emails, so it works for one backend instance.
- Sign-in takes an email of at most 254 characters and a password of at most 72 bytes, the limits of sign-up, so BCrypt never cuts a longer password down to a matching one.
- A display name needs at least one character that shows: spaces of any kind, zero-width and other invisible characters alone are a 400. Group names, tournament names and court names follow the same rule (`common.Text`).

**Tests:** register → login → `/me`; wrong password; duplicate email (case-insensitive); request without a token → 401; the eleventh attempt after ten failures → 429.

## Part 2 – Profiles, districts, clubs

- `V3__districts_and_profiles.sql` with the 24 Sofia districts seeded (each with a centre point for the feed).
- `V4__clubs.sql`, seeded from `docs/data/clubs-sofia.csv`.
- `V5__ratings.sql`: when a profile is created, a `ratings` row is seeded from the self-rated NTRP (provisional).
- `PUT /api/me/profile` (NTRP 2.5–5.0 in steps of 0.5, birth year, district) creates the profile on the first call and updates it later; the rating is seeded only on the first call, so editing the NTRP never resets it. `GET /api/me/profile` returns it (404 until it exists).
- `GET /api/districts`, `GET /api/clubs?districtId=`.
- `V19__club_websites.sql`: `website_url`, a club's own site or booking page, null when unknown; the clubs list returns it as `websiteUrl` next to `clickplayUrl`.
- `V20__clickplay_links.sql`: every club's booking page on Click&Play.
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
- Rules in the domain: capacity 2 or 4, status becomes `FULL` when full and `OPEN` again when someone leaves, no joining twice, no two games at overlapping times for one player. Posting and joining need a profile, so every player has a rating. A game starts in the future, at most 30 days ahead, and lasts at most 3 hours. Once it has started, been played or been cancelled, nobody can join, leave or cancel.
- A group game exists only for its members and those already playing in it (so someone removed from the group can still leave or cancel); everyone else gets the same 404 as for a missing game.
- The author is the first player, cannot leave and is the only one who can cancel. A player's level is not checked against the level range.
- Leaving keeps the row and sets `left_at`; rejoining clears it. Join, leave and cancel lock the game row, so two players cannot take the last place.
- `share_code` generated on creation.

**Tests:** `GameFullException`, two players after the last place at once, joining a cancelled game, leaving frees a spot, a non-member joining a group game.

## Part 5 – Feed and share card

No migration: the partial index on open games and the spatial index on clubs already exist.

**Feed:** `GET /api/games?near=me&levelMin=&levelMax=&from=&to=&groupId=&maxDistanceKm=&page=&size=`

- Open games that have not started, in the whole city, sorted by start time, then id. One query returns a whole page of games.
- Public games and the games of the caller's groups. `groupId` narrows to one group; a non-member gets the same 404 as for the group itself. A club without a location is never in the feed.
- `maxDistanceKm` (1–100) keeps the games at clubs that close to the centre of the player's district (PostGIS `ST_DWithin`). Left out, nothing is hidden: some districts have no club for 10 km, and their players would only see an empty list.
- The caller's own games and the ones already joined are listed too. A player's level does not filter anything unless asked for.
- `near` may be left out: `me` is the only mode. `levelMin`/`levelMax` (NTRP steps) keep games whose level range overlaps; `from`/`to` bound the start time, both ends included, within the years 2000–2100.
- Pages count from 0; `size` is 20 by default and at most 50. The answer is `{items, page, size, hasNext}`.
- Each item: id, club id and name, format, start, end, level range, free spots, capacity, group id, court booked, distance in km (one decimal), the note, and the players in the order they joined (id, name, NTRP level). The players of a whole page come from one second query.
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
- A score is answered (confirmed or disputed) by the side across from whoever entered it. A past result entered by an admin who did not play is answered by the losing side only, so one confirmation cannot make a score count that may be the wrong way round.
- A tiebreak has at most 99 points a side.
- `MatchDetails.canAnswer` is about an entered score, `canAnswerDispute` about a proposed one, and `confirmDeadline` is the end of whichever wait is open.
- Migration `V15__players_settle_disputes.sql` replaces the job's index, adds the `SCORE_DISPUTED` notification kind and gives disputes left open for an admin either a new 48 hours (those with a proposed score) or the end they would get now (voided). Disputes settled before keep the reason `OTHER` and the resolution `KEPT_SCORE`, which are read and no longer written.
- `@Scheduled` `AutoConfirmJob` (every 5 minutes, `deuce.matches.auto-confirm-every`): `AutoConfirmService` takes every match past `confirm_deadline`, confirming an unanswered score and accepting an unanswered proposal, each in its own transaction, skipping any a player answered meanwhile. A match that fails is logged with its id and left for the next run; the run reads on past it, so it holds back no other. Time comes from the injected `Clock`. Scheduling is switched off in tests (`deuce.scheduling.enabled=false`).
- When a match starts to count, `ConfirmationService`, `DisputeService` (accept) and `AutoConfirmService` publish `MatchConfirmedEvent` through `MatchConfirmedPublisher` (consumed in part 8).

**Tests:** only the opponent confirms, and only the loser of a past result the admin did not play in; only the side across from the disputer answers a proposal; 47 h 59 min vs 48 h with a fixed `Clock`, counted again from the dispute; a match said not to be played is voided at once.

## Part 8 – Rating engine

- `V11__rating_history.sql`.
- `RatingEngine` interface, `Glicko2RatingEngine` implementation: margin of victory taken into account, provisional for the first 3 matches.
- **Observer:** `RatingUpdater` listens to `MatchConfirmedEvent` (`@TransactionalEventListener`, after commit) and writes the new rating and a history row for both players, each rated against the other's values from before the match. Doubles never touch the rating.
- `GET /api/players/{id}/rating-history`. Anyone signed in may read it, so friends can follow how each other improve; `matchId` is null in every entry unless the history is the caller's own.

**Tests:** the reference example from the Glicko-2 paper; a win against a stronger player moves you more; a provisional player moves more; doubles are ignored.

## Part 9 – Rankings

- **Strategy:** `RankingScope` with `CityScope`, `DistrictScope`, `AgeGroupScope` (35+, 45+, 55+) and `GroupScope` (a deleted group has no ranking); Spring collects them into a map by key.
- `GET /api/rankings?scope=city|district|age|group&key=`, positions via `RANK() OVER (...)`, provisional players excluded, the caller's own row returned too.

**Tests:** each scope filters the right players; ties share a position; an unknown scope → 400.

## Part 10 – Notifications

- `V13__reliability_and_notifications.sql`. The reliability score it added is gone (`V16`, `V17`): the app relies on trust, so nobody is penalised for leaving or cancelling.
- **Observer:** `GameNotifier` and `MatchNotifier` as further listeners; notifications also for "someone joined your game" and "a score waits for your confirmation".
- About a dispute, `MatchNotifier` writes: `SCORE_DISPUTED` (`matchId`, `disputedById`) to the players who have to answer; `DISPUTE_SETTLED` (`matchId`, `settledById`) when the proposal is accepted, to every player but the one who accepted, or to all of them with no `settledById` when nobody did in time; `MATCH_VOIDED` (`matchId`) to every player but the one who caused it.
- `GET /api/notifications`, `POST /api/notifications/{id}/read`, `POST /api/notifications/read-all`.
- `V14__game_notifications.sql` adds two kinds, both written by `GameNotifier`:
  - `PLAYER_LEFT` (`gameId`, `leaverId`): tells the author that a player left.
  - `GAME_CANCELLED` (`gameId`, `cancelledById`): tells the others still in the game that the author cancelled it. When the game is cancelled because its group was deleted, every player is told, the author too, and there is no `cancelledById`.

**Tests:** each step of a dispute notifies the right players exactly once.

## Part 11 – Google sign-in, my games, player page, API gaps

- `POST /api/auth/google`: verify the Google ID token (at most 8,192 characters), create or link the user by `google_subject`. Linking an account that has a password removes it and raises `token_version`, so the tokens it got stop working; the linking sign-in's own token works. Signing in again changes nothing. A Google name that would not show is replaced by the part of the email before the @, or "Player". These sign-ins are not limited.
- `GET /api/me/games` (upcoming and past; a cancelled game stays in upcoming until its end time and is never in past), `GET /api/players/{id}` (profile, rating, `levelProgress` (the NTRP level the rating has reached, the next one and the percent of the way there; null while provisional), head-to-head with the caller, and `unagreedMatches`: how many of the player's matches ended voided, on either side and in any format, so that someone it keeps happening to shows).

- What the screens need and no endpoint returns yet (see `docs/FRONTEND.md`):
  - the game behind a share code, for a signed-in player: its id, to open and join it;
  - rating and level of the players on the game page;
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

## Tournaments

Singles only, inside a group. A group admin organises one; the group's members enter it. Migration `V18__tournaments.sql`.

**Life of a tournament:** `OPEN` (members enter and withdraw) → `RUNNING` (the draw is made) → `FINISHED` (every match is decided). The schema's `DRAFT` is dropped: nothing would use it.

- **Who may do what:** any admin of the group creates, draws, moves matches, gives walkovers and deletes. Members and entrants see it; everyone else gets the same 404 as for a missing one. Entering needs a profile and group membership.
- **Size:** single elimination 3–32 players, round robin 3–8. Entering a full tournament and drawing one with too few are both 409.
- **Seeding:** by rating, highest first; equal ratings by who entered first. Fixed when the draw is made.
- **Strategy:** `TournamentFormat.generate(seededEntries)` returns the pairings without times; `SingleElimination` and `RoundRobin` implement it and Spring collects them by format.
  - Single elimination: seeds 1 and 2 can meet only in the final, 1–4 only from the semifinals. With no power of two, the top seeds skip the first round: they stand in the second round at once, and no match row is made for a bye.
  - Round robin: everyone plays everyone once, by the circle method, nobody twice in one round.
- **Day:** a tournament starts today or at most 365 days ahead, by the Sofia calendar (400 otherwise). The draw may move it to another day. A draw whose first match would start before now is refused (409).
- **Schedule:** the draw takes the number of courts (1–8), the time of the first match and the match length (60, 90 or 120 minutes). `MatchScheduler` gives every match a court and a time: no court twice at once, no player twice at once, and a match only after those that feed it. What would end after 22:00 goes on the next day at the same first time. Sofia time. A first match that would itself end after 22:00 is refused (400).
- An admin can move a match that is not decided to another court or time. The `EXCLUDE` constraint refuses a taken court (409); Java refuses a time when one of its players already plays in this tournament, or one before a feeding match ends or after the next one starts. A walked-over match holds back neither. Court names that differ only in case or outer spaces are one court. Moving a match to a new time in the past, or more than two years ahead, is a 400; the court of a match that has started can still be changed.
- **Results:** either player enters the score of a match whose two players are known. It becomes a `Match` with source `TOURNAMENT` and then lives by the same rules as any other: confirm, dispute, 48 hours. It counts for ratings. The tournament moves on only when the match counts. The score may be entered before the scheduled time; the match then counts as played when it was entered.
- **Observer:** `TournamentProgress` listens for `MatchConfirmedEvent` (puts the winner in the next match, finishes the tournament after the last) and `MatchVoidedEvent` (frees the match, so its score can be entered again). It runs in the same transaction, so a match never counts without the tournament moving on. `match` never imports `tournament`.
- **Walkover:** when a match can't be played, an admin says who goes through. No score, no rating change, no mark on anyone's profile. Not possible while a score waits for an answer. `winner_id` on the tournament match holds the winner either way.
- **A score nobody answers:** an admin of the group can confirm it, so a tournament day does not stand still for 48 hours. Not a score they entered themselves, and not a disputed one: the two players settle that as always, and a voided match can be entered again or given as a walkover.
- **Round-robin table:** wins, then the match between the two when exactly two are level, then set difference, then game difference, then seed. A walkover counts as a win with no sets. Worked out in Java.
- **Deleting:** allowed until the first match is decided or has a score waiting.
- **Leaving the group** changes nothing for an entrant: they still see the tournament and can play. **Deleting the group** deletes its open tournaments; a running one stays for its entrants, with nobody to manage it, and its scores still move it on.
- Changes to a tournament lock its row, so two of them never cross. A match and its tournament are always locked in that order, the match first.
- **Notifications:** `TOURNAMENT_DRAWN` (`tournamentId`) to every entrant when the draw is made; `TOURNAMENT_MATCH` (`tournamentId`, `opponentId`) to both players when a later match gets its second player.

| Endpoint | What it does |
|---|---|
| `POST /api/groups/{groupId}/tournaments` | create: `name`, `format`, `startsOn` → 201, details |
| `GET /api/groups/{groupId}/tournaments` | the group's tournaments, newest first: id, name, format, status, startsOn, entrantCount, entered, winner |
| `GET /api/tournaments/{id}` | details: the above plus `groupId`, `canManage`, `canEnter`, `canDelete` (an admin, and no match is decided or has a score waiting), `full` (`OPEN` and at the format's maximum), entrants (`userId`, `displayName`, `rating`, `provisional`, `seed`) |
| `DELETE /api/tournaments/{id}` | 204 |
| `GET /api/matches/{matchId}/tournament` | the tournament of a tournament match: `id`, `name`; 404 for any other match, a voided one, or a caller who may not see the tournament |
| `POST` / `DELETE /api/tournaments/{id}/entries` | enter / withdraw yourself, while `OPEN` → details |
| `POST /api/tournaments/{id}/draw` | `courts`, `firstMatchAt` (`HH:mm`), `matchMinutes`, optional `startsOn` (becomes the tournament's day) → bracket |
| `GET /api/tournaments/{id}/bracket` | rounds with their matches, and `standings` for a round robin (null otherwise) |
| `PUT /api/tournaments/{id}/matches/{matchId}/slot` | `courtLabel`, `startsAt` → bracket |
| `POST /api/tournaments/{id}/matches/{matchId}/walkover` | `winnerId` → bracket |
| `POST /api/tournaments/{id}/matches/{matchId}/confirm` | an admin confirms a waiting score → bracket |
| `POST /api/tournaments/{id}/matches/{matchId}/result` | `sets`, the caller's side first → 201, the same match details as for a game's result |

A match in the bracket: `id`, `round`, `position`, `player1` and `player2` (`userId`, `displayName`, `seed`; null until known), `feeders` (the ids of the matches that decide them), `courtLabel`, `startsAt`, `endsAt`, `matchId` (the entered score, if any), `matchStatus`, `sets` (from player 1's side), `winnerId`, `walkover`, `live` (both players are known, its time is now and it has no score), and for the caller `canEnterResult`, `canConfirm`, `canGiveWalkover`, `canMove` and `canOpenScore` (there is a score and the caller may read that match: its players and the members of its group). A round has its number and a `name`: `FINAL`, `SEMIFINALS`, `QUARTERFINALS` or `ROUND`. The bracket also has `myNextMatchId`: the caller's earliest match that is not decided.

**Tests:** both formats for every size (each entrant appears, seeds kept apart, byes); the scheduler for every size and 1–8 courts; the database refusing a court clash; two admins drawing at once; a whole elimination and a whole round robin to the end over HTTP; a voided match entered again; a walkover; a non-member's 404.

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
| 10 Notifications | ☑ |
| 11 Google, my games, player page, API gaps | ☑ |
| 12 Hardening and README | ☑ |
| B Tournaments | ☐ |
