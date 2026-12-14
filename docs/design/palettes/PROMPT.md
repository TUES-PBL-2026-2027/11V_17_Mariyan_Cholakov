# Deuce: pick a colour palette

I'm designing **Deuce**, a mobile web app (PWA) for amateur tennis players in Sofia. Players post a game, share the link into their Viber/WhatsApp group, play, enter the score, and the opponent confirms it. Every confirmed match moves a Glicko-2 rating and a city ranking. The promise on the welcome screen is "Know where you stand."

**Context that matters for the colour choice**
- Used on phones, often **outdoors in daylight** (at the court), one-handed.
- Users are aged roughly 20 to 60+, so text must stay readable at small sizes.
- Tone: calm, modern, minimal, trustworthy (the rating has to feel fair). Not loud or gamified.
- Structure follows Apple HIG: large titles, grouped lists, segmented controls, bottom tab bar. Font is Geist.
- One action colour (buttons, selected states, the active tab) and one **"you" colour** used only for things about the current user: their rank row, their rating change (+12), their avatar.
- Error red is `#A8243A`, so the action colour shouldn't read as an error.
- **Light theme only** is being decided here.
- The logo is a "D" whose left half is a peach tennis ball.

**The six options** (one image each, same five screens: Games feed, Game detail, Score confirmed, Rankings, Profile):

| File | Name | Action colour | Background | Cards | "You" colour | Ink | Idea |
|---|---|---|---|---|---|---|---|
| `current.png` | Warm court (current) | `#2A4A2F` deep court green | `#F7F3EB` warm linen | `#FFFDF9` | `#F6B79C` peach | `#1F1C17` | Grass-court green, warm and calm |
| `cool.png` | Cool court (previous) | `#1E4636` bottle green | `#F6F5F1` stone | `#FFFFFF` | `#F6B79C` peach | `#1A1D1A` | Same idea, cooler and greyer |
| `grass.png` | Grass | `#1D6E3E` bright tennis green | `#F6F7F2` near white | `#FFFFFF` | `#F6B79C` peach | `#161A15` | Fresher, sportier green |
| `clay.png` | Clay court | `#A4442A` terracotta | `#F8F1E8` sand | `#FFFCF8` | `#BFD6A8` sage | `#23170F` | Red clay court; sage for "you" |
| `hardcourt.png` | Hard court | `#24508E` hard-court blue | `#F5F5F2` | `#FFFFFF` | `#DBEB5C` optic ball yellow | `#14181E` | Broadcast tennis energy |
| `paper.png` | Paper | `#1E1C19` near black | `#F7F6F2` paper | `#FFFFFF` | `#F6B79C` peach | `#1E1C19` | Near-monochrome; peach is the only colour |

**What I want from you**
1. Rank all six, best to worst, for this product and these users.
2. For each one, give the single strongest reason for and against it, including readability in sunlight, colour-blind safety, any clash with the error red, and how well the "you" colour stands out.
3. Pick one winner and say what, if anything, you'd tweak in it (with hex values).

Please judge from the images and the facts above, not from general colour psychology clichés.
