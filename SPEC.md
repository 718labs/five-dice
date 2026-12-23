# Five Dice — Specification

## Purpose

Five Dice is a client-side, responsive dice game with three ways to play:
Digital Dice in the browser, a Real Dice Scorekeeper for physical dice at the
table, and printable paper score sheets. It uses original naming and
presentation; do not use another game's name, logo, or a lookalike score sheet.

Live site: https://718labs.github.io/five-dice/

## Current features

### Digital Dice

- Solo Run for one player.
- Local Pass & Play for 2–6 players on one device.
- Player-name entry before play; the solo name is remembered in `localStorage`.
- Three rolls per turn, with tap-to-hold dice between rolls.
- Animated dice roll state.
- Live score previews for open categories after a roll.

### Real Dice Scorekeeper

- Solo or 2–6 players with name entry.
- **Final Roll** entry is the default: roll real dice up to three times, then
  enter the final five dice.
- **Guided Rolls** entry tracks each physical roll: enter the roll, lock it
  in, tap held dice, enter rerolls, and score after any roll; after the third
  roll the player must score.
- Entry style is selectable at setup and changeable between turns without
  losing scores.
- Five visible dice slots plus a 1–6 face keypad, slot editing, backspace,
  and clear. Physical keyboard keys 1–6 and Backspace also work during entry.
- Scoring is blocked until exactly five valid dice are entered and, in Guided
  Rolls, the current roll is locked.
- Current player's scorecard is prominent; all players' totals and progress
  remain visible, with a clear next-player handoff.
- Undo restores the last scored Real Dice turn, including category, totals,
  Five Dice bonus count, active player, round, and entry style.
- In-progress Real Dice games save to `localStorage` and can be resumed or
  discarded from the home screen.

### Scoring and leaderboards

- Thirteen scorecard categories per player: Ones through Sixes, Three of a
  Kind, Four of a Kind, Full House, Small Straight, Large Straight, Five Dice,
  and Chance.
- Upper-section bonus of 35 points at 63 or more.
- Five Dice scores 50 points; each additional five-of-a-kind after that
  category has scored 50 adds a 100-point bonus.
- Separate local **Digital Dice Top 10** and **Real Dice Top 10** boards.
  Solo and multiplayer results share a board within each kind of play.
- Existing entries from the old unified leaderboard migrate to the Digital
  Dice board. Migration merges legacy entries even if an empty or corrupt
  Digital board exists, and removes the legacy key only after the merged
  board persists, so returning home never loses migrated scores.
- Clear/reset is scoped to the selected board.
- Final standings use competition ranking and mark tied winners.

### Printable Score Sheets

- **Standard:** US Letter landscape, two cards per side, three game columns
  per card, dashed cut line; front and back make four cards / twelve games.
- **Large Print:** US Letter landscape, one card per side, six game columns;
  front and back make twelve games.
- **Multiplayer:** US Letter landscape, one complete game per side and a
  second game on the back. The user chooses 2, 3, 4, 5, or 6 players
  (default 6) before printing; player columns widen automatically for
  smaller groups. Each column has a player-name line and a first-player
  circle, and the header has date, first-player, and winner fields.
- Each layout is available in color and black-and-white.
- Browser print view uses exact Letter landscape print CSS and prints only
  the two score-sheet sides. On screen, each exact Letter side scales down
  to fit its preview container at desktop and phone widths, with both
  cards, totals, and footer visible and no horizontal scrolling.
- Downloadable two-page PDFs are provided for all fourteen variants in
  `public/print/`: Standard and Large Print in color/B&W, plus Multiplayer
  for each player count from 2 through 6 in color/B&W.
- Sheets include Five Dice branding, name/date fields (multiplayer sheets
  use player-name columns plus date/first-player/winner fields), all 13 categories,
  scoring hints, upper subtotal, 35-point bonus rule, upper total, lower
  total, Five Dice bonus tally boxes, grand total, printed site URL, and
  double-sided flip-on-long-edge instructions.

### General

- Built-in How to Play and design-token/style-guide views.
- Responsive layout for phone, tablet, and desktop.
- No sound in this build.

## Product and UX rules

- The game should feel playful, clean, and modern, with rounded corners and
  comfortable spacing.
- Scoring must feel interactive and game-like, not like filling out a
  government or doctor's-office form.
- Player data, saved Real Dice games, and high scores stay in the browser;
  there is no account or server-side storage.
- Keep the site usable as a static GitHub Pages deployment with relative
  asset paths.
- Printable sheets stay free. Possible later paid extras are themed sheet
  packs or saved history, not the basic scorekeeper.

## Technical shape

- Zero-build vanilla HTML, CSS, and ES modules.
- `index.html` is the entry point.
- `src/app.js` renders the UI and handles events.
- `src/game/state.js` owns Digital and Real turn transitions, guided-roll
  state, undo snapshots, and Real game serialization/resume validation.
- `src/game/scoring.js` owns scoring, standings, leaderboard boards and
  migration, and solo-name persistence helpers.
- `src/print/sheets.js` owns printable variant definitions, browser print
  markup, and dependency-free PDF generation.
- `src/styles/tokens.css` and `src/styles/app.css` own design tokens,
  presentation, responsive layout, and exact print CSS.
- Tests use Node's built-in test runner: `npm test`.
- GitHub Pages serves the repository root from the `main` branch. There is no
  build command or build-output directory.
- `index.html` cache-busts local CSS and the JavaScript entry with a shared
  `?v=YYYYMMDD-<short-sha>` query; bump it on CSS/JavaScript changes.
- Generated PDFs are ASCII-only PDF files, so they can be deployed through
  the same text-file snapshot path as the rest of the site.

## Open items

- Optional dice sound with a mute control.
- Decide whether later themed printable packs or saved history justify a
  small paid tier; the core game, scorekeeper, and basic sheets remain free.

## PWA (installable)
- `manifest.webmanifest`: standalone display, theme/background from game
  tokens, 192/512 `any` icons + 512 `maskable` icon (safe-zone padded).
- `sw.js`: precaches the app shell (index, versioned CSS/JS, manifest,
  icons); cache-first static assets, network-first navigation with cache
  fallback; `skipWaiting`/`clients.claim`; old caches deleted on activate.
- Cache name is tied to the asset version (`?v=20261223-8d70778` in
  `index.html`): **bump the asset version and the `sw.js` CACHE name
  together** on every CSS/JS change, or installed PWAs keep stale assets.
- Install affordance:
- Rules/help includes permanent “Install on your phone” instructions
  (Android, iPhone/iPad Safari, desktop Chrome/Edge). `beforeinstallprompt` button where supported; iOS
  Share → Add to Home Screen hint. Dismissible, remembered in
  localStorage; hidden when already running standalone.
