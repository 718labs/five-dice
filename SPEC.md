# Five Dice — Specification

## Purpose

Five Dice is a client-side, responsive dice game for solo play and local pass-and-play. It uses original naming and presentation; do not use another game's name, logo, or a lookalike score sheet.

Live site: https://718labs.github.io/five-dice/

## Current features

- Solo Run for one player.
- Local Pass & Play for 2–6 players on one device.
- Player-name entry before play; the solo name is remembered in `localStorage`.
- Thirteen scorecard categories per player: Ones through Sixes, Three of a Kind, Four of a Kind, Full House, Small Straight, Large Straight, Five Dice, and Chance.
- Three rolls per turn, with tap-to-hold dice between rolls.
- Animated dice roll state.
- Live score previews for open categories after a roll.
- Upper-section bonus of 35 points at 63 or more.
- Five Dice scores 50 points; each additional five-of-a-kind after that category has scored 50 adds a 100-point bonus.
- Unified local Top 10 leaderboard across solo and pass-and-play games.
- Built-in How to Play and design-token/style-guide views.
- Responsive layout for phone, tablet, and desktop.

## Product and UX rules

- The game should feel playful, clean, and modern, with rounded corners and comfortable spacing.
- Scoring must feel interactive and game-like, not like filling out a government or doctor's-office form.
- Version 1 has no sound. Sound may be added later.
- Player data and high scores stay in the browser; there is no account or server-side storage.
- Keep the site usable as a static GitHub Pages deployment with relative asset paths.

## Technical shape

- Zero-build vanilla HTML, CSS, and ES modules.
- `index.html` is the entry point.
- `src/app.js` renders the UI and handles events.
- `src/game/state.js` owns turn and game-state transitions.
- `src/game/scoring.js` owns scoring, standings, and leaderboard persistence helpers.
- `src/styles/tokens.css` and `src/styles/app.css` own design tokens and presentation.
- Tests use Node's built-in test runner: `npm test`.
- GitHub Pages serves the repository root from the `main` branch. There is no build command or build-output directory.

## Open items

- Physical-dice mode: players roll real dice, enter the result by tapping dice faces, see category previews, and tap a category to score.
- Double-sided printable score sheets.
- Optional dice sound with a mute control.
- Decide whether Five Dice remains a free traffic/tool product or later adds a small paid tier for printable designs or saved history.
