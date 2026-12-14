# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router), TypeScript and Tailwind, as a mobile-first web app installable as a PWA. The frontend only displays data and calls a Spring Boot REST API. Server rendering is used for share-link preview cards.

## Users

Amateur tennis players in Sofia who today organise games in Viber, WhatsApp and Facebook groups. They use the app on their phones, often outdoors in daylight, usually arriving from a link shared into their group chat. The first real group is a Sofia tennis group the author's father belongs to, which is the pilot. Group admins are a second audience: they manage members, enter past results and settle disputes.

## Product Purpose

Deuce builds a community for hobby tennis players in Sofia: people who play for pleasure, not professionals. Anyone can find a game with people from their city, friends follow how they improve, and a rating and leaderboard add some fun to friendly matches without turning them into a competition. Success is that a game gets posted, filled, played and confirmed, and that players come back for the next one.

## Positioning

Deuce does not replace the group chat; it plugs into it. A game post is a link shared into the group with a preview card. The name nods to fair games: deuce is 40-40, two players exactly level.

## Operating Context

Games are posted, shared as a link into a chat, joined, played, then scored by both players. The opponent confirms the score, a group admin settles disputes, and a score auto-confirms after 48 hours. Ratings use Glicko-2 with margin of victory and a provisional period for new players. Self-rated NTRP 2.5-5.0 seeds the rating. Leaderboards cover Sofia, district, age group (35+, 45+, 55+), and group.

## Capabilities and Constraints

- Core: profiles, groups with invite links, game posts, matches and results, rating engine, rankings.
- Product: reliability score, clubs and court booking, seasons and badges, email notifications.
- Wow feature chosen: sandbagging detection, an admin review page for players flagged as losing on purpose. Tournaments are not planned.
- UI language: English first. Copy is kept separate from components so Bulgarian can be added.
- Solo school project, due around 2026-12-23. All business logic lives in the Java backend; the frontend has none.
- Future work, not built: doubles, payments, live scoring, native app, other cities, padel.

## Brand Commitments

Name only: "Deuce". No logo, palette or other identity assets exist yet.

## Evidence on Hand

No real users, ratings or match data yet. The pilot group's numbers are collected after launch in week 2. Do not fabricate testimonials or statistics; mockups use clearly placeholder data.

## Product Principles

- Plug into the group chat, never compete with it.
- Fairness is the product: ratings, confirmation and reliability must feel trustworthy.
- A phone in daylight is the real usage scene; the core loop must be fast to finish one-handed.
- Show a player's standing and the next game at a glance.

## Accessibility & Inclusion

Players span ages from young adults to 55+, so text must be readable at small sizes and outdoors in sun. No further product-specific requirement established.
