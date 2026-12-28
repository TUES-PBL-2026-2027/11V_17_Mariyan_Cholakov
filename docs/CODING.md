# How the code is written

This file holds the rules for every line of Deuce code. It exists so the project meets the school's assessment criteria (architecture, design principles, design patterns, clean code, testing, Git), and so any part of it can be explained at the defence.

If a rule here and the code disagree, the code is wrong.

---

## 1. Architecture

### Layers

```
Next.js (UI)  ──HTTP/JSON──▶  web  ──▶  service  ──▶  domain
                                          │
                                          ▼
                                     repository  ──▶  PostgreSQL
```

| Layer | Job | May use | Must not contain |
|---|---|---|---|
| **web** | Controllers and request records. Turn HTTP into calls and results into JSON. | service, domain records | Business rules, SQL, entities in responses |
| **service** | Use cases: one public method per thing a user does. Transactions live here. | domain, repository interfaces | HTTP types (`HttpServletRequest`, `ResponseEntity`), SQL |
| **domain** | Entities, value objects and the rules that belong to them (`Match.confirm()`, `MatchSet.isValid()`). | Nothing from other layers | Spring annotations other than JPA mapping |
| **repository** | Spring Data interfaces. The only way to the database. | domain | Business rules |

- Dependencies point one way: **web → service → domain ← repository**. Never back.
- The frontend has **no business logic**. It shows data and calls the API. Rules such as "is this score valid" or "who can confirm" exist only in Java.
- The data store is replaceable: services depend on repository **interfaces**, never on a concrete database class.
- The layering is **enforced by an ArchUnit test** (`ArchitectureTest`), so a wrong import fails the build.

### Packages: by feature, layered inside

```
bg.deuce
├── user          web / service / domain / repository
├── group
├── game          game posts and joining
├── match         scores, confirmation, disputes
├── rating        Glicko-2
├── ranking       leaderboards
├── club
├── tournament
├── notification
├── player        a player's own games and public page
└── common        exceptions, clock, security config, shared value objects
```

A feature may call another feature's **service**, never its repository or web layer. No package cycles (also checked by ArchUnit).

---

## 2. Design principles

### SOLID, applied to this project

| Principle | What it means here | Example |
|---|---|---|
| **S**ingle responsibility | Every class can be described in one sentence without "and". | `ScoreService` records scores. `DisputeService` handles disputes. There is no `MatchManager`. |
| **O**pen/closed | New behaviour is a new class, not a new `if`. | A new ranking scope is a new `RankingScope` implementation; `RankingService` does not change. |
| **L**iskov substitution | Every implementation honours its interface's contract. | Every `TournamentFormat` returns a bracket in which each entrant appears exactly once. |
| **I**nterface segregation | Small interfaces that a caller fully uses. | `Clock` is injected on its own; no "utility service" with twenty methods. |
| **D**ependency inversion | Services depend on interfaces. | `MatchService` depends on `RatingEngine`, not on `Glicko2RatingEngine`. |

### Other rules

- **Constructor injection only.** Fields are `private final`. No `@Autowired` on fields, no `new` for collaborators inside a class.
- **Composition over inheritance.** Inheritance is one level deep and used in two places only: entities extend `BaseEntity` (`@MappedSuperclass` with `id`, `createdAt`), and domain errors extend `DomainException`. Shared behaviour goes into a collaborator.
- **Tell, don't ask.** `match.confirm(player, now)`, not `if (match.getStatus() == ...) match.setStatus(...)`.
- **No static state, no static helpers with logic.** A static method is allowed only for a pure function with no dependencies (for example a value-object factory).
- **Low coupling, high cohesion.** A change to one rule touches one class. If a small feature needs edits in many files, the design is wrong.

---

## 3. Design patterns

Each pattern solves a real problem in Deuce. The README explains each one: **problem, pattern, why it fits, where it is**.

### State: the match lifecycle

- **Problem:** a match moves through *awaiting confirmation → confirmed* (also after 48 h of silence), or *→ disputed → resolved* (the other side accepts the proposed score, also by 48 h of silence), or *→ disputed → voided* (they reject it), or straight to *voided* (the match was not played; it never counts). Every action is legal in some states and illegal in others. Spreading `if (status == ...)` checks across services duplicates the rules and lets bugs through.
- **Pattern:** each status is a state object that knows which transitions it allows. An illegal action throws `IllegalMatchTransitionException`.
- **Where:** `match.domain.MatchState` (interface), with `AwaitingConfirmation`, `Confirmed`, `Disputed`, `Resolved`, `Voided`. `Match` delegates `confirm()`, `dispute()`, `acceptDispute()`, `rejectDispute()` and `autoConfirm()` to its current state. The status is stored as an enum and mapped to its state object.

### Strategy: ranking scopes

- **Problem:** the same leaderboard is shown for the city, a district, an age group or a group. Each scope filters players differently; one method with a `switch` grows with every new scope.
- **Pattern:** one `RankingScope` interface; each scope is a class that builds its own filter. Spring collects them into a map by key.
- **Where:** `ranking.service.RankingScope`, with `CityScope`, `DistrictScope`, `AgeGroupScope`, `GroupScope`. `RankingService` picks the scope by the `scope` query parameter.

### Strategy: tournament formats (bonus)

- **Problem:** a tournament can be single elimination or round robin. The draw differs completely, but the rest of the tournament (entries, seeding, scheduling) is the same.
- **Pattern:** `TournamentFormat.generate(seededEntries)` returns the matches; each format is its own class.
- **Where:** `tournament.domain.TournamentFormat`, with `SingleElimination` and `RoundRobin`.

### Observer: what happens after a match is confirmed

- **Problem:** a confirmed match must update both ratings, and players are told about joins, scores and disputes. If the match code called these directly it would depend on both features and grow with each new reaction.
- **Pattern:** `ConfirmationService` (and the accept and auto-confirm paths) publish a `MatchConfirmedEvent`. Listeners react on their own, after the transaction commits (`@TransactionalEventListener`). One does not wait: `tournament.service.TournamentProgress` is a plain `@EventListener` in the same transaction, so a match never counts without its tournament moving on (it follows `MatchVoidedEvent` the same way).
- **Where:** `common.MatchConfirmedEvent`, which lives in `common` and carries ids and the format name so `rating` never has to import `match` (that would make a cycle through `user`); its listener is `rating.service.RatingUpdater`. Notifications use the same pattern with their own events (`GameJoinedEvent`, `GameLeftEvent`, `GameCancelledEvent`, `GroupGameCancelledEvent`, `ScoreEnteredEvent`, `ScoreDisputedEvent`, `DisputeSettledEvent`, `MatchVoidedEvent`) in `notification.service.GameNotifier` and `MatchNotifier`; `TournamentNotifier` does the same for `TournamentDrawnEvent` and `TournamentMatchReadyEvent`.

### Not claimed as patterns

- `RatingEngine` → `Glicko2RatingEngine` is an interface for **dependency inversion and testing**, not a Strategy: there is one algorithm.
- Spring Data repositories are the framework's Repository pattern; we use it, we don't claim it.
- No Singleton of our own. Spring beans are singletons by container, not by a static `getInstance()`.

---

## 4. Clean code

### Naming

- Names say what a thing is or does: `confirmDeadline`, `findOpenGamesNear`, `isValidSet`. Never `data2`, `tmp`, `doStuff`, `handle`, `process`.
- Classes are nouns (`ScoreService`, `MatchSet`), methods are verbs (`confirm`, `calculateNewRating`), booleans read as questions (`isProvisional`, `hasJoined`).
- No abbreviations except well-known ones (`id`, `dto`, `url`, `ntrp`).

### Methods

- **One job per method.** Aim for under 20 lines; a method never needs scrolling.
- **Nesting at most two levels.** Use guard clauses and early returns.
- At most three parameters. More means a parameter object or a record.

### No magic numbers

Every rule value is a named constant next to the rule that uses it, never in a global `Constants` class:

```java
public final class MatchRules {
    public static final Duration AUTO_CONFIRM_AFTER = Duration.ofHours(48);
    public static final int GAMES_TO_WIN_SET = 6;
    public static final int TIEBREAK_AT = 6;
}
```

Others: `NTRP_MIN = 2.5`, `NTRP_MAX = 5.0`, `PROVISIONAL_MATCHES = 3`, `NEARBY_RADIUS_METERS = 5_000`.

### Errors

- **Fail fast at the door.** Request DTOs use Bean Validation (`@NotNull`, `@Min`, `@Size`); controllers take `@Valid` bodies. Domain constructors reject invalid state (`MatchSet` refuses 6–5).
- Domain errors are **unchecked exceptions** that extend `DomainException` and say what went wrong: `GameFullException`, `IllegalMatchTransitionException`, `InvalidScoreException`. Each subclass knows its own HTTP status.
- One `@RestControllerAdvice` (`ApiExceptionHandler`) catches `DomainException` and turns it into a `ProblemDetail` response with that status.
- **Never swallow an exception.** No empty `catch`. Catch only to translate or add context, then rethrow.
- `Optional` only as a return type for "may be absent", never as a field or parameter.

### Time

Code never calls `LocalDateTime.now()` directly. A `java.time.Clock` is injected, so the 48-hour rule and the tournament schedule can be tested at any moment.

### Java style

- Java 25: `record` for DTOs, events and value objects; `var` only when the type is obvious on the same line.
- Entities never leave the service layer. Services return records (in `domain`), which controllers send as they are; a response record in `web` is added only when the JSON has to differ.
- Formatting by one tool (Spotless with Google Java Format) run on every build, so style is never a discussion.
- **Comments explain why, not what.** No commented-out code, no dead code, no `TODO` left at submission.
- Zero compiler warnings.

---

## 5. Database

- Schema changes only through **Flyway** migrations: `V1__create_users.sql`, `V2__create_groups.sql`. A migration is never edited after it is committed; fix forward with a new one.
- Rules the database can guard, it guards: foreign keys, `NOT NULL`, `CHECK` constraints, and the `EXCLUDE` constraint that refuses two tournament matches on one court at the same time.
- Leaderboards use window functions (`RANK() OVER (PARTITION BY ...)`).
- No SQL outside the repository layer.

---

## 6. Testing

- **Unit tests for business logic**, not getters and setters: Glicko-2, set and tiebreak validation, every match state transition, the 48-hour rule, seeding, both tournament formats, each ranking scope.
- **Edge cases and invalid input** are tested on purpose: 6–5, 8–6 without a tiebreak, confirming your own score, confirming twice, disputing a confirmed match, 47 h 59 min versus 48 h, a full game, NTRP 5.5.
- **Test names say what they check:** `confirm_whenAlreadyConfirmed_throws`, `autoConfirm_after48Hours_confirmsMatch`.
- Arrange / Act / Assert, one behaviour per test, AssertJ assertions. A test without an assertion is not a test.
- Unit tests run without Spring and without a database. Integration tests (`@SpringBootTest` + Testcontainers PostgreSQL) cover the repositories and the main API flows.
- One command runs everything: `./mvnw verify`. The README states that integration tests need Docker.
- `ArchitectureTest` (ArchUnit) checks the layer rules and that there are no package cycles.

---

## 7. Frontend (Next.js)

- **No business logic.** No score validation, rating maths or permission rules in TypeScript beyond what the UI needs for feedback; the API is the source of truth.
- All API calls go through one typed client (`lib/api.ts`); components never call `fetch` directly.
- TypeScript `strict`. No `any`.
- UI text lives in message files, not in components, so Bulgarian can be added later.
- Colours, spacing and type come from the design tokens in `DESIGN.md` (Tailwind config), never hard-coded hex values.
- Server rendering only for the share-link preview cards (`generateMetadata`).

---

## 8. Security and configuration

- Secrets (JWT key, Google OAuth, database URL) come from environment variables. An `.env.example` lists the names; real values are never committed.
- `application.yml` holds only `${...}` placeholders. In Kubernetes the values come from the `deuce-config` ConfigMap and the `deuce-secrets` Secret (see `docs/INFRA.md`); no password is ever in code, an image or a manifest.
- Spring Actuator exposes `/actuator/health` for the Kubernetes readiness and liveness probes.
- Passwords are hashed with BCrypt. Every endpoint except sign-in and the public share card requires a JWT.
- Authorisation is checked in the service layer ("only the opponent can confirm"), not just in the UI.

---

## 9. Git

- Follow the Git rules in `CLAUDE.md`: no AI trail, one commit per meaningful working piece, clear imperative messages, commits spread across the weeks.
- `.gitignore` covers `target/`, `.next/`, `node_modules/`, IDE folders and `.env`.
- The README holds: what Deuce does, how to build and run it, the architecture diagram, and the patterns section from §3.

---

## Before each commit

- [ ] Every new class can be described in one sentence without "and".
- [ ] No business rule in a controller or in the frontend; no SQL outside a repository.
- [ ] No magic numbers, no duplicated blocks, no empty `catch`.
- [ ] New logic has tests, including an invalid-input case.
- [ ] `./mvnw verify` passes with no warnings.
- [ ] I can explain why the code is built this way, and what I would change if the requirement changed.
