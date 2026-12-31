---
name: Deuce
description: Clay and stone. A calm, light app on a warm stone ground where one clay red marks what you can do and where you are. For amateur tennis players looking for a game.
colors:
  ground: "#F4F3EF"
  card: "#FFFFFF"
  tray: "#F7F6F2"
  fill: "#EEEDE8"
  ink: "#0F1110"
  ink-2: "#626764"
  line: "#E1DFD8"
  line-strong: "#878C89"
  btn: "#B33B1F"
  btn-top: "#C74D30"
  btn-press: "#9A3118"
  on-btn: "#FFFFFF"
  clay-text: "#B84024"
  tint: "#FDF0EC"
  accent: "#C84B2F"
  error: "#B01C34"
  dark-ground: "#0B0C0B"
  dark-card: "#151716"
  dark-fill: "#1C1F1D"
  dark-control: "#232725"
  dark-ink: "#F0F2F1"
  dark-ink-2: "#969C98"
  dark-line: "#242826"
  dark-btn: "#B33B1F"
  dark-clay-text: "#E87A5E"
  dark-tint: "#281914"
  dark-error: "#E67686"
typography:
  family: "Geist (variable), system-ui fallback"
  rating:      { fontSize: "3.5rem", fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 0.92 }
  title:       { fontSize: "1.5rem", fontWeight: 750, letterSpacing: "-0.025em", lineHeight: 1.12 }
  sheet-title: { fontSize: "1.25rem", fontWeight: 700, letterSpacing: "-0.015em" }
  time:        { fontSize: "1.125rem", fontWeight: 700, letterSpacing: "-0.015em" }
  section:     { fontSize: "1.0625rem", fontWeight: 700, letterSpacing: "-0.015em" }
  row:         { fontSize: "0.9375rem", fontWeight: 650 }
  body:        { fontSize: "0.9375rem", fontWeight: 400, lineHeight: 1.45 }
  secondary:   { fontSize: "0.84375rem", fontWeight: 450 }
  label:       { fontSize: "0.75rem", fontWeight: 650, letterSpacing: "0.04em" }
rounded:
  join: "8px"
  small: "10px"
  large: "14px"
  group: "16px"
  card: "20px"
  sheet: "28px"
spacing:
  gutter: "16px"
  card-gap: "12px"
---

# Design System: Deuce

The look of the app as it is built. The tokens live in `frontend/src/app/globals.css`; this file says what they are for. The mocks in `docs/design/` show the first, green version: they still say what is on each screen, but not its colours, type or shapes.

## 1. Overview

A player should understand any screen at first glance, so nothing is on it that doesn't need to be. The ground is warm stone, the text is near-black ink, and clay, the colour of the courts, is the only accent.

- **Mode:** one hand, a phone, daylight. Players range from young adults to 55+. A 430px column; there is no desktop layout.
- **Less is more.** Short labels, no filler sentences, no explaining the UI in the UI. If a line can go, it goes.
- **Plain words.** Levels are Beginner, Casual, Intermediate, Skilled, Advanced and Expert, never the NTRP number behind them.
- **Familiar patterns.** Large titles, tabs, sheets and a tab bar work as they do elsewhere on the phone.

## 2. Colour: 60 / 30 / 10

| Share | What | Tokens |
|---|---|---|
| **60** | Stone ground and white cards | `--ground`, `--card` |
| **30** | Ink text, grey fills, hairlines | `--ink`, `--ink-2`, `--fill`, `--line` |
| **10** | Clay: the main action, the selected option, you | `--btn`, `--green`, `--accent`, `--tint` |

`--green` is the clay used for text and edges. The name is left over from the first palette.

- **Clay is the only accent.** It marks the main or positive action, what is selected, and what is yours: your avatar, your place, a gain in your last match. Two exceptions carry it for others: the first place in a ranking, and an empty place in a game that can be taken.
- **The selected option** has a tint fill, clay text and a 1.5px clay edge. It is never solid clay, so it can't be mistaken for a button.
- **Red is for errors and for what can't be undone.** `--error` is a deep crimson, cooler than the clay. It is never used for a lost match.
- **A loss is quiet:** ink or grey, never red.

### Dark theme
Light is the default on every device. Dark is chosen in Settings; the app does not follow the system.

It is composed, not inverted: each layer above the background is lighter (`--ground` < `--card` < `--fill` < `--control`). Clay text is lifted to `#E87A5E`; filled buttons stay `#B33B1F` with white text. The welcome and sign-in screens are always light.

## 3. Typography

One family, **Geist**, variable. Hierarchy comes from weight, tight tracking and grey, not from many sizes. All numbers that line up are tabular. The sizes are in the table above and as `text-*` tokens.

- The rating is the largest thing on Me and never wider than the screen.
- Text is at least 11px; only the tiebreak points in a tournament draw are smaller.
- Scores never wrap in the middle.
- Every screen works at 200% text on a 320px phone.
- Geist's Cyrillic must be checked before a Bulgarian version ships.

## 4. Layout

- **Flat by default.** Content lies on the ground, told apart by headings, space and hairlines. **A card is only for something tapped as a whole**: a game in the feed, a group. The top three of a ranking are the one other place that has them.
- **Header:** a bar with the logo (top-level screens) or a back button, and actions on the right; under it the title, an optional line, and tabs flush with the bottom hairline.
- **Lists:** rows with hairlines between them.
- **Main action:** one solid clay button per screen, in a translucent bar pinned to the bottom. On a very short screen a tall bar scrolls with the page instead.
- **Targets** are at least 44px, even where the thing drawn is smaller.

## 5. Shape

| Element | Radius |
|---|---|
| Feed and group cards | 20px |
| Large buttons, inputs, paired options, keypad keys | 14px |
| Chips, score cells | 10px |
| Join, on a card | 8px |
| Level options | 16px |
| Sheets | 28px, top corners |
| Pinned buttons, small buttons, filters, the tab bar, avatars | fully round |

**Corners nest.** Inner radius plus the gap equals the outer radius: Join sits 12px from the edge of a 20px card, so its radius is 8px.

## 6. Components

- **Buttons.** Primary is solid clay with white text. Secondary is clay text on a grey fill; an aside is plain clay text. Neither has an outline.
- **Confirm sheets.** A positive confirm (accept a score) is solid clay. A destructive one (cancel a game, leave) is red text on grey. The way back is always ink on grey.
- **Status** (You're in, Full, Fits you) is plain text with no box, because it can't be tapped.
- **Tab bar:** a floating translucent pill; the active tab is clay, and Post is an ink circle in the middle.
- **Tabs:** clay text and a clay underline that slides in.
- **Feed card:** start and end time with "Fits you" beside them, the club, whether the court is booked, the host's note, then the two sides with a dashed line for the net between them. Each player has their level in words; an open place is a dashed circle with a plus. The level range and Join close the card.
- **Action needed:** scores to enter, confirm or answer come first, on Games and in My games. Each names its one action.
- **Hosting:** the player's own posted games stand above the feed as plain rows, with the places still open.
- **Post a game:** a flat form with no cards. The day is a small month, Monday first; start time, duration and group are fields that open sheets.
- **Scoreboard:** players in rows, sets in columns, for entering and for reading. The winner of a set is heavy ink, the loser grey. Tiebreak points stand small under the number.
- **Score entry:** the selected cell is tinted, and a keypad of 0 to 7 fills it and moves on to the next. A match tiebreak takes both players' points. A set that can't be right is ringed in red, with a sentence that says why.
- **Dispute:** a reason first, then the right score on the same board. Whoever answers sees both scores and accepts or rejects the new one.
- **Rankings:** the top three on a podium, the rest as rows. The player's own row stays pinned above the tab bar until the list reaches it.
- **Level ring:** how far the rating is to the next level, said once inside the ring.
- **After a match** nothing celebrates or consoles: the score, the rating change, the place.

### Motion
Content rises into place in about 0.4s, and a list follows item by item, 45ms apart. A skeleton shows at once and does not animate in. Pinned bars never move; sheets come up from the bottom in 0.32s. On a cold start the score ticks 15–15, 30–30, 40–40 before the welcome. All of it is off under reduced motion.

### Focus
The focus outline shows only while the app is used from a keyboard (`src/lib/input-mode.ts`), so a tap never leaves one behind. A focused control scrolls clear of whatever is pinned over the page. In forced colours, the edges and choices drawn with fills are drawn again with system colours.

## 7. Welcome, sign-in and link previews

- **Welcome:** a black and white photo of a ball on a clay court, with only its seam in clay, fades into near-black. The logo is above it; a game card, a rating and a city rank lie tilted below, and screens shorter than 780px drop them. At the bottom: **Find your next game.**, a clay **Get started**, and **Log in** as a link. After the entrance the photo breathes slowly.
- **Sign in and create account:** the same photo behind a white sheet only as tall as its form.
- **Link previews (1200×630):** the same photo on the right, text on the left, the same in both themes. A game's card shows the day, a large time, the club, the format, the level and the places left. It shows only what anyone with the link may know.
- The photo's author and licence are in `frontend/src/assets/CREDITS.md`.

## 8. Logo

**The split ball.** One circle cut by a vertical gap: the left part is a solid segment (the button's clay), the right part is the **D** of the wordmark, so the ball and the first letter are the same shape. Two sides of one ball is the name itself: deuce, two players level.

- **Construction:** the outline is a true circle. The split sits 25% of the radius left of centre, so the open D reads as wide as a normal capital (half a circle is too narrow for a D). Gap = 0.75 × the scaled stem. The D's stroke is the Urbanist 600 stem scaled to the ball; its counter is a half ellipse from the stem with top and bottom strokes at 0.8 × the side stroke, so it stays open. The ball is 1.3 × cap height, sits on the baseline with a small overshoot, and is followed by **euce** in Urbanist SemiBold 600 at -1% tracking. Urbanist is geometric: its e, u and c are built from circles with flat cuts, the same geometry as the ball, so the D and the letters read as one drawing. It is the logo font only; the interface uses Geist.
- **Colour:** in the app the segment is the button's clay on every ground: `--logo-seg` `#C84B2F`, lifted to `#E87A5E` in the dark theme. The D and euce follow the text colour: ink on stone, `--ink` of the dark theme on dark, white on the photo. The files in `docs/design/brand/` still carry the old clay and pear colours and need re-exporting. One-colour versions (all ink, all white) keep the gap.
- **Symbol:** the ball alone, for the app icon, favicon and avatar-sized spots. **Where it appears:** the header of the top-level tabs (Games, Rankings, Me; screens with a back button show the back button there instead), welcome, sign-in, both link-preview cards, and the push-notification app icon. Home screen icons are the symbol, an ink D with a clay segment, on the off-white ground `#F4F3EF`, square corners (the OS masks them); the maskable icon keeps it inside the safe zone.
- **Minimum size:** symbol 16px, wordmark 20px tall. Clear space around the logo is at least the width of the gap × 2.
- **Don't:** recolour the segment, outline it, set "Deuce" in type next to the symbol, stretch the ball, or close the gap.
- **Files:** `docs/design/brand/`: wordmarks (primary, on-dark, on-clay, black, white, currentColor for inlining), symbols, app icons (clay, dark, light, maskable), `favicon.svg`, PNG exports in `brand/png/`, and the full sheet `logo-sheet.svg`.

## 9. Do and don't

**Do**
- Cut words first.
- Use weight, grey and space to rank information before colour.
- Check both themes, large text and the keyboard for every new screen.

**Don't**
- No white cards around everything.
- No second solid button on a screen.
- No accent colour besides clay, and no red outside errors and destructive actions.
- No coloured side stripes, glows or gradient text.
- No NTRP numbers in front of players.
