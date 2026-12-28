---
name: Deuce
description: Court Green. A calm, warm-stone app where one deep court green carries every action and a small peach accent only ever means "you". For amateur tennis players who want to know where they stand.
colors:
  field: "#F7F3EB"
  btn: "#2A4A2F"
  btn-press: "#213B25"
  clay: "#2A4A2F"
  clay-strong: "#213B25"
  accent: "#F6B79C"
  on-btn: "#FFFFFF"
  on-fill-ink: "#1F1C17"
  ink: "#1F1C17"
  ink-2: "#6A6358"
  bg: "#F7F3EB"
  card: "#FFFFFF"
  group: "#F0EADF"
  fill: "rgba(40,45,40,.05)"
  track: "rgba(40,45,40,.08)"
  tint: "#E7ECDC"
  tint-2: "#CDD9BC"
  line: "#E6DFD1"
  line-strong: "#8E877A"
  pill: "#E9E2D4"
  dark-bg: "#15130F"
  dark-card: "#1D1B17"
  dark-raise: "#26231E"
  dark-bar: "#2C2823"
  dark-line: "#302C26"
  dark-ink: "#DDD8CF"
  dark-ink-2: "#A39D92"
  dark-clay: "#9DB48A"
  dark-btn: "#4C7046"
  dark-on-btn: "#F3F1EA"
  dark-accent: "#DDA085"
  dark-tint: "#232A1D"
  error: "#A8243A"
  error-bg: "#F8E6E9"
  dark-error: "#DF7682"
  dark-error-bg: "#2B1F21"
  logo-seg: "#2A4A2F"
  dark-logo-seg: "#F6B79C"
typography:
  family: "Geist (variable, wght 300–900), system-ui fallback"
  rating:   { fontSize: "4.25rem", fontWeight: 850, fontStretch: "118%", letterSpacing: "-0.035em", lineHeight: 0.9 }
  title:    { fontSize: "1.75rem", fontWeight: 800, fontStretch: "118%", letterSpacing: "-0.025em", lineHeight: 1.1 }
  section:  { fontSize: "1.25rem", fontWeight: 750, fontStretch: "118%", letterSpacing: "-0.015em" }
  time:     { fontSize: "1.25rem", fontWeight: 700, fontStretch: "108%" }
  row-title:{ fontSize: "1.0625rem", fontWeight: 650, fontStretch: "100%" }
  body:     { fontSize: "1.0625rem", fontWeight: 400, lineHeight: 1.45 }
  secondary:{ fontSize: "0.9375rem", fontWeight: 450 }
  meta:     { fontSize: "0.8125rem", fontWeight: 450 }
  label:    { fontSize: "0.75rem", fontWeight: 650, letterSpacing: "0.04em", textTransform: uppercase }
rounded:
  tag: "8px"
  small: "10px"
  large: "14px"
  group: "16px"
  sheet: "28px"
spacing:
  gutter: "16px"
  row: "18px 16px"
  section-gap: "36px"
  header: "bar 52px · title · sub · 20px bottom"
---

# Design System: Deuce

Source of truth for every screen in `docs/design/`. Tokens live in `docs/design/deuce.css`; this file says why they are what they are. Decided 27 Nov 2026; palette and type changed to Court Green on 30 Nov 2026.

## 1. Overview

**North star: "Court Green".** Calm, modern and professional. A player should understand any screen at first glance, so nothing is on it that doesn't need to be. Warm stone ground, one deep court green for everything you can act on, and a small peach accent that only ever means you. The header sits on the ground, not in a coloured band. The look is flat and crisp: no floating bubbles, no drop shadows on content, hairlines instead of borders.

- **Mode:** Operate. One hand, phone, daylight. Players range from young adults to 55+, so text stays readable at small sizes and outdoors in sun. A 430px column; there is no desktop app (the website is separate).
- **Scope.** Ratings and rankings are singles only; doubles are friendly game posts. Tournaments are a bonus.
- **Less is more.** Short labels, no filler sentences, no explaining the UI in the UI. If a line can go, it goes.
- **Familiar patterns, precise details.** Apple HIG structure (large titles, grouped lists, segmented controls, sheets, tab bar); the brand lives in the court green, the peach and the logo.

## 2. Colour: 60 / 30 / 10

| Share | What | Tokens |
|---|---|---|
| **60** | Warm stone ground, white cards, ink text | `--bg #F7F3EB`, `--card #FFFFFF`, `--group #F0EADF`, `--ink #1F1C17`, `--ink-2 #6A6358`, `--line #E6DFD1` |
| **30** | Court green: primary buttons, selected text and edges, active tab, the logo segment on light | `--btn #2A4A2F`, `--clay #2A4A2F` (text; the token name is historical), `--tint #E7ECDC` |
| **10** (well under) | Peach, **only for your own numbers**: your rating change, your rank row, your latest win, the latest match delta, the chart's current dot, notification dots, YOU tag | `--accent #F6B79C`, always with ink text |

**Why (30 Nov 2026):** clay plus a tennis-ball yellow is what every tennis app looks like. Three calm directions were compared on the Games screen (mono, ink navy, court green); court green won. A peach accent was then picked from four saturations (`#F6B79C`, the third). Clay red, pear and neon ball yellow are gone from the app; red comes back only for errors.

### Named rules
- **Peach means you.** Never decoration, never another player's data. As a marker it is a solid plate with ink text for a gain, and an outlined peach chip for a loss, on your own numbers only (section 6).
- **Green means act or here.** Primary buttons, selection, the active tab. Secondary buttons are white with a hairline and green text (section 6).
- **Red only for errors.** `--error #A8243A` (dark `#DF7682`), always with a warning icon and a sentence that names the fix. A deep cool crimson, so it never reads as the warm light peach. Never used for losses, ranks or decoration.
- **Wins.** Your latest win is peach; other players' wins are weight, not colour.
- **Other players' numbers are quiet.** Rank changes for others are plain text; only your row gets the peach plate.

### Dark theme: composed, not inverted
Light is the default on every device. Dark is chosen in Settings; the app does not follow the system theme.

Elevation is a lighter neutral surface, never a shadow (Material dark-theme guidance):

| Level | Use | Value |
|---|---|---|
| L0 | page background | `#15130F` |
| L1 | header, groups, cards | `#1D1B17` |
| L2 | controls: chips, inputs, segments | `#26231E` |
| L3 | tab bar, sticky rows | `#2C2823` |

Green is lifted so it reads on dark (`--clay #9DB48A`); filled buttons are a calm `#4C7046` with soft light text (`--on-btn #F3F1EA`). Text is never pure white (`#DDD8CF`, secondary `#A39D92`, which keeps 4.5:1 on raised cards). Peach is toned to `#DDA085`. Errors become `#DF7682` on `#2B1F21`. The level ring's progress uses `--clay` in dark so it reads against its track.

## 3. Typography

**One family: Geist** (Vercel), variable 300–900. Chosen 30 Nov 2026 with the Court Green direction, replacing TikTok Sans for a calmer, more neutral voice. Geist Mono is allowed for small data labels. Geist has no width axis, so the `font-stretch` values below no longer apply; display sizes rely on weight and tight tracking. Open point: Geist's Cyrillic coverage must be checked before a Bulgarian UI ships.

- **Display** (numbers and headings): wide (`font-stretch: 118%`), 750–850, tight tracking, tabular numerals. The sporty voice: rating, times, stats, ranks, screen and section titles.
- **Text** (everything you read): normal width, 400–650. `font-optical-sizing: auto`, so small text gets the open text cut and large text the tight display cut, which is the SF Pro Text/Display split in one file.
- **Scores** (6–4 3–6 7–5) stay at normal width so they fit on one line.

| Role | Size | Weight |
|---|---|---|
| Rating | 4.25rem | 850, wide |
| Screen title (h1) | 1.75rem | 800, wide |
| Section (h2) | 1.25rem | 750, wide |
| Time in a row | 1.25rem | 700, 108% |
| Row title, body | 1.0625rem (17px, iOS body) | 650 / 400 |
| Secondary | 0.9375rem | 450, ink-2 |
| Meta | 0.8125rem | 450, ink-2 |
| Label | 0.75rem | 650, uppercase, +0.04em |

No text is set below 12px; the smallest size is the label (0.75rem).

The iOS lock-screen mock uses the system font, because it is iOS, not Deuce.

## 4. Layout system

- **Header (every screen, the iOS large-title pattern):** a 52px bar (back or logo on the left, actions on the right, **never a title**), then the 28px title, then an optional 15px sub, then optional tabs, segment or scoreboard. Same padding everywhere: 16px sides, 20px bottom; tabs sit flush on the bottom edge.
- **Bottom action (every screen that has one):** one sticky bar, 12px padding, translucent material with a hairline on top, a 52px button, an optional 13px note under it.
- **Lists:** plain rows on the white ground with hairline separators inset to the text column (UITableView). Row padding 18px. Feed row = time · club · one quiet meta line (level · km) · compact action.
- **Groups:** secondary content (stats, chart, scoreboard, your semifinal, notices) sits in `--group` fills with no border and no shadow.
- **Air:** 36px between days and sections, 20px between a header and its first block.
- **Minimums:** interactive targets are at least 44px. No text is below 12px.
- **Forced colours** drop fills and shadows, so button edges, chosen options and field focus are drawn again with system colours.

## 5. Shape

| Element | Radius |
|---|---|
| Large buttons (52–54px), inputs, segmented control | 14px |
| Small buttons (Join), chips, day and number pickers, scoreboard cells | 10px |
| Tags (You're in, +14, LIVE, YOU, level) | 8px |
| Groups and cards | 16px |
| Sheets | 28px top corners |

Inner radius plus padding equals outer radius where things nest. Nothing is a full pill except avatars and the level ring.

## 6. Components

- **What you can tap must look tappable, and nothing else may.** Three shapes, never mixed:
  - **Button** = rounded rectangle (14px). Primary: solid green, white text (Join, Confirm, Post). Secondary button: white card, 1px hairline (`--line-strong`), green text. Same 14px radius as primary.
  - **Selection** (chips, filters, day picker, score cells, reasons): Off = hairline outline, ink text. On = tint fill (`--tint`), clay text and a 1.5px clay edge. Never solid green, so a selected filter is never mistaken for a button. Filters are full pills with a chevron.
  - **Status** (You're in, Full, Fits you): plain text, no box. It isn't tappable, so it has no button shape. Fits you is clay text with a small peach dot.
- **Peach dose: 5–10% per screen, only on your own numbers.** Peach marks your rating change (a gain as a filled plate, a loss as an outlined chip), your rank row, your most recent win in the form strip, the latest match delta, the chart's current dot, notification dots, the YOU tag, your level pick in onboarding and the handles of the level range you post. Older results and deltas are plain. Other status text is not peach.
- **White is for things, not grounds.** Cards, buttons, score cells and options are white; screens and bottom sheets (sign in, dispute, how ratings work) sit on the stone `--bg`. The Join in a push notification is the solid green primary.
- **Dark is composed, not inverted.** The background is always the darkest layer and each layer above is lighter: bg `#15130F` < card `#1D1B17` < raised controls and score cells `#26231E`–`#2A2721` < controls on a bar `#322E28`. Never put a darker fill on a lighter surface. Errors in dark are a muted rose `#DF7682` on `#2B1F21`, not a neon red.
- **Dark is calm.** No bright mint fills: the dark primary is a deep green `#4C7046` with soft white text `#F3F1EA`; text is `#DDD8CF`, not pure white; edges are muted (`#9DB48A` selection, `#6D675C` hairlines).
- **Segmented control:** iOS style; a tinted track (`--group`, dark `--raise`) and a raised card as the selected segment, with ink text (dark: a lighter segment). Never green or mint.
- **Tab bar:** full width, flat, translucent, a hairline on top, a 2px clay line over the active tab, clay Post button. No floating pill.
- **Level ring (signature):** the NTRP ring on the profile. Progress is mint (`#B5C9A2`) in light and `--clay` in dark, on a `#DDD5C6` track (dark track `#302C26`). The percentage is said once, inside the ring.
- **Scoreboard:** players as rows, sets as columns, like a court scoreboard. The set winner is a heavy ink number, the loser a light grey one. Confirm uses the same board, read-only.
- **Score entry:** one model for both states. The scoreboard shows all sets; the focused cell is selected (tint fill, clay text, 1.5px clay edge); a stepper below edits it (−, number, +, 52px buttons). A set at 7–6 shows the tiebreak score as "(5)". Set 3 can be a match tiebreak to 10. An invalid set shows the error style on its cell plus an error sentence.
- **Dispute:** opens a sheet with a reason: Score is wrong, with the score the player says is right, or We didn't play. The other side accepts or rejects the proposed score; a rejected one, or a match that was not played, does not count. Ratings stay unchanged until then.
- **Level picker (onboarding):** one card per level with an inset hairline; only the choice gets colour (tint, clay number, peach radio, since you are picking your own level).
- **Tournament draw (exploratory, not in the core plan):** horizontal bracket; your match ringed in green, the live match ringed in ink, YOU as a peach tag.

## 7. Welcome and sign-in (their own rule)

**The court has the logo painted on it:** the Deuce wordmark is baked into `img/court.jpg` as faded court paint (white, peach segment) in the photo's own perspective, lying in the service box along the service line. Also baked in: warm afternoon light from the top, fading down, and one clay ball mark kissing the centre service line ("it's in"). A fine film grain sits over the photo in CSS. `img/court-tall.jpg` is the same photo extended downward for the welcome layout; `img/court-clean.jpg` is the untouched photo.

**Welcome motion:** after the intro, the court photo slowly breathes (6% zoom over 22s). Reduced motion turns it off.

These are the only screens where green is the majority, and they are light-only.

- **Welcome:** a full-bleed photo of a real court surface with white lines (`docs/design/img/court.jpg`: the original clay photo, desaturated and tinted to court green `#2A4A2F`, with the lines kept white). The small logo sits top left in the bar, with the tagline on the right. The score ticks 15–15 → 30–30 → 40–40 and gives way to the promise, set just above the buttons: **Know where you stand.** and its one line; the court with its painted logo fills the top half (about 2.3s, once, then still; reduced motion shows the end state). At the bottom: a white **Get started** with green text, a glass **Look around first** (browse without an account) and a peach **Log in**.
- **Sign in:** the same court with the white logo; a white iOS sheet slides up with Google, "or", email, password and a green **Continue** (signs in, or creates the account if the email is new).
- **Tried and rejected (30 Nov 2026):** a broadcast-style perspective court, a DSK-style cut-out player on flat green, a 3D peach tennis ball, a split-flap scoreboard and a 3D city map. The court photo won because it looks premium and real.
- **Link previews (1200×630, `docs/design/share/`):** the court photo, always court green in both themes, Geist. The site card puts the logo and "Find your next game." on the right so the logo painted on the court shows on the left; the game card carries the logo top left. The chat bubble in Game shows the rendered card (`share/game.png`). The game card is what a group chat sees: the day, a giant time, the club and distance, a white level tag, the host and their rating (Nikolay V. · 1655), and one filled avatar next to a dashed empty one for "1 spot open". Rendered server-side per game (`generateMetadata` + an OG image route).

## 8. Do and don't

**Do**
- Cut words first. Labels of one to three words; no sentence that explains the UI.
- Keep one header pattern, one bottom-action pattern and one radius scale on every screen.
- Use weight and grey to rank information before you reach for colour.
- Check both themes; dark mode is designed with its own layers, not inverted.

**Don't**
- No coloured side stripes on cards, no glows, no drop shadows on content, no bubbly floating bars.
- No grey slabs as list rows.
- No peach for anything that isn't the player; no red outside errors; no ball yellow; no green outline on a value that isn't selected.
- No Sofia-only copy; Deuce is for any city.

## 9. Logo

**The split ball.** One circle cut by a vertical gap: the left part is a solid segment (peach on green and dark, green on stone), the right part is the **D** of the wordmark, so the ball and the first letter are the same shape. Two sides of one ball is the name itself: deuce, two players level.

- **Construction:** the outline is a true circle. The split sits 25% of the radius left of centre, so the open D reads as wide as a normal capital (half a circle is too narrow for a D). Gap = 0.75 × the scaled stem. The D's stroke is the Urbanist 600 stem scaled to the ball; its counter is a half ellipse from the stem with top and bottom strokes at 0.8 × the side stroke, so it stays open. The ball is 1.3 × cap height, sits on the baseline with a small overshoot, and is followed by **euce** in Urbanist SemiBold 600 at -1% tracking. Urbanist is geometric: its e, u and c are built from circles with flat cuts, the same geometry as the ball, so the D and the letters read as one drawing. It is the logo font only; the interface uses Geist.
- **Colour:** the segment is court green on the stone ground and peach on green or dark grounds (the logo is the one allowed decorative use of peach). Tokens: `--logo-seg` `#2A4A2F` on stone, `#F6B79C` on dark. The D and euce follow the text colour: ink on stone, `#DDD8CF` on dark, white on green. The files in `docs/design/brand/` still carry the old clay and pear colours and need re-exporting. One-colour versions (all ink, all white) keep the gap.
- **Symbol:** the ball alone, for the app icon, favicon and avatar-sized spots. **Where it appears:** the header of the top-level tabs (Games, Rankings, Me; screens with a back button show the back button there instead), welcome, sign-in, both link-preview cards, and the push-notification app icon. App icons are court green with a white D and a peach segment, square corners (the OS masks them); the maskable icon keeps the symbol inside the safe zone.
- **Minimum size:** symbol 16px, wordmark 20px tall. Clear space around the logo is at least the width of the gap × 2.
- **Don't:** recolour the segment, outline it, set "Deuce" in type next to the symbol, stretch the ball, or close the gap.
- **Files:** `docs/design/brand/`: wordmarks (primary, on-dark, on-clay, black, white, currentColor for inlining), symbols, app icons (clay, dark, light, maskable), `favicon.svg`, PNG exports in `brand/png/`, and the full sheet `logo-sheet.svg`.

## Round 3 decisions (1 Dec)
- **Rankings:** underline tabs for scope (City / Area / Group), a real ARIA tablist with arrow keys. Age and season are the only filters, as chips under the tabs; no second filter button.
- **Dispute reasons** are a radio list (rows with a radio), never button-shaped. After sending, the disputed screen shows a three-step timeline (sent, the other side answering, settled).
- **After a confirmed match:** a neutral ending, no celebration on a loss. Scoreboard, rating change, rank move, then Rematch and Find a game. A loss delta is an outlined peach chip, not a filled plate.
- **Push** shows only what web push can: icon, name, title, body. No action buttons or chips.
- **Results strip and badges** are plain text and icons; only options use the selection shape.

## Round 4 decisions (1 Dec)
- **One mock story.** Every screen is Mariyan's phone. Ivan sent the score of their Tue 17 Nov match (Mariyan won 6–4 6–7(5) 7–5); before confirming Mariyan is 1630 · #38, after 1642 · #37. Score entry is a separate match tonight against Stefan K. Keep new screens inside this story.
- **Top-level screens** are logo bar, then an h1 (Games, Rankings; the player's name on Profile). Inner screens are back arrow, then an h1.
- **Tiebreak** points sit small under the set number on every scoreboard; in text it is written 6–7(5). Scores never wrap mid-score.
- **Provisional players** (first 3 games) show their rating with "Provisional · 2 of 3 games", a three-step progress instead of the ring, and "Ranked after 3 games" instead of a rank. The rating help sheet explains this and the 48-hour confirmation.

## Round 5 decisions (1 Dec)
- **One change marker.** A change is always rating points from the last match, signed and without an arrow: +8, −1. Rank never carries an arrow.
- **The share preview is fixed art.** The link-preview image is always court green in both themes, because a real preview image is one picture; only the chat bubble around it follows the theme.
- **Confirming can be undone** for 10 seconds on the confirmed screen; Confirm and Dispute sit 16px apart.
- **Disabled buttons** keep at least 3:1 text contrast with a muted fill instead of opacity.
- **Splash.** On a cold start the score ticks 15–15, 30–30, 40–40, centred and large on court green, then fades into the welcome. About 1.1 seconds in total, shown once per cold start, never on in-app navigation, and skipped under reduced motion.
- **Promise line** is set on two lines: "Know where / you stand." (welcome and the site link card).

## Warm palette (1 Dec, default)
The first Court Green read cold: a blue-leaning bottle green, a neutral grey ground and green-black shadows. The palette is now gently warm (a stronger olive-and-linen pass was tried the same day and rejected as too much): a warmer grass green (`#2A4A2F`), a warm linen ground (`#F7F3EB`), cards a touch off white (`#FFFDF9`), warm black ink (`#1F1C17`) with a brown-grey secondary (`#6A6358`), and in dark a warm charcoal ladder (`#15130F` < `#1D1B17` < `#26231E` < `#2C2823`) with a softer sage accent (`#9DB48A`) and buttons `#4C7046`. Shadows and photo scrims are brown-black, and the court photo gets a light golden grade. Peach is unchanged.
The cool version is kept: `docs/design/deuce-cool.css`, `docs/design/DESIGN-cool.md` and `docs/design/share/cool/`. Any screen opens in it with `?palette=cool`, and the gallery has a Warm / Cool switch.

## Concentric corners (1 Dec)
Buttons pinned to the bottom of the screen (the `.foot` bar, `.cta`, bottom sheets) follow the screen's rounded corner. Inner radius = screen radius − inset: `--screen-r: 40px`, `--edge: 16px`, so `--r-edge` = 24px. The inset is the same on the side and the bottom (16px, plus the safe-area inset), otherwise the curves can't line up. Every stacked button in that group takes the same radius. Buttons inside content keep 14px. The gallery frame is 28px because it shows the 40px screen at 0.7 scale.
