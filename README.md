# Five Dice

A fast, tactile, responsive dice game supporting **Solo Run** and **Local Pass & Play (2–6 players)** with a unified Top 10 high-score leaderboard, built with zero-build vanilla ES modules.

## Features

- **Solo Run:** Enter your name (remembered automatically in `localStorage`, defaulting to `Player 1`) and chase the Top 10.
- **Local Pass & Play (2–6 players):** Dynamically adjust player count while preserving edited names, independent scorecards, scrollable player roster strip, and clear "Up next" handoff cues.
- **Full Upper & Lower Scorecard:** Ones–Sixes with live 63-point / `+35` bonus progress bar, Three of a Kind, Four of a Kind, Full House, Small Straight, Large Straight, Five Dice (with +100 bonus for additional Five Dice after scoring 50), and Chance.
- **Live Score Previews:** Unscored categories show live point previews after rolling, highlighting `0` (bust) in Crimson.
- **Unified Top 10 Leaderboard:** Persists across both modes and all players with rank, name, mode badge, date, score, inline Clear/Confirm reset, and `NEW` badges for newly placed entries.
- **Rules & Style Guide:** Built-in How to Play and Design Tokens views.
- **Responsive Layout:** Designed cleanly for phone and desktop viewports.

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
│   └── logo.svg
├── src/
│   ├── app.js
│   ├── game/
│   │   ├── scoring.js
│   │   └── state.js
│   └── styles/
│       ├── app.css
│       └── tokens.css
└── tests/
    ├── scoring.test.js
    └── state.test.js
```

## Local Development

No build step or external dependencies are required. Serve the project root with any static HTTP server:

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

The live site is https://718labs.github.io/five-dice/.

GitHub Pages serves this repository directly from the root of the `main` branch. There is no build command and no separate build-output directory: `index.html`, `src/`, and `public/` are deployed as static files.
