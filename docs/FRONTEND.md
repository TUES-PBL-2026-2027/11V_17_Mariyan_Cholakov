# Frontend plan

The Next.js app in `frontend/`. It shows data and calls the Spring Boot API; it holds no business rules. It starts when the backend parts in `docs/BACKEND.md` are done.

- **Pace:** no fixed schedule. Parts are done in order. A part is finished when its screens work against the real backend, in light and dark, and its tests pass. It usually ends up as several commits (see the Git rules in `CLAUDE.md`).
- **Order of work inside every part:**
  `API types + client functions → components → screen → loading, empty and error states → tests`
- **Rules:** `docs/CODING.md` §7 for the code, `DESIGN.md` for the look. Each screen has a mock in `docs/design/`, which sets what is on it. The mocks still show the first, green look; where they differ from `DESIGN.md` on colour, type or shape, `DESIGN.md` wins. Where a mock and the backend disagree on a rule, the backend wins.
- **Stack:** Next.js (App Router), TypeScript `strict`, Tailwind, Geist. Vitest with Testing Library for components, Playwright for the main flows.

## Overview

| # | Part | Mocks | Key point |
|---|---|---|---|
| 0 | Skeleton and design system | – | tokens, typed API client, message files |
| 1 | Welcome and sign-in | `welcome`, `login` | token handling, protected screens |
| 2 | Onboarding and settings | `onboarding`, `settings` | no profile → onboarding |
| 3 | Games feed and game page | `feed`, `game`, `game-doubles` | join, leave, cancel |
| 4 | Post a game | `post`, `post-club` | the longest form |
| 5 | Share links | `share/game`, `share/site` | server-rendered preview card |
| 6 | Groups | `groups`, `group`, `group-new`, `group-created`, `group-join`, `group-members` | invite link, admin actions |
| 7 | Scores | `score`, `confirm`, `confirm-done` | scoreboard component |
| 8 | Disputes and past results | `confirm-dispute`, `dispute-sent`, `dispute-resolve`, `past-result` | reuses the scoreboard |
| 9 | Rankings and profile | `rankings`, `profile`, `profile-provisional`, `rating-help` | your own row pinned, rating chart |
| 10 | My games and player page | `my-games`, `player` | needs backend part 11 |
| 11 | Notifications | `notifications` | bell badge |
| 12 | PWA and hardening | `404`, `manifest` | install, accessibility, end-to-end tests |
| B | Tournaments (bonus) | `tournament` | only if the backend bonus is built |

Parts 0–9 are the core. They cover the whole loop: sign in → find or post a game → share it → enter and confirm the score → see the rating and ranking move. If time runs short, the bonus goes first, then part 11, then the installable PWA in part 12.

---

## Part 0 – Skeleton and design system

**Goal:** an empty app that starts, talks to the backend and already looks like Deuce.

- Next.js project in `frontend/` with ESLint, Prettier, Vitest and Playwright; `npm run lint`, `npm test` and `npm run build` all pass.
- Colours, type, spacing and radii as Tailwind tokens in `src/app/globals.css`, light and dark. Light is the default whatever the device is set to. No hex values in components.
- `lib/api.ts`: the one typed client. It adds the token, reads `ProblemDetail` errors into one `ApiError` type (with the `errors` list of `{field, code, message}` that a 400 for a bad form carries, so each field shows its own message, translated by `code`), and handles a 401 in one place.
- `messages/en.json`: every UI text lives here.
- `/api` on the same origin as the app: a Next.js rewrite locally, the ingress in Kubernetes. The backend needs no CORS setup.
- Shared components: `Button`, `Header`, `TabBar`, `Sheet`, `Segmented`, `Chip`, `Avatar`, `ListRow`, `EmptyState`, `ErrorMessage`, `Logo`.

**Done when:** a page made of the shared components matches `DESIGN.md` in both themes, and `lib/api.ts` loads the clubs list from the running backend.

## Part 1 – Welcome and sign-in

- Welcome screen with the ball photo; sign in and create account with email and password.
- The token is kept across reloads. An expired one leads back to sign-in and then to the page that was asked for.
- Every screen except welcome, sign-in and share links needs a session.
- The Google button is drawn by Google and shows only when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set.

**Tests:** wrong password shows the error; signing in opens the feed; opening a protected page signed out returns to it after sign-in.

## Part 2 – Onboarding and settings

- Three steps after sign-up: district, level (NTRP 2.5–5.0), birth year. A user without a profile always lands here first.
- Settings: edit the profile and the display name, choose light or dark (kept on the device, light until changed), sign out.

**Tests:** a new account cannot skip onboarding; the saved profile is shown again in settings.

## Part 3 – Games feed and game page

- Tasks waiting for the player and the games they host on top, then the feed grouped by day. Filters for level, date and distance (the whole city until narrowed), and more games loading on scroll.
- A card in the feed shows who is in, with their levels in words, and the host's note.
- Game page: players, free spots, level, club with its Click&Play link; join, leave and cancel. Leaving or cancelling asks first.
- States: open, full, you're in, cancelled; an empty feed offers to post a game.

**Tests:** joining updates the spots; a full game cannot be joined; the API's refusal (overlapping game) is shown as a sentence.

## Part 4 – Post a game

- Singles or doubles, day, start time and duration (one to three hours), club, level range, group (optional), note (optional).
- The club picker is searchable and grouped by district.
- After posting, the game page opens. The author can mark the court as booked there.

**Tests:** a posted game appears in the feed; the API's validation errors show next to the right field.

## Part 5 – Share links

- `/g/{shareCode}`: works signed out, with the Join button leading through sign-in and back.
- `generateMetadata` writes the tags, and the route `/g/{code}/card.jpg` draws the 1200×630 card: day, time, club, level, free spots. This is the only server-rendered part.
- Every other address carries the site's own card, a fixed picture.
- The game page gets a share button. It uses the phone's share sheet, copies the link where there is none, and shows it where it can't be copied.

**Tests:** the page's HTML contains the right title and image tags without JavaScript; an unknown code shows the 404 screen.

## Part 6 – Groups

- My groups, create a group, the group page (leaderboard, games, players), invite link and `/j/{inviteCode}`.
- Admin actions: change roles, remove a member, new invite link, delete the group. Shown to admins only; the API still checks.

**Tests:** joining from a link while signed out; a member sees no admin actions; the last admin's refusal is shown.

## Part 7 – Scores

- `Scoreboard`, one component for entering and for reading, with tiebreaks and the match tiebreak.
- Enter a result, confirm it, then the confirmed screen with the rating change.
- Score rules stay in Java. The screen shows the API's answer on the sets.

**Tests:** scoreboard component tests (7–6 with a tiebreak, third-set match tiebreak); enter → confirm as two users changes both ratings.

## Part 8 – Disputes and past results

- Dispute page with two reasons. "The score is wrong" sends a proposed score to the other side; "We didn't play" voids the match at once. What follows is said above the button, by name.
- The players settle it themselves. A viewer the API marks with `canAnswerDispute` sees both scores and accepts or rejects the new one, each asked about first. Without an answer in 48 hours the new score counts. Everyone else sees the timeline and who is waited for. No admin takes part.
- A group admin enters a past result between two members.

**Tests:** an accepted score shows the corrected result to both players, each from their own side; a rejected one shows the match as not counted to both; "We didn't play" voids at once; a past result entered by an admin who did not play is confirmed or disputed by the losing side only. Silence accepting after 48 hours is covered by the backend's tests.

## Part 9 – Rankings and profile

- Rankings by city, district, age group and group; your own row stays visible when you are on another page.
- Profile: rating, level ring, rating chart, recent matches; the provisional version for the first 3 matches; the "How ratings work" sheet.
- From `unagreedMatches`, shown only when it isn't 0: "{n} matches without an agreed score".

**Tests:** switching scope keeps the filter in the URL; a provisional player sees their progress and no rank.

## Part 10 – My games and player page

- Upcoming and played games, with "Action needed" on top: the scores to enter, confirm or answer. A cancelled game stays among the upcoming ones until its time has passed.
- Another player's page: rating, head-to-head with you, shared history.
- From `unagreedMatches`, shown only when it isn't 0: "{n} matches without an agreed score".

**Tests:** a game moves from upcoming to played; the head-to-head matches the confirmed results.

## Part 11 – Notifications

- Notifications list, unread badge, mark one or all as read; each one opens the game or match it is about.
- Two kinds are about a game: `PLAYER_LEFT` and `GAME_CANCELLED`. A `GAME_CANCELLED` without `cancelledById` means the group was deleted.
- The badge refreshes when the app is opened or focused. No WebSocket and no push.

**Tests:** opening a notification lowers the badge; marking all as read clears it.

## Part 12 – PWA and hardening

- Manifest, icons and install; an offline screen.
- Accessibility pass: keyboard, screen-reader labels, contrast, 44px targets, reduced motion.
- Error screens (the 404 screen came with Part 5). Checked on a real iPhone and a real Android phone.
- Playwright runs the core loop with two users, from sign-up to the ranking change.

Built:

- **Install:** `app/manifest.ts` with 192, 512 and maskable icons in `public/icons/`, the Apple touch icon and app title. The browser bar's colour follows the theme chosen in Settings. The image of the frontend has to copy `public/`.
- **Offline screen:** `/offline` and a hand-written worker (`src/service-worker/offline-worker.js`), served by `/sw.js` with a version written at each build, and registered only in production. It keeps that page with its styles, fonts, scripts and picture. Everything goes to the network first; what was kept is used only when a page load, or one of those files, cannot be fetched. No API answer and no player's screen is stored.
- **Error screens:** one look with the 404. `error.tsx` for the tabs (the tab bar stays), for the other signed-in screens and for the public pages, and `global-error.tsx` for the root layout.
- **Tests:** service workers are blocked in Playwright except in `e2e/pwa.spec.ts`; `e2e/errors.spec.ts` breaks screens on purpose.
- **Accessibility:** `e2e/a11y.spec.ts` opens every screen and sheet and runs axe (WCAG 2.2 A and AA) in both themes, and checks 44px targets, one h1 and a title per screen, and 200% text at 320px. `e2e/a11y-keyboard.spec.ts` covers what axe cannot: focus order and visibility, sheets, tabs, the score pad, errors, forced colours and reduced motion. A new screen or sheet goes into `e2e/a11y-world.ts`. After a move to another screen the focus is left where the browser puts it, and the new title is announced.
- **Core loop:** `e2e/core-loop.spec.ts` takes two players from sign-up to the change in the ranking.
- Still open: the check on real phones, with their screen readers.

## Bonus – Tournaments

- Tournament page with the draw, entries and court times. Only if the backend bonus is built.

Built:

- **In a group:** a Tournaments tab with name, format, date, status, players, whether you entered and the winner. An admin creates one at `/groups/{id}/tournaments/new`.
- **Tournament page** (`/tournaments/{id}`): while open, who entered with their ratings, Enter or Withdraw (or that it is full), and for an admin the draw. Deleting shows whenever the API allows it, drawn or not. Once drawn: tabs Draw, Schedule and Players, a "Your next match" card and the winner. A knockout is a bracket scrolled sideways, where byes leave their gap; a round robin is the table and the matches by round.
- **A match** (`/tournaments/{id}/matches/{matchId}`): the players enter the score with the same scoreboard and keypad as for a game. An entered score links to the match screen for whoever may read it, which is where it is confirmed or disputed. An admin confirms a waiting score, gives a walkover or moves the match; a refusal stays on the screen even when the button it belongs to is gone. Every action shows only when the API's flag allows it, and an action that removes its own control moves focus to the page title.
- **Elsewhere:** the two tournament notifications lead to the tournament, and tournament matches are marked on the match page, in Me and among the scores waiting in My games. A confirmed tournament score leads to its tournament instead of a rematch.
- Nothing updates live: a screen reads again after an action and when the app is focused.

**Tests:** a knockout from creating it to its winner, a round robin with a moved match and a walkover, and every part at 320px.

---

## Differences from the mocks

Backend part 11 adds what the screens need and the API does not return yet: the game behind a share code, player details on the game page, "You're in" in the feed, the group preview before joining, marking the court as booked, changing the display name, and names in notifications.

These are in the mocks and are not built:

| Screen | Not built | Why |
|---|---|---|
| Confirmed score | undo within 10 seconds | the ratings have already moved |
| Confirmed score | the rank before the match; "Rematch Ivan" with the form filled in | the API has only today's rank; the form takes no player |
| Confirm score | how long ago the score was sent | the API has no time of entry |
| Disputed score | withdrawing a dispute | the API has no such action |
| Dispute sent, settle a dispute | an admin who settles it (`dispute-sent`, `dispute-resolve`) | the players do it instead: the other side accepts or rejects the new score, because the two who played know what happened and nobody else should have to judge it |
| Disputed score | the times in the timeline, "usually within a day" | the API has no time of the dispute, and nobody promises an answer within a day; the screen says when silence counts instead |
| Enter score | the rating before and after, ahead of confirming | the API has no preview |
| Enter score | the −/+ stepper; a keypad of 0 to 7 that moves on to the next cell stands in its place | 6–4 6–3 takes 19 taps with the stepper and 4 with the keypad |
| Welcome | "Look around first", without an account | the feed is built around the player's district |
| Sign-in | one form that also creates an account | a new account needs a name, so there are two forms |
| Sign-in | our own design for the Google button | only Google's own button returns the token the backend checks |
| Settings | changing the password | not needed for the core loop |
| Game page | the distance to the club | the game's own data does not have it, so the address stands there |
| Link preview | the distance, the host, their rating and their avatar | anyone with the link sees it, so only the public preview's data is on it |
| Game page, group created | the preview of what the chat sees | the share sheet and the chat show it |
| Post a game | an end time (the mock shows 18:00 – 19:30) | a game lasts one, two or three hours, picked as a duration |
| Choose club | nearest first with distances, Click&Play links | clubs come grouped by district, the API has no distance here; the booking link is on the game page |
| Rankings, group leaderboard | each player's district and last rating change | not needed for the core loop |
| Rankings | the "All time" filter | there are no seasons, so there is nothing to choose |
| Rankings | the age filter on District and Group | the API ranks by one scope at a time, so it is only on City |
| Rankings | jumping to the top ("Top 33") | the list starts at the top, and your own row is pinned instead |
| Group players | each player's rating and games played | the member list has no ratings or counts |
| Add a past result | a doubles result | doubles don't change ratings, which is what a past result is for |
| My groups | your rank and new games on each row | the list does not give them, and a request per group is too much |
| Group invite | who invited you, levels, activity, districts and top players | anyone with the link sees it, and the public preview is only the name and size |
| Profile | the win–loss record and the head-to-head list | the API has neither for the player's own page |
| Games, game page, profile, player | the reliability score, its filter and the no-show count | the app relies on trust: whoever can't come cancels, and nobody is penalised or reported |
| Profile | the chart's 12-week window | the chart shows every rated match since the first |
| Provisional profile | 5 games | the rule is 3 rated matches |
| Profile | how many games are upcoming on the My games row | it would take more requests, and My games says it itself |
| My games | the note about leaving late | leaving costs nothing, however late |
| Player | their place in the city, win–loss record and groups | the API does not give them for another player |
| Player | "Invite to a game" | the post form takes no player, so the button posts a game |
| Notifications | the score, the time left to confirm it and when the game is | a notification carries only ids, and opening it shows them |
| Notifications | a new rank and a group invite | the backend sends no such notifications |
| Install (`manifest`) | a dark opening screen for a player who chose dark | a manifest has one colour, and the theme is kept on the device, so the installed app opens on the light ground |

| Tournament | sharing the tournament | the existing share button is made for a game's link, and a tournament page needs a session |
| Tournament | "Live · set 2" | the API knows that a match's time is now, not its score in progress, so it says "Live" |
| Tournament | "~14:00" | every drawn match has one time, which an admin can change |
| Tournament | "Next on court" under the draw | the Schedule tab lists every match by day and time |
| Tournament | "Stefan K. / Boris A." in an empty place | it says "Winner of Stefan Kirov / Boris Angelov", or the match's name while its players are unknown |
| Tournament match | a voided score | the tournament drops it and takes a new score; the voided one stays on its own match page |
| Player | marking tournament matches in the head-to-head | the list does not say where a match came from |

---

## Progress

| Part | Status |
|---|---|
| 0 Skeleton and design system | ☑ |
| 1 Welcome and sign-in | ☑ |
| 2 Onboarding and settings | ☑ |
| 3 Games feed and game page | ☑ |
| 4 Post a game | ☑ |
| 5 Share links | ☑ |
| 6 Groups | ☑ |
| 7 Scores | ☑ |
| 8 Disputes and past results | ☑ |
| 9 Rankings and profile | ☑ |
| 10 My games and player page | ☑ |
| 11 Notifications | ☑ |
| 12 PWA and hardening | ☑ (check on real phones still open) |
| B Tournaments | ☑ |
