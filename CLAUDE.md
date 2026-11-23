# Deuce

School project: a web app that turns Sofia's tennis chat groups into a city-wide ranking. You find someone at your level, play, log the score, and see where you stand.

*Deuce* is 40–40 in tennis: two players exactly level. That is the heart of the app, matching you with someone evenly matched.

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
1. **Users and profiles:** email or Google sign-in. Players rate their own starting level (NTRP 2.5–5.0), which seeds their rating. Also birth year (for age groups), home neighbourhood and usual availability.
2. **Groups:** invite links, members, admins and a leaderboard per group. A group admin can enter past results so ratings don't start from zero.
3. **Game posts:** create, filter by level, area and time, join, cancel, and a share link with a server-rendered preview card.
4. **Matches and results:** score set by set, confirmation by the opponent, disputes settled by a group admin, auto-confirm after 48 hours.
5. **Rating engine:** Glicko-2, with the margin of victory taken into account, a provisional period for new players, and full rating history.
6. **Rankings:** Sofia-wide, by neighbourhood, by age group (35+, 45+, 55+), by group, and by monthly season.

Product (should have):
7. **Reliability:** no-shows and late cancellations lower a player's score, and others can filter by it.
8. **Clubs, courts and booking:** clubs, courts (surface, indoor or outdoor), pricing by time of day, and bookings that can't overlap.
9. **Seasons and badges:** monthly seasons, badges (most improved, most games played), rivalries and head-to-head records.
10. **Notifications:** someone joined your game, a score is waiting for your confirmation, you moved up in the ranking. Email first.

Wow feature (pick one):
11. **Tournaments:** seeding from ratings, a bracket, and court scheduling without clashes. Or:
12. **Sandbagging detection:** flags players who seem to lose on purpose to stay in a lower division.

Future work (not built, for the presentation): doubles, payments, live scoring, a native mobile app, other cities, padel.

## Stack
- **Backend:** Java 21 and Spring Boot 3 (web, Spring Security with JWT, Data JPA, validation, scheduling). **All business logic lives in Java**: ratings, bookings, validation, scheduled jobs. The project is graded on its Java backend.
- **Database:** PostgreSQL 16 with PostGIS. Schema migrations with Flyway.
- **Frontend:** Next.js (App Router), TypeScript and Tailwind. It only displays data and calls the Spring Boot REST API. No business logic in Next.js server actions or API routes. Server rendering is used for the share-link preview cards (`generateMetadata`).
- **App type:** a mobile-first web app, installable as a PWA. No native app.
- **Tests:** JUnit, with Testcontainers against a real PostgreSQL. The rating engine has unit tests.
- **Local development:** Docker Compose (PostgreSQL and the backend).
- **Deploy:** the backend on Railway or Render, the database on Neon, the frontend on Vercel.

## Layout (planned)
```
backend/    Spring Boot API (Maven), Flyway migrations in src/main/resources/db/migration
frontend/   Next.js app
docker-compose.yml
docs/       spec, schema notes, presentation material
```

## Database
About 22 tables:
```
users, player_profiles, availability_slots, neighborhoods
groups, group_members
clubs, courts, court_pricing_rules, bookings
game_posts, game_participants
matches, match_sets, match_confirmations, disputes
ratings, rating_history
seasons, badges, user_badges
reliability_events, notifications
```

PostgreSQL features to use on purpose:
- An `EXCLUDE USING gist (court_id WITH =, time_slot WITH &&)` constraint on bookings, so the database itself refuses double bookings
- Window functions (`RANK() OVER (PARTITION BY ...)`) for every leaderboard
- Materialized views for season standings, refreshed by a scheduled job
- PostGIS for "games within 5 km"
- Partial indexes, for example on open game posts only

## Plan (4 weeks)
- **Week 1:** project setup, the full schema, auth, profiles, groups, game posts, and the Next.js skeleton (login, feed of game posts, the post-a-game form).
- **Week 2:** matches and score confirmation, Glicko-2 with unit tests, leaderboards, share-link previews. Deploy, then **launch the pilot group**.
- **Week 3:** clubs, courts and booking, reliability, neighbourhood and age leaderboards, seasons, badges, email notifications.
- **Week 4:** one wow feature, PWA polish, seed data for the demo, integration tests, and the presentation with real pilot numbers.

## Open questions
- Tournaments or sandbagging detection as the wow feature
- Which Sofia clubs and courts to seed
- UI language: Bulgarian, English, or both
- Visual design direction

## Git
- No AI trail anywhere: no `Co-Authored-By` line, no "Generated with Claude Code" footer, no AI mention in commit messages, PR descriptions, code comments or docs.
