# Five Dice

Five Dice is a responsive dice game with three ways to play: **Digital Dice**
in the browser, a **Real Dice Scorekeeper** for physical dice at the table,
and **Printable Score Sheets** for paper games. It is built with zero-build
vanilla ES modules and stores scores only on the player's device.

Live site: https://718labs.github.io/five-dice/

## Features

- **Digital Dice:** Solo Run and Local Pass & Play for 2–6 players, animated
  rolls, tap-to-hold dice, live category previews, and clear handoff cues.
- **Real Dice Scorekeeper:** Solo or 2–6 players using real dice.
  - **Final Roll** entry for speed: roll up to three times, then enter the
    final five dice.
  - **Guided Rolls** entry for learning: enter and lock each roll, tap held
    dice, and let the app count rolls left.
  - Entry style can change between turns.
  - Dice-slot editing, face keypad, backspace/clear, undo last score, and
    resume-after-reload from `localStorage`.
- **Full scorecard:** Ones–Sixes with the 63-point / `+35` upper bonus,
  Three of a Kind, Four of a Kind, Full House, Small Straight, Large
  Straight, Five Dice with `+100` bonuses for additional five-of-a-kinds,
  and Chance.
- **Separate leaderboards:** Digital Dice Top 10 and Real Dice Top 10.
  Solo and multiplayer scores share a board within each kind of play; old
  unified-board entries migrate to Digital Dice.
- **Printable score sheets:** Standard two-cards-per-side, Large Print
  one-card-per-side, and Multiplayer one-game-per-side layouts, each in color
  and black-and-white. Multiplayer sheets let you choose 2–6 players before
  printing, with columns widening for smaller groups. The on-screen preview
  scales each side to fit; print from the browser or download a two-page
  US Letter landscape PDF.
- **Rules & Style Guide:** Built-in How to Play and Design Tokens views.
- **Responsive layout:** Phone, tablet, and desktop.

## Printable PDFs

- `public/print/five-dice-score-sheets-standard-color.pdf`
- `public/print/five-dice-score-sheets-standard-black-white.pdf`
- `public/print/five-dice-score-sheets-large-print-color.pdf`
- `public/print/five-dice-score-sheets-large-print-black-white.pdf`
- `public/print/five-dice-score-sheets-multiplayer-{2,3,4,5,6}-players-color.pdf`
- `public/print/five-dice-score-sheets-multiplayer-{2,3,4,5,6}-players-black-white.pdf`

Print double-sided on US Letter, landscape, flip on long edge, at 100% scale.
Standard sheets cut on the dashed center line into four cards. Multiplayer
sheets hold one game per side, with the second game on the back.

## Project Structure

```text
five-dice/
├── index.html
├── package.json
├── README.md
├── SPEC.md
├── STYLE_GUIDE.md
├── public/
│   ├── apple-touch-icon.png
│   ├── favicon-32x32.png
│   ├── favicon.ico
│   ├── logo.svg
│   └── print/
│       └── five-dice-score-sheets-*.pdf
├── src/
│   ├── app.js
│   ├── game/
│   │   ├── scoring.js
│   │   └── state.js
│   ├── print/
│   │   └── sheets.js
│   └── styles/
│       ├── app.css
│       └── tokens.css
└── tests/
    ├── print.test.js
    ├── scoring.test.js
    └── state.test.js
```

## Local Development

No build step or external dependencies are required. Serve the project root
with any static HTTP server:

```bash
# Option 1: Using Node/npx
npx serve .

# Option 2: Using Python
python3 -m http.server 8080
```

Then open `http://localhost:3000` (or `http://localhost:8080`) in your browser.

## Running Tests

Requires Node.js 18+ (uses the built-in `node:test` runner):

```bash
npm test
# or directly:
node --test
```

## Deploying to GitHub Pages

GitHub Pages serves this repository directly from the root of the `main`
branch. There is no build command and no separate build-output directory:
`index.html`, `src/`, and `public/` are deployed as static files.

`index.html` versions the local CSS and JavaScript entry URLs with a
`?v=YYYYMMDD-<short-sha>` query. Bump that version whenever CSS or
JavaScript changes so returning browsers do not keep stale assets.
