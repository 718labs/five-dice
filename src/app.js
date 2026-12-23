import './pwa.js?v=20261223-8d70778';
/**
 * Five Dice — Main UI Renderer & Event Controller
 */

import {
  CATEGORY_META,
  FIVE_DICE_BONUS_POINTS,
  LOWER_CATEGORIES,
  UPPER_BONUS_POINTS,
  UPPER_BONUS_THRESHOLD,
  UPPER_CATEGORIES,
  addGameResultsToLeaderboard,
  clearLeaderboard,
  computeScorecardTotals,
  loadLeaderboard,
  loadSoloName,
  normalizeLeaderboardBoard,
  saveSoloName,
} from './game/scoring.js';

import {
  MAX_PASS_PLAY_PLAYERS,
  MAX_ROLLS_PER_TURN,
  MIN_PASS_PLAY_PLAYERS,
  TOTAL_TURNS,
  backspaceRealDie,
  beginGuidedReroll,
  canScoreCurrentTurn,
  clearRealEntry,
  clearRealGame,
  createGameState,
  enterRealDie,
  enteredDiceComplete,
  getActivePlayer,
  getNextPlayerPreview,
  getPreviewScores,
  getStandings,
  loadRealGame,
  lockGuidedRoll,
  rollDice,
  saveRealGame,
  selectCategory,
  selectRealDieSlot,
  setRealEntryStyle,
  toggleHoldDie,
  undoLastScore,
} from './game/state.js';

import {
  MULTIPLAYER_PLAYER_COUNTS,
  PRINT_VARIANTS,
  getMultiplayerPrintVariant,
  getPrintPreviewFrameHeight,
  getPrintPreviewScale,
  getPrintVariant,
  normalizeMultiplayerPlayerCount,
  renderPrintSheetPages,
} from './print/sheets.js';

const ICONS = {
  dice: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1"/><circle cx="15.5" cy="15.5" r="1"/><circle cx="12" cy="12" r="1"/></svg>`,
  users: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  user: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  trophy: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
  book: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
  palette: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>`,
  lock: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  arrowLeft: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>`,
  refresh: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>`,
  trash: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
  printer: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/></svg>`,
  download: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>`,
  undo: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>`,
  tableDice: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="12" height="12" rx="3"/><circle cx="7" cy="9" r="1"/><circle cx="11" cy="13" r="1"/><path d="M15 3h3a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-3"/></svg>`,
  check: `<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`,
};

// Grid positions (row, col) for pips on a 3x3 die face
const PIP_LAYOUTS = {
  1: [[2, 2]],
  2: [
    [1, 1],
    [3, 3],
  ],
  3: [
    [1, 1],
    [2, 2],
    [3, 3],
  ],
  4: [
    [1, 1],
    [1, 3],
    [3, 1],
    [3, 3],
  ],
  5: [
    [1, 1],
    [1, 3],
    [2, 2],
    [3, 1],
    [3, 3],
  ],
  6: [
    [1, 1],
    [1, 3],
    [2, 1],
    [2, 3],
    [3, 1],
    [3, 3],
  ],
};

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const uiState = {
  view: 'home', // 'home' | 'game' | 'results' | 'rules' | 'style' | 'print'
  playKind: 'digital', // 'digital' | 'real'
  mode: 'solo', // Digital: 'solo' | 'pass-play'
  soloName: loadSoloName(),
  passPlayCount: 2,
  passPlayNames: ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5', 'Player 6'],
  realMode: 'solo',
  realPlayerCount: 2,
  realNames: ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5', 'Player 6'],
  realEntryStyle: 'final',
  savedRealGame: loadRealGame(),
  leaderboardBoard: 'digital',
  leaderboards: {
    digital: loadLeaderboard('digital'),
    real: loadLeaderboard('real'),
  },
  newLeaderboardIds: [],
  newLeaderboardBoard: 'digital',
  confirmClearBoard: null,
  game: null,
  lastStandings: [],
  rollingAnimation: false,
  handoffMessage: null,
  resultsSavedForCurrentGame: false,
  printVariantId: 'standard-color',
  printMultiplayerCount: 6,
};

const appRoot = document.getElementById('app');

function renderPips(value) {
  const pips = PIP_LAYOUTS[value] || [];
  const isAmberFace = value === 1 || value === 3;
  return pips
    .map(([row, col], pipIdx) => {
      const amberCenter = value === 5 && pipIdx === 2;
      const colorClass = amberCenter || isAmberFace ? 'amber' : 'emerald';
      return `<span class="pip ${colorClass}" style="grid-row:${row};grid-column:${col};"></span>`;
    })
    .join('');
}

function renderDieFace(value, held, index, rolling, disabled) {
  return `
    <div class="die-slot">
      <button
        type="button"
        class="die-btn ${held ? 'held' : ''} ${rolling && !held ? 'rolling' : ''}"
        data-action="toggle-hold"
        data-index="${index}"
        aria-label="Die ${index + 1}, showing ${value}${held ? ', held' : ''}"
        aria-pressed="${held ? 'true' : 'false'}"
        ${disabled ? 'disabled' : ''}
      >
        ${renderPips(value)}
      </button>
      <span class="die-hold-label ${held ? 'held' : ''}">${held ? 'Held' : disabled ? '' : 'Tap'}</span>
    </div>
  `;
}

function renderRealEntrySlot(game, index) {
  const value = game.enteredDice[index];
  const held = game.held[index];
  const guidedLocked = game.entryStyle === 'guided' && game.guidedRollLocked && !game.awaitingEntry;
  const selected = game.awaitingEntry && game.selectedEntryIndex === index;
  const action = guidedLocked ? 'toggle-hold' : 'select-real-slot';
  const label = value === null
    ? `Die slot ${index + 1}, empty${selected ? ', selected' : ''}`
    : `Die ${index + 1}, showing ${value}${held ? ', held' : ''}${selected ? ', selected' : ''}`;
  const slotLabel = held ? 'Held' : selected ? 'Enter' : guidedLocked ? 'Tap' : value === null ? 'Empty' : 'Set';
  return `
    <div class="die-slot">
      <button
        type="button"
        class="die-btn entry-die ${value === null ? 'empty' : ''} ${held ? 'held' : ''} ${selected ? 'selected' : ''}"
        data-action="${action}"
        data-index="${index}"
        aria-label="${label}"
        aria-pressed="${held || selected ? 'true' : 'false'}"
      >
        ${value === null ? '<span class="entry-die-question" aria-hidden="true">?</span>' : renderPips(value)}
      </button>
      <span class="die-hold-label ${held || selected ? 'held' : ''}">${slotLabel}</span>
    </div>
  `;
}

function renderFaceKeypad(game) {
  const disabled = !game.awaitingEntry;
  return `
    <div class="face-keypad" role="group" aria-label="Enter a die face">
      ${[1, 2, 3, 4, 5, 6].map((value) => `
        <button
          type="button"
          class="face-key"
          data-action="enter-real-die"
          data-value="${value}"
          aria-label="Enter ${value}"
          ${disabled ? 'disabled' : ''}
        >
          <span class="face-key-die" aria-hidden="true">${renderPips(value)}</span>
          <span>${value}</span>
        </button>
      `).join('')}
      <button type="button" class="face-key face-key-action" data-action="backspace-real-die" ${disabled ? 'disabled' : ''}>
        <span aria-hidden="true">⌫</span><span>Back</span>
      </button>
      <button type="button" class="face-key face-key-action" data-action="clear-real-entry" ${disabled ? 'disabled' : ''}>
        <span aria-hidden="true">×</span><span>Clear</span>
      </button>
    </div>
  `;
}

function renderTopbar() {
  const showBackHome = uiState.view !== 'home';
  return `
    <header class="topbar">
      <button type="button" class="brand-link" data-action="go-home" aria-label="Return to Five Dice Home">
        <img src="./public/logo.svg" alt="" class="brand-logo" width="40" height="40" />
        <span class="brand-wordmark">Five Dice</span>
      </button>
      <nav class="topbar-actions" aria-label="Primary navigation">
        <button type="button" class="btn btn-ghost btn-sm" data-action="go-print">
          ${ICONS.printer}<span>Print Sheets</span>
        </button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="go-rules">
          ${ICONS.book}<span>Rules</span>
        </button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="go-style">
          ${ICONS.palette}<span>Style Guide</span>
        </button>
        ${
          showBackHome
            ? `<button type="button" class="btn btn-secondary btn-sm" data-action="go-home">${ICONS.arrowLeft}<span>Home</span></button>`
            : ''
        }
      </nav>
    </header>
  `;
}

function renderLeaderboardCard(board = uiState.leaderboardBoard, highlightIds = []) {
  const normalizedBoard = normalizeLeaderboardBoard(board);
  const highlightSet = new Set(
    uiState.newLeaderboardBoard === normalizedBoard ? highlightIds : [],
  );
  const entries = uiState.leaderboards[normalizedBoard] || [];
  const boardLabel = normalizedBoard === 'real' ? 'Real Dice' : 'Digital Dice';

  const clearControl = entries.length
    ? uiState.confirmClearBoard === normalizedBoard
      ? `
        <div class="leaderboard-clear-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-action="cancel-clear-lb">Cancel</button>
          <button type="button" class="btn btn-danger-outline btn-sm" data-action="confirm-clear-lb" data-board="${normalizedBoard}">Clear ${boardLabel}</button>
        </div>
      `
      : `<button type="button" class="btn btn-ghost btn-sm" data-action="request-clear-lb" data-board="${normalizedBoard}">${ICONS.trash}<span>Clear</span></button>`
    : '';

  const listHtml = entries.length
    ? `<div class="leaderboard-list">
        ${entries
          .map((entry, idx) => {
            const rank = idx + 1;
            const isTop = rank === 1;
            const isNew = highlightSet.has(entry.id);
            const modeLabel = entry.mode === 'pass-play'
              ? (normalizedBoard === 'real' ? 'Real Multiplayer' : 'Pass & Play')
              : (normalizedBoard === 'real' ? 'Real Solo' : 'Solo Run');
            const modeBadgeClass = entry.mode === 'pass-play' ? 'badge-slate' : 'badge-emerald-soft';
            return `
              <div class="leaderboard-item ${isTop ? 'top-rank' : ''} ${isNew ? 'is-new' : ''}">
                <div class="lb-left">
                  <span class="lb-rank">#${rank}</span>
                  <div class="lb-meta">
                    <div class="lb-name-row">
                      <span class="lb-name">${escapeHtml(entry.name)}</span>
                      ${isNew ? '<span class="badge badge-amber">NEW</span>' : ''}
                    </div>
                    <div class="lb-sub">
                      <span class="badge ${modeBadgeClass}">${modeLabel}</span>
                      <span class="caption">${escapeHtml(entry.date)}</span>
                    </div>
                  </div>
                </div>
                <span class="lb-score">${entry.score}</span>
              </div>
            `;
          })
          .join('')}
      </div>`
    : `<div class="empty-state">
        ${ICONS.trophy}
        <p>No ${boardLabel} high scores yet. Finish a game to claim #1.</p>
      </div>`;

  return `
    <section class="card" aria-labelledby="leaderboard-heading">
      <div class="leaderboard-header">
        <div style="display:flex;align-items:center;gap:8px;">
          ${ICONS.trophy}
          <h2 id="leaderboard-heading" class="h2-title">Top 10 High Scores</h2>
        </div>
        ${clearControl}
      </div>
      <div class="leaderboard-tabs" role="tablist" aria-label="Leaderboard board">
        ${['digital', 'real'].map((tabBoard) => `
          <button
            type="button"
            role="tab"
            class="leaderboard-tab ${normalizedBoard === tabBoard ? 'active' : ''}"
            aria-selected="${normalizedBoard === tabBoard ? 'true' : 'false'}"
            data-action="set-leaderboard-board"
            data-board="${tabBoard}"
          >${tabBoard === 'real' ? 'Real Dice' : 'Digital Dice'}</button>
        `).join('')}
      </div>
      ${listHtml}
    </section>
  `;
}

function renderPlayerCountPills({ count, action, min = MIN_PASS_PLAY_PLAYERS }) {
  const pills = [];
  for (let c = min; c <= MAX_PASS_PLAY_PLAYERS; c += 1) {
    pills.push(`
      <button
        type="button"
        class="count-pill ${count === c ? 'active' : ''}"
        data-action="${action}"
        data-count="${c}"
        aria-pressed="${count === c ? 'true' : 'false'}"
      >${c}</button>
    `);
  }
  return `<div class="player-count-pills" role="group" aria-label="Select number of players">${pills.join('')}</div>`;
}

function renderNameInputs({ names, count, inputName }) {
  return `
    <div class="player-names-grid">
      ${Array.from({ length: count }, (_, idx) => `
        <div class="player-name-row">
          <span class="player-index-dot">${idx + 1}</span>
          <input
            class="text-input"
            type="text"
            maxlength="24"
            placeholder="Player ${idx + 1}"
            value="${escapeHtml(names[idx] ?? `Player ${idx + 1}`)}"
            data-input="${inputName}"
            data-index="${idx}"
            aria-label="Player ${idx + 1} name"
          />
        </div>
      `).join('')}
    </div>`;
}

function renderSoloNameField(inputName = 'solo-name') {
  return `
    <div class="field-group">
      <label class="field-label" for="${inputName}-input">
        <span>Your Name</span>
        <span class="caption">Saved automatically</span>
      </label>
      <input
        id="${inputName}-input"
        class="text-input"
        type="text"
        maxlength="24"
        placeholder="Player 1"
        value="${escapeHtml(uiState.soloName)}"
        data-input="${inputName}"
      />
    </div>`;
}

function renderDigitalSetup() {
  const isSolo = uiState.mode === 'solo';
  return `
    <div class="setup-panel" aria-label="Digital Dice setup">
      <div class="setup-heading">
        <span class="badge badge-emerald">Digital Dice</span>
        <p>Roll in the app, tap dice to hold them, and chase the upper bonus.</p>
      </div>
      <div class="mode-tabs" role="tablist" aria-label="Digital game mode">
        <button type="button" role="tab" class="mode-tab ${isSolo ? 'active' : ''}" aria-selected="${isSolo}" data-action="set-mode" data-mode="solo">
          ${ICONS.user}<span>Solo Run</span>
        </button>
        <button type="button" role="tab" class="mode-tab ${!isSolo ? 'active' : ''}" aria-selected="${!isSolo}" data-action="set-mode" data-mode="pass-play">
          ${ICONS.users}<span>Local Pass &amp; Play</span>
        </button>
      </div>
      ${isSolo ? renderSoloNameField() : `
        <div class="field-group">
          <span class="field-label"><span>Number of Players</span><span class="caption">2 to 6 players</span></span>
          ${renderPlayerCountPills({ count: uiState.passPlayCount, action: 'set-player-count' })}
        </div>
        <div class="field-group">
          <span class="field-label">Player Names</span>
          ${renderNameInputs({ names: uiState.passPlayNames, count: uiState.passPlayCount, inputName: 'pass-play-name' })}
        </div>`}
      <button type="button" class="btn btn-primary btn-full" data-action="start-game">
        ${ICONS.dice}<span>Start ${isSolo ? 'Solo Run' : `${uiState.passPlayCount}-Player Game`}</span>
      </button>
    </div>`;
}

function renderRealSetup() {
  const isSolo = uiState.realMode === 'solo';
  const saved = uiState.savedRealGame;
  const savedSummary = saved
    ? `${saved.players.map((player) => player.name).join(', ')} · Turn ${saved.turnNumber} of ${TOTAL_TURNS} · ${saved.entryStyle === 'guided' ? 'Guided Rolls' : 'Final Roll'}`
    : '';
  return `
    <div class="setup-panel" aria-label="Real Dice Scorekeeper setup">
      <div class="setup-heading">
        <span class="badge badge-amber">Real Dice Scorekeeper</span>
        <p>Roll real dice at the table. Five Dice keeps every scorecard, bonus, and total.</p>
      </div>

      ${saved ? `
        <div class="resume-card" role="status">
          <div>
            <strong>Saved game ready</strong>
            <span>${escapeHtml(savedSummary)}</span>
          </div>
          <div class="resume-actions">
            <button type="button" class="btn btn-primary btn-sm" data-action="resume-real-game">Resume</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="discard-real-game">Discard</button>
          </div>
        </div>` : ''}

      <div class="mode-tabs" role="tablist" aria-label="Real Dice player mode">
        <button type="button" role="tab" class="mode-tab ${isSolo ? 'active' : ''}" aria-selected="${isSolo}" data-action="set-real-mode" data-mode="solo">
          ${ICONS.user}<span>Solo</span>
        </button>
        <button type="button" role="tab" class="mode-tab ${!isSolo ? 'active' : ''}" aria-selected="${!isSolo}" data-action="set-real-mode" data-mode="pass-play">
          ${ICONS.users}<span>Multiplayer</span>
        </button>
      </div>

      ${isSolo ? renderSoloNameField('real-solo-name') : `
        <div class="field-group">
          <span class="field-label"><span>Number of Players</span><span class="caption">2 to 6 players</span></span>
          ${renderPlayerCountPills({ count: uiState.realPlayerCount, action: 'set-real-player-count' })}
        </div>
        <div class="field-group">
          <span class="field-label">Player Names</span>
          ${renderNameInputs({ names: uiState.realNames, count: uiState.realPlayerCount, inputName: 'real-player-name' })}
        </div>`}

      <div class="field-group">
        <span class="field-label"><span>How will you enter rolls?</span><span class="caption">Changeable between turns</span></span>
        <div class="entry-style-grid" role="radiogroup" aria-label="Real Dice entry style">
          <button type="button" role="radio" aria-checked="${uiState.realEntryStyle === 'final'}" class="entry-style-card ${uiState.realEntryStyle === 'final' ? 'active' : ''}" data-action="set-real-entry-style" data-style="final">
            <strong>Final Roll</strong>
            <span>Fastest. Roll up to three times, then enter the final five dice.</span>
            <em>Recommended</em>
          </button>
          <button type="button" role="radio" aria-checked="${uiState.realEntryStyle === 'guided'}" class="entry-style-card ${uiState.realEntryStyle === 'guided' ? 'active' : ''}" data-action="set-real-entry-style" data-style="guided">
            <strong>Guided Rolls</strong>
            <span>Enter each roll, tap held dice, and let the app count rolls left.</span>
            <em>Best for learning</em>
          </button>
        </div>
      </div>

      <button type="button" class="btn btn-primary btn-full" data-action="start-real-game">
        ${ICONS.tableDice}<span>Start Real Dice ${isSolo ? 'Solo Game' : `${uiState.realPlayerCount}-Player Game`}</span>
      </button>
    </div>`;
}

function renderHomeView() {
  const choices = [
    {
      id: 'digital',
      icon: ICONS.dice,
      title: 'Digital Dice',
      text: 'Solo Run or pass-and-play with animated dice in the app.',
      action: 'choose-play-kind',
    },
    {
      id: 'real',
      icon: ICONS.tableDice,
      title: 'Real Dice Scorekeeper',
      text: 'Use your own dice. The app handles scoring for 1–6 players.',
      action: 'choose-play-kind',
    },
    {
      id: 'print',
      icon: ICONS.printer,
      title: 'Printable Score Sheets',
      text: 'Standard, large-print, and multiplayer sheets for 2–6 players.',
      action: 'go-print',
    },
  ];

  return `
    ${renderTopbar()}
    <main class="home-grid">
      <section class="card">
        <div class="hero-brand">
          <img src="./public/logo.svg" alt="Five Dice Logo" class="brand-logo-lg" width="64" height="64" />
          <div>
            <h1 class="display-title">Five Dice</h1>
            <p class="hero-subtitle">Play on screen, score real dice at the table, or print fresh score sheets.</p>
          </div>
        </div>

        <div class="home-choice-grid" aria-label="Choose how to play">
          ${choices.map((choice) => `
            <button
              type="button"
              class="home-choice ${uiState.playKind === choice.id ? 'active' : ''}"
              data-action="${choice.action}"
              data-kind="${choice.id}"
              aria-pressed="${uiState.playKind === choice.id ? 'true' : 'false'}"
            >
              <span class="home-choice-icon">${choice.icon}</span>
              <strong>${choice.title}</strong>
              <span>${choice.text}</span>
            </button>
          `).join('')}
        </div>

        ${uiState.playKind === 'real' ? renderRealSetup() : renderDigitalSetup()}

        <div class="quick-links-row">
          <button type="button" class="btn btn-secondary btn-sm" data-action="go-rules">
            ${ICONS.book}<span>How to Play</span>
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="go-print">
            ${ICONS.printer}<span>Printable Score Sheets</span>
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="go-style">
            ${ICONS.palette}<span>Style Guide</span>
          </button>
        </div>
      </section>

      ${renderLeaderboardCard(uiState.leaderboardBoard, uiState.newLeaderboardIds)}
    </main>
    <footer class="footer-note">Five Dice · Digital and Real Dice scores stay on this device</footer>
  `;
}

function renderScoreRow(catId, value, preview) {
  const meta = CATEGORY_META[catId];
  const isScored = typeof value === 'number';
  const hasPreview = !isScored && typeof preview === 'number';
  const isBust = hasPreview && preview === 0;

  let valueClass = 'empty';
  let displayText = '—';

  if (isScored) {
    valueClass = 'locked';
    displayText = String(value);
  } else if (hasPreview) {
    valueClass = isBust ? 'bust' : 'preview';
    displayText = String(preview);
  }

  return `
    <button
      type="button"
      class="score-row ${isScored ? 'scored' : ''} ${isBust ? 'preview-bust' : ''}"
      data-action="select-category"
      data-category="${catId}"
      ${!hasPreview ? 'disabled' : ''}
      title="${escapeHtml(meta.description)}"
    >
      <span class="score-row-label">
        <span class="score-row-title">${escapeHtml(meta.label)}</span>
        <span class="caption">${escapeHtml(meta.shortLabel)}${isBust ? ' · Bust' : ''}</span>
      </span>
      <span class="score-row-value ${valueClass}">${displayText}</span>
    </button>
  `;
}


function isFreshRealTurnUi(game) {
  return game.gameKind === 'real'
    && !game.isGameOver
    && game.enteredDice.every((value) => value === null)
    && !game.guidedRollLocked
    && game.rollsLeft === MAX_ROLLS_PER_TURN
    && !game.hasRolledThisTurn;
}

function renderRealDicePanel(game, activePlayer, nextPlayer) {
  const complete = enteredDiceComplete(game);
  const canScore = canScoreCurrentTurn(game);
  const guided = game.entryStyle === 'guided';
  const rollDotsHtml = Array.from({ length: MAX_ROLLS_PER_TURN }, (_, idx) => {
    const remaining = idx < game.rollsLeft;
    return `<span class="roll-dot ${remaining ? 'remaining' : ''}" aria-hidden="true"></span>`;
  }).join('');

  let status = '';
  let primaryAction = '';
  if (!guided) {
    status = complete
      ? 'Final roll entered. Pick an open category to score it.'
      : `Roll your real dice up to three times, then tap the faces you finished with. ${game.enteredDice.filter((value) => value !== null).length} of 5 entered.`;
  } else if (game.awaitingEntry) {
    const rollNumber = MAX_ROLLS_PER_TURN - game.rollsLeft + 1;
    status = complete
      ? `Roll ${rollNumber} entered. Lock it in, then hold dice or score.`
      : `Roll ${rollNumber} of 3: throw the unheld real dice and tap what you rolled.`;
    primaryAction = `
      <button type="button" class="btn btn-primary btn-full" data-action="lock-guided-roll" ${complete ? '' : 'disabled'}>
        ${ICONS.check}<span>Lock In Roll ${rollNumber}</span>
      </button>`;
  } else if (game.rollsLeft > 0) {
    status = canScore
      ? `${game.rollsLeft} ${game.rollsLeft === 1 ? 'roll' : 'rolls'} left. Tap dice to hold them, reroll the rest, or score now.`
      : 'Enter the reroll to continue.';
    primaryAction = `
      <button type="button" class="btn btn-primary btn-full" data-action="begin-guided-reroll" ${game.held.every(Boolean) ? 'disabled' : ''}>
        ${ICONS.dice}<span>Enter Reroll (${game.rollsLeft} left)</span>
      </button>`;
  } else {
    status = 'Third roll locked. Choose an open category to score.';
  }

  return `
    <section class="card card-compact dice-panel real-dice-panel" aria-label="Real Dice entry">
      <div class="dice-tray-header">
        <span class="caption" style="font-size:13px;">
          ${guided ? `Rolls left: <strong style="color:var(--color-ivory);">${game.rollsLeft}</strong>` : '<strong style="color:var(--color-ivory);">Final Roll entry</strong>'}
        </span>
        ${guided ? `<div class="rolls-dots" aria-label="${game.rollsLeft} of ${MAX_ROLLS_PER_TURN} rolls remaining">${rollDotsHtml}</div>` : '<span class="badge badge-amber">Real Dice</span>'}
      </div>

      <div class="dice-row" role="group" aria-label="Entered real dice">
        ${game.enteredDice.map((_, idx) => renderRealEntrySlot(game, idx)).join('')}
      </div>

      ${renderFaceKeypad(game)}
      ${primaryAction}

      <p class="caption real-entry-status" role="status">${status}</p>

      <div class="real-panel-actions">
        <button type="button" class="btn btn-secondary btn-sm" data-action="undo-last-score" ${game.scoreHistory?.length ? '' : 'disabled'}>
          ${ICONS.undo}<span>Undo Last Score</span>
        </button>
        <span class="caption">Saved on this device</span>
      </div>

      ${nextPlayer ? `<div class="up-next-cue">Up next: <strong>${escapeHtml(nextPlayer.name)}</strong></div>` : ''}
      <span class="sr-only">${escapeHtml(activePlayer.name)} is entering real dice.</span>
    </section>`;
}

function renderGameView() {
  const game = uiState.game;
  if (!game) {
    uiState.view = 'home';
    return renderHomeView();
  }

  const activePlayer = getActivePlayer(game);
  const nextPlayer = getNextPlayerPreview(game);
  const totals = computeScorecardTotals(activePlayer.scorecard, activePlayer.fiveDiceBonusCount);
  const previews = getPreviewScores(game);

  const rosterHtml = game.players
    .map((player, idx) => {
      const pTotals = computeScorecardTotals(player.scorecard, player.fiveDiceBonusCount);
      const isActive = idx === game.activePlayerIndex;
      return `
        <div class="roster-pill ${isActive ? 'active' : ''}">
          <div class="roster-pill-info">
            <span class="roster-pill-name">${escapeHtml(player.name)}</span>
            <span class="roster-pill-turns">${pTotals.filledCount}/13 scored</span>
          </div>
          <span class="roster-pill-score">${pTotals.grandTotal}</span>
        </div>
      `;
    })
    .join('');

  const rollDotsHtml = Array.from({ length: MAX_ROLLS_PER_TURN }, (_, idx) => {
    const remaining = idx < game.rollsLeft;
    return `<span class="roll-dot ${remaining ? 'remaining' : ''}" aria-hidden="true"></span>`;
  }).join('');

  const rollButtonLabel =
    game.rollsLeft === MAX_ROLLS_PER_TURN
      ? 'Roll Dice'
      : game.rollsLeft > 0
      ? `Roll Again (${game.rollsLeft} left)`
      : 'Choose a Category';

  const bonusEarned = totals.upperBonus > 0;
  const bonusLabel = bonusEarned
    ? `Bonus Unlocked (+${UPPER_BONUS_POINTS})`
    : `${totals.upperRemaining} to +${UPPER_BONUS_POINTS} bonus`;

  const handoffHtml = uiState.handoffMessage
    ? `
      <div class="handoff-banner" role="status">
        <span>${escapeHtml(uiState.handoffMessage)}</span>
      </div>
    `
    : '';

  return `
    ${renderTopbar()}
    <main style="display:flex;flex-direction:column;gap:var(--space-lg);">
      <div class="game-header-bar">
        <div class="turn-status">
          <span class="badge badge-emerald">${escapeHtml(activePlayer.name)}</span>
          <span class="h2-title">Turn ${game.turnNumber} of ${TOTAL_TURNS}</span>
          <span class="badge badge-slate">${game.gameKind === 'real' ? 'Real Dice' : 'Digital Dice'} · ${game.mode === 'pass-play' ? (game.gameKind === 'real' ? 'Multiplayer' : 'Pass & Play') : 'Solo'}</span>
          ${game.gameKind === 'real' ? `
            <span class="entry-style-toggle" role="group" aria-label="Entry style for this turn">
              <button type="button" class="${game.entryStyle === 'final' ? 'active' : ''}" data-action="set-current-entry-style" data-style="final" ${isFreshRealTurnUi(game) ? '' : 'disabled'}>Final Roll</button>
              <button type="button" class="${game.entryStyle === 'guided' ? 'active' : ''}" data-action="set-current-entry-style" data-style="guided" ${isFreshRealTurnUi(game) ? '' : 'disabled'}>Guided Rolls</button>
            </span>` : ''}
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-action="restart-game">
          ${ICONS.refresh}<span>New Game</span>
        </button>
      </div>

      ${game.players.length > 1 ? `<div class="roster-strip" aria-label="Players roster">${rosterHtml}</div>` : ''}

      ${handoffHtml}

      <div class="game-layout">
        ${game.gameKind === 'real' ? renderRealDicePanel(game, activePlayer, nextPlayer) : `
        <section class="card card-compact dice-panel" aria-label="Dice Tray">
          <div class="dice-tray-header">
            <span class="caption" style="font-size:13px;">Rolls left: <strong style="color:var(--color-ivory);">${game.rollsLeft}</strong></span>
            <div class="rolls-dots" aria-label="${game.rollsLeft} of ${MAX_ROLLS_PER_TURN} rolls remaining">
              ${rollDotsHtml}
            </div>
          </div>

          <div class="dice-row" role="group" aria-label="Five dice">
            ${game.dice
              .map((val, idx) =>
                renderDieFace(val, game.held[idx], idx, uiState.rollingAnimation, !game.hasRolledThisTurn),
              )
              .join('')}
          </div>

          <button
            type="button"
            class="btn btn-primary btn-full"
            data-action="roll-dice"
            ${game.rollsLeft <= 0 ? 'disabled' : ''}
          >
            ${ICONS.dice}<span>${rollButtonLabel}</span>
          </button>

          <p class="caption" style="margin:0;text-align:center;">
            ${
              game.hasRolledThisTurn
                ? game.rollsLeft > 0
                  ? 'Tap any die to hold it before rolling again, or score a category.'
                  : 'No rolls left — select an open category on your scorecard.'
                : 'Roll the dice to begin your turn and preview available scores.'
            }
          </p>

          ${
            nextPlayer
              ? `<div class="up-next-cue">Up next: <strong>${escapeHtml(nextPlayer.name)}</strong></div>`
              : ''
          }
        </section>
        `}
        <section class="scorecard-grid" aria-label="Scorecard for ${escapeHtml(activePlayer.name)}">
          <div class="score-section">
            <div class="score-section-header">
              <h2 class="h2-title">Upper Section</h2>
              <span class="score-mono">${totals.upperSubtotal}</span>
            </div>

            <div class="bonus-meter">
              <div class="bonus-meter-top">
                <span style="font-weight:600;color:${bonusEarned ? 'var(--color-accent)' : 'var(--color-ivory)'};">
                  ${totals.upperSubtotal} / ${UPPER_BONUS_THRESHOLD}
                </span>
                <span class="caption" style="color:${bonusEarned ? 'var(--color-accent)' : 'var(--color-muted)'};">
                  ${bonusLabel}
                </span>
              </div>
              <div class="bonus-progress-track" role="progressbar" aria-valuenow="${totals.upperSubtotal}" aria-valuemin="0" aria-valuemax="${UPPER_BONUS_THRESHOLD}">
                <div class="bonus-progress-fill ${bonusEarned ? 'complete' : ''}" style="width:${totals.upperProgress}%;"></div>
              </div>
            </div>

            <div class="score-rows">
              ${UPPER_CATEGORIES.map((cat) => renderScoreRow(cat, activePlayer.scorecard[cat], previews[cat])).join('')}
            </div>

            <div class="score-summary-bar">
              <span class="caption" style="font-size:13px;">Upper Total (+Bonus)</span>
              <span class="score-mono" style="color:${bonusEarned ? 'var(--color-accent)' : 'var(--color-ivory)'};">${totals.upperTotal}</span>
            </div>
          </div>

          <div class="score-section">
            <div class="score-section-header">
              <h2 class="h2-title">Lower Section</h2>
              <span class="score-mono">${totals.lowerTotal}</span>
            </div>

            <div class="score-rows">
              ${LOWER_CATEGORIES.map((cat) => renderScoreRow(cat, activePlayer.scorecard[cat], previews[cat])).join('')}
            </div>

            ${
              totals.fiveDiceBonusCount > 0
                ? `<div class="score-summary-bar" style="border-top-style:dashed;">
                    <span class="caption" style="color:var(--color-accent);">Five Dice Bonus (${totals.fiveDiceBonusCount} × ${FIVE_DICE_BONUS_POINTS})</span>
                    <span class="score-mono" style="color:var(--color-accent);">+${totals.fiveDiceBonus}</span>
                  </div>`
                : ''
            }

            <div class="score-summary-bar">
              <span class="caption" style="font-size:14px;font-weight:600;color:var(--color-ivory);">Grand Total</span>
              <span class="score-mono" style="font-size:22px;color:var(--color-primary-focus);">${totals.grandTotal}</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  `;
}

function renderResultsView() {
  const standings = uiState.lastStandings;
  const winners = standings.filter((p) => p.isWinner);
  const isTie = winners.length > 1;
  const headline = isTie
    ? `It's a Tie! ${winners.map((w) => w.name).join(' & ')}`
    : `${winners[0]?.name || 'Winner'} Wins!`;
  const topScore = winners[0]?.grandTotal ?? 0;

  return `
    ${renderTopbar()}
    <main style="display:flex;flex-direction:column;gap:var(--space-xl);">
      <section class="results-hero">
        <span class="badge badge-amber" style="margin-bottom:8px;">${isTie ? 'Shared Victory' : 'Final Standings'}</span>
        <h1 class="display-title">${escapeHtml(headline)}</h1>
        <div class="results-winner-score">${topScore} pts</div>
        <p class="caption" style="font-size:14px;">All player scores have been recorded to the ${uiState.game?.gameKind === 'real' ? 'Real Dice' : 'Digital Dice'} Top 10 leaderboard.</p>
      </section>

      <section class="card standings-table-wrap">
        <h2 class="h2-title" style="margin-bottom:var(--space-md);">Score Breakdown</h2>
        <table class="standings-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Player</th>
              <th class="num">Upper</th>
              <th class="num">Bonus</th>
              <th class="num">Lower</th>
              <th class="num">Total</th>
            </tr>
          </thead>
          <tbody>
            ${standings
              .map(
                (p) => `
                  <tr class="${p.isWinner ? 'winner-row' : ''}">
                    <td>
                      <span class="badge ${p.isWinner ? 'badge-amber' : 'badge-slate'}">#${p.rank}${p.isTie ? 'T' : ''}</span>
                    </td>
                    <td style="font-weight:600;">${escapeHtml(p.name)}</td>
                    <td class="num">${p.upperSubtotal}</td>
                    <td class="num" style="color:${p.upperBonus + p.fiveDiceBonus > 0 ? 'var(--color-accent)' : 'var(--color-muted)'};">+${p.upperBonus + p.fiveDiceBonus}</td>
                    <td class="num">${p.lowerSubtotal}</td>
                    <td class="num" style="font-weight:600;color:${p.isWinner ? 'var(--color-accent)' : 'var(--color-ivory)'};">${p.grandTotal}</td>
                  </tr>
                `,
              )
              .join('')}
          </tbody>
        </table>
      </section>

      <div class="results-actions">
        <button type="button" class="btn btn-primary" data-action="restart-game">
          ${ICONS.refresh}<span>Play Again</span>
        </button>
        <button type="button" class="btn btn-secondary" data-action="go-home">
          ${ICONS.arrowLeft}<span>Back to Home</span>
        </button>
      </div>

      ${renderLeaderboardCard(uiState.game?.gameKind === 'real' ? 'real' : 'digital', uiState.newLeaderboardIds)}
    </main>
  `;
}

function renderRulesView() {
  return `
    ${renderTopbar()}
    <main style="display:flex;flex-direction:column;gap:var(--space-xl);">
      <section class="card">
        <h1 class="h1-title">How to Play Five Dice</h1>
        <p style="color:var(--color-muted);margin:var(--space-sm) 0 0;">
          Each player gets <strong>13 turns</strong> to fill every category on their scorecard. On a turn, roll five dice up to <strong>3 times</strong>. Hold dice between rolls, then select one open category to lock in your score. Play with digital dice, enter real dice in the Scorekeeper, or print paper score sheets.
        </p>
      </section>

      <div class="rules-grid">
        <section class="card">
          <h2 class="h2-title" style="margin-bottom:var(--space-md);">Upper Section</h2>
          <ul class="rules-list">
            ${UPPER_CATEGORIES.map((id) => {
              const meta = CATEGORY_META[id];
              return `<li class="rules-item"><strong>${meta.label}</strong><span>${meta.description}</span></li>`;
            }).join('')}
            <li class="rules-item">
              <strong style="color:var(--color-accent);">Upper Bonus</strong>
              <span>Score ${UPPER_BONUS_THRESHOLD}+ across Ones–Sixes for +${UPPER_BONUS_POINTS} bonus points.</span>
            </li>
          </ul>
        </section>

        <section class="card">
          <h2 class="h2-title" style="margin-bottom:var(--space-md);">Lower Section</h2>
          <ul class="rules-list">
            ${LOWER_CATEGORIES.map((id) => {
              const meta = CATEGORY_META[id];
              return `<li class="rules-item"><strong>${meta.label}</strong><span>${meta.description}</span></li>`;
            }).join('')}
          </ul>
        </section>
      </div>

      <section class="card">
        <h2 class="h2-title" style="margin-bottom:var(--space-sm);">Modes &amp; Leaderboard</h2>
        <p style="color:var(--color-muted);margin:0;">
          <strong>Digital Dice</strong> offers Solo Run and Local Pass &amp; Play. <strong>Real Dice Scorekeeper</strong> supports solo or 2–6 players with Final Roll entry or Guided Rolls tracking. Finished games save to separate <strong>Digital Dice</strong> and <strong>Real Dice</strong> Top 10 boards. Real games save on this device so you can resume after a reload, and the last scored turn can be undone.
        </p>
      </section>

      <section class="card">
        <h2 class="h2-title" style="margin-bottom:var(--space-sm);">Install on your phone</h2>
        <ul class="rules-list">
          <li><strong>Android:</strong> Tap <strong>Install app</strong> when it appears, or open the browser menu and choose <strong>Install app</strong>.</li>
          <li><strong>iPhone / iPad (Safari):</strong> Tap the <strong>Share</strong> button, then <strong>Add to Home Screen</strong>.</li>
          <li><strong>Desktop Chrome / Edge:</strong> Click the install icon in the address bar.</li>
        </ul>
        <p style="color:var(--color-muted);margin:var(--space-sm) 0 0;">Installed, the game opens full-screen and works offline. Your stats stay on this device.</p>
      </section>
    </main>
  `;
}


function renderPrintView() {
  const selected = getPrintVariant(uiState.printVariantId);
  const multiplayerCount = normalizeMultiplayerPlayerCount(uiState.printMultiplayerCount);
  const variants = [
    ...PRINT_VARIANTS,
    getMultiplayerPrintVariant(multiplayerCount, true),
    getMultiplayerPrintVariant(multiplayerCount, false),
  ];
  const selectedDescription = selected.layout === 'multiplayer'
    ? `One ${selected.playerCount}-player game per side, second game on the back.`
    : selected.layout === 'large'
      ? 'One card per side, six games per card.'
      : 'Two cards per side, twelve games per sheet.';
  return `
    ${renderTopbar()}
    <main class="print-view">
      <section class="card print-controls">
        <div class="print-heading">
          <div>
            <span class="badge badge-amber">Printable Score Sheets</span>
            <h1 class="h1-title">Print fresh Five Dice cards</h1>
            <p>US Letter landscape. ${escapeHtml(selectedDescription)} Print double-sided and flip on the long edge.</p>
          </div>
          <button type="button" class="btn btn-primary" data-action="print-selected-sheet">
            ${ICONS.printer}<span>Print ${escapeHtml(selected.shortTitle)}</span>
          </button>
        </div>

        <div class="print-variant-grid" role="radiogroup" aria-label="Score sheet variant">
          ${variants.map((variant) => `
            <article class="print-variant-card ${variant.id === selected.id ? 'active' : ''}">
              <button
                type="button"
                role="radio"
                aria-checked="${variant.id === selected.id}"
                class="print-variant-select"
                data-action="set-print-variant"
                data-variant="${variant.id}"
              >
                <span class="print-variant-preview ${variant.layout} ${variant.color ? 'color' : 'bw'}" aria-hidden="true">
                  ${variant.layout === 'standard' ? '<i></i><i></i>' : '<i></i>'}
                </span>
                <strong>${escapeHtml(variant.title)}</strong>
                <span>${escapeHtml(variant.description)}</span>
              </button>
              <a class="btn btn-secondary btn-sm" href="./public/print/${variant.filename}" download>
                ${ICONS.download}<span>Download PDF</span>
              </a>
            </article>
          `).join('')}
        </div>

        <div class="print-player-count ${selected.layout === 'multiplayer' ? 'active' : ''}">
          <div>
            <strong>Multiplayer players</strong>
            <span>Choose 2–6. Columns widen automatically for smaller groups.</span>
          </div>
          <div class="print-player-count-options" role="radiogroup" aria-label="Multiplayer player count">
            ${MULTIPLAYER_PLAYER_COUNTS.map((count) => `
              <button
                type="button"
                role="radio"
                aria-checked="${count === multiplayerCount}"
                class="print-player-count-btn ${count === multiplayerCount ? 'active' : ''}"
                data-action="set-print-player-count"
                data-count="${count}"
              >${count}</button>
            `).join('')}
          </div>
        </div>

        <div class="print-instructions">
          <strong>Printing tips</strong>
          <span>Choose US Letter, landscape, double-sided, flip on long edge, and 100% scale. Standard sheets cut into four cards; large-print and multiplayer sheets stay whole, with a second game on the back.</span>
        </div>
      </section>

      <section class="card print-preview-card" aria-label="Selected score sheet preview">
        <div class="print-preview-header">
          <div>
            <h2 class="h2-title">${escapeHtml(selected.title)} preview</h2>
            <p class="caption">Both sides are shown. The print button sends only these two pages to your printer.</p>
          </div>
          <a class="btn btn-secondary btn-sm" href="./public/print/${selected.filename}" download>
            ${ICONS.download}<span>PDF</span>
          </a>
        </div>
        <div class="print-preview-scroll">
          ${renderPrintSheetPages(selected.id)}
        </div>
      </section>
    </main>
  `;
}

function renderStyleGuideView() {
  const swatches = [
    { name: 'Deep Slate', hex: '#0F172A', role: 'Background' },
    { name: 'Elevated Slate', hex: '#1E293B', role: 'Surface' },
    { name: 'Border', hex: '#334155', role: 'Dividers' },
    { name: 'Felt Emerald', hex: '#10B981', role: 'Primary CTA' },
    { name: 'Emerald Hover', hex: '#059669', role: 'Hover state' },
    { name: 'Emerald Active', hex: '#047857', role: 'Pressed state' },
    { name: 'Emerald Focus', hex: '#34D399', role: '2px Focus ring' },
    { name: 'Warm Amber', hex: '#F59E0B', role: 'Accent / Bonus' },
    { name: 'Ivory', hex: '#F8FAFC', role: 'Dice & primary text' },
    { name: 'Muted Slate', hex: '#94A3B8', role: 'Secondary text' },
    { name: 'Crimson', hex: '#EF4444', role: 'Error / Bust' },
  ];

  return `
    ${renderTopbar()}
    <main style="display:flex;flex-direction:column;gap:var(--space-xl);">
      <section class="card">
        <div class="hero-brand" style="margin-bottom:0;">
          <img src="./public/logo.svg" alt="Five Dice Logo" class="brand-logo-lg" width="64" height="64" />
          <div>
            <h1 class="h1-title">Five Dice Design Tokens &amp; Style Guide</h1>
            <p class="hero-subtitle">Five rounded ivory dice with Emerald and Amber pips on Deep Slate — zero text inside the mark.</p>
          </div>
        </div>
      </section>

      <section class="card">
        <h2 class="h2-title" style="margin-bottom:var(--space-md);">Color Palette</h2>
        <div class="token-swatch-grid">
          ${swatches
            .map(
              (s) => `
                <div class="swatch-card">
                  <div class="swatch-chip" style="background:${s.hex};"></div>
                  <div class="swatch-info">
                    <div class="swatch-name">${s.name}</div>
                    <div class="swatch-hex">${s.hex}</div>
                    <div class="caption">${s.role}</div>
                  </div>
                </div>
              `,
            )
            .join('')}
        </div>
      </section>

      <div class="rules-grid">
        <section class="card">
          <h2 class="h2-title" style="margin-bottom:var(--space-md);">Typography</h2>
          <div style="display:flex;flex-direction:column;gap:var(--space-md);">
            <div><div class="caption">Display · Space Grotesk Bold 32px/1.15</div><div class="display-title">Five Dice</div></div>
            <div><div class="caption">H1 · Space Grotesk Bold 24px/1.25</div><div class="h1-title">Turn 7 of 13</div></div>
            <div><div class="caption">H2 · Space Grotesk Bold 20px/1.3</div><div class="h2-title">Upper Section</div></div>
            <div><div class="caption">Body · Inter Regular 16px/1.5</div><div>Select a category to lock in your score.</div></div>
            <div><div class="caption">Scores · JetBrains Mono Medium 18px/1.2 tabular-nums</div><div class="score-mono">284 · 063 · +35</div></div>
          </div>
        </section>

        <section class="card">
          <h2 class="h2-title" style="margin-bottom:var(--space-md);">Button States &amp; Controls</h2>
          <div style="display:flex;flex-wrap:wrap;gap:var(--space-md);margin-bottom:var(--space-lg);">
            <button type="button" class="btn btn-primary">Primary</button>
            <button type="button" class="btn btn-primary" disabled>Disabled</button>
            <button type="button" class="btn btn-secondary">Secondary</button>
            <button type="button" class="btn btn-ghost">Ghost</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:var(--space-sm);">
            <span class="badge badge-emerald">Active Player</span>
            <span class="badge badge-amber">NEW</span>
            <span class="badge badge-amber-soft">+35 Bonus</span>
            <span class="badge badge-crimson">0 Bust</span>
          </div>
        </section>
      </div>
    </main>
  `;
}

function render() {
  let html = '';
  switch (uiState.view) {
    case 'game':
      html = renderGameView();
      break;
    case 'results':
      html = renderResultsView();
      break;
    case 'rules':
      html = renderRulesView();
      break;
    case 'print':
      html = renderPrintView();
      break;
    case 'style':
      html = renderStyleGuideView();
      break;
    case 'home':
    default:
      html = renderHomeView();
      break;
  }
  appRoot.innerHTML = html;
  fitPrintPreview();
}

/**
 * Scales each exact Letter-size sheet page down to the preview container so
 * the whole side (both cards, totals, footer) is visible without horizontal
 * scrolling at desktop and phone widths. Print CSS removes the transform.
 */
function fitPrintPreview() {
  const frames = appRoot.querySelectorAll('.print-sheet-preview-frame');
  frames.forEach((frame) => {
    const page = frame.querySelector('.print-sheet-page');
    if (!page) return;
    const scale = getPrintPreviewScale(frame.clientWidth);
    page.style.transform = `scale(${scale})`;
    frame.style.height = `${getPrintPreviewFrameHeight(frame.clientWidth)}px`;
  });
}

window.addEventListener('resize', fitPrintPreview);

function beginGame(game) {
  uiState.game = game;
  uiState.playKind = game.gameKind;
  uiState.leaderboardBoard = game.gameKind;
  uiState.newLeaderboardIds = [];
  uiState.resultsSavedForCurrentGame = false;
  uiState.handoffMessage = null;
  uiState.view = 'game';
  if (game.gameKind === 'real') {
    saveRealGame(game);
    uiState.savedRealGame = loadRealGame();
  }
  render();
}

function startNewGame() {
  uiState.playKind = 'digital';
  if (uiState.mode === 'solo') {
    const saved = saveSoloName(uiState.soloName);
    uiState.soloName = saved;
    beginGame(createGameState({
      mode: 'solo',
      gameKind: 'digital',
      playerNames: [saved],
    }));
  } else {
    beginGame(createGameState({
      mode: 'pass-play',
      gameKind: 'digital',
      playerCount: uiState.passPlayCount,
      playerNames: uiState.passPlayNames.slice(0, uiState.passPlayCount),
    }));
  }
}

function startRealGame() {
  uiState.playKind = 'real';
  if (uiState.realMode === 'solo') {
    const saved = saveSoloName(uiState.soloName);
    uiState.soloName = saved;
    beginGame(createGameState({
      mode: 'solo',
      gameKind: 'real',
      entryStyle: uiState.realEntryStyle,
      playerNames: [saved],
    }));
  } else {
    beginGame(createGameState({
      mode: 'pass-play',
      gameKind: 'real',
      entryStyle: uiState.realEntryStyle,
      playerCount: uiState.realPlayerCount,
      playerNames: uiState.realNames.slice(0, uiState.realPlayerCount),
    }));
  }
}

function restartCurrentGame() {
  const game = uiState.game;
  if (!game) {
    if (uiState.playKind === 'real') startRealGame();
    else startNewGame();
    return;
  }
  beginGame(createGameState({
    mode: game.mode,
    gameKind: game.gameKind,
    entryStyle: game.entryStyle,
    playerCount: game.players.length,
    playerNames: game.players.map((player) => player.name),
  }));
}

function syncRealGameSave() {
  if (uiState.game?.gameKind !== 'real') return;
  if (uiState.game.isGameOver) {
    clearRealGame();
    uiState.savedRealGame = null;
  } else {
    saveRealGame(uiState.game);
    uiState.savedRealGame = loadRealGame();
  }
}

function updateRealGame(nextGame, handoffMessage = uiState.handoffMessage) {
  if (!nextGame || nextGame === uiState.game) return;
  uiState.game = nextGame;
  uiState.handoffMessage = handoffMessage;
  syncRealGameSave();
  render();
}

function handleRoll() {
  if (!uiState.game || uiState.game.gameKind === 'real' || uiState.game.rollsLeft <= 0) {
    return;
  }
  uiState.handoffMessage = null;
  uiState.game = rollDice(uiState.game);
  uiState.rollingAnimation = true;
  render();

  window.setTimeout(() => {
    uiState.rollingAnimation = false;
    const rollingEls = appRoot.querySelectorAll('.die-btn.rolling');
    rollingEls.forEach((el) => el.classList.remove('rolling'));
  }, 340);
}

function handleSelectCategory(categoryId) {
  if (!uiState.game || !canScoreCurrentTurn(uiState.game)) {
    return;
  }

  const nextGame = selectCategory(uiState.game, categoryId);
  if (nextGame === uiState.game) {
    return;
  }

  uiState.game = nextGame;
  const event = nextGame.lastEvent;

  if (nextGame.isGameOver) {
    const standings = getStandings(nextGame);
    const board = nextGame.gameKind === 'real' ? 'real' : 'digital';
    uiState.lastStandings = standings;
    uiState.leaderboardBoard = board;
    if (!uiState.resultsSavedForCurrentGame) {
      const { entries, newEntryIds } = addGameResultsToLeaderboard({
        standings,
        mode: nextGame.mode,
        board,
      });
      uiState.leaderboards[board] = entries;
      uiState.newLeaderboardIds = newEntryIds;
      uiState.newLeaderboardBoard = board;
      uiState.resultsSavedForCurrentGame = true;
    }
    syncRealGameSave();
    uiState.view = 'results';
    render();
    return;
  }

  syncRealGameSave();
  if (nextGame.players.length > 1 && event?.nextPlayerName) {
    const bonusNote = event.awardedFiveDiceBonus ? ` (+${FIVE_DICE_BONUS_POINTS} Five Dice bonus!)` : '';
    const passText = nextGame.gameKind === 'real' ? 'Next up' : 'Pass device to';
    uiState.handoffMessage = `${event.playerName} scored ${event.scoredPoints}${bonusNote}. ${passText}: ${event.nextPlayerName}.`;
  } else if (event?.awardedFiveDiceBonus) {
    uiState.handoffMessage = `Five Dice bonus! +${FIVE_DICE_BONUS_POINTS} added.`;
  } else if (nextGame.gameKind === 'real') {
    uiState.handoffMessage = `${event.playerName} scored ${event.scoredPoints}. Undo is available if that was a mistake.`;
  } else {
    uiState.handoffMessage = null;
  }

  render();
}

appRoot.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger || trigger.disabled) {
    return;
  }

  const { action } = trigger.dataset;

  switch (action) {
    case 'go-home':
      uiState.confirmClearBoard = null;
      uiState.savedRealGame = loadRealGame();
      uiState.leaderboards.digital = loadLeaderboard('digital');
      uiState.leaderboards.real = loadLeaderboard('real');
      if (uiState.game?.gameKind === 'real' && !uiState.game.isGameOver) {
        uiState.playKind = 'real';
      }
      uiState.view = 'home';
      render();
      break;
    case 'go-rules':
      uiState.view = 'rules';
      render();
      break;
    case 'go-style':
      uiState.view = 'style';
      render();
      break;
    case 'go-print':
      uiState.view = 'print';
      render();
      break;
    case 'choose-play-kind':
      uiState.playKind = trigger.dataset.kind === 'real' ? 'real' : 'digital';
      uiState.leaderboardBoard = uiState.playKind;
      render();
      break;
    case 'set-mode':
      uiState.mode = trigger.dataset.mode === 'pass-play' ? 'pass-play' : 'solo';
      render();
      break;
    case 'set-player-count':
      uiState.passPlayCount = Number.parseInt(trigger.dataset.count, 10);
      render();
      break;
    case 'set-real-mode':
      uiState.realMode = trigger.dataset.mode === 'pass-play' ? 'pass-play' : 'solo';
      render();
      break;
    case 'set-real-player-count':
      uiState.realPlayerCount = Number.parseInt(trigger.dataset.count, 10);
      render();
      break;
    case 'set-real-entry-style':
      uiState.realEntryStyle = trigger.dataset.style === 'guided' ? 'guided' : 'final';
      render();
      break;
    case 'start-game':
      startNewGame();
      break;
    case 'start-real-game':
      startRealGame();
      break;
    case 'restart-game':
      restartCurrentGame();
      break;
    case 'resume-real-game': {
      const saved = loadRealGame();
      if (saved) {
        uiState.realMode = saved.mode;
        uiState.realPlayerCount = Math.max(2, saved.players.length);
        uiState.realNames = saved.players.map((player) => player.name);
        while (uiState.realNames.length < 6) uiState.realNames.push(`Player ${uiState.realNames.length + 1}`);
        uiState.realEntryStyle = saved.entryStyle;
        beginGame(saved);
      }
      break;
    }
    case 'discard-real-game':
      clearRealGame();
      uiState.savedRealGame = null;
      render();
      break;
    case 'roll-dice':
      handleRoll();
      break;
    case 'toggle-hold': {
      const idx = Number.parseInt(trigger.dataset.index, 10);
      if (uiState.game?.gameKind === 'real') {
        updateRealGame(toggleHoldDie(uiState.game, idx));
      } else if (uiState.game) {
        uiState.game = toggleHoldDie(uiState.game, idx);
        render();
      }
      break;
    }
    case 'select-real-slot':
      updateRealGame(selectRealDieSlot(uiState.game, Number.parseInt(trigger.dataset.index, 10)));
      break;
    case 'enter-real-die':
      updateRealGame(enterRealDie(uiState.game, Number.parseInt(trigger.dataset.value, 10)));
      break;
    case 'backspace-real-die':
      updateRealGame(backspaceRealDie(uiState.game));
      break;
    case 'clear-real-entry':
      updateRealGame(clearRealEntry(uiState.game));
      break;
    case 'lock-guided-roll':
      updateRealGame(lockGuidedRoll(uiState.game), null);
      break;
    case 'begin-guided-reroll':
      updateRealGame(beginGuidedReroll(uiState.game), null);
      break;
    case 'set-current-entry-style': {
      const style = trigger.dataset.style === 'guided' ? 'guided' : 'final';
      uiState.realEntryStyle = style;
      updateRealGame(setRealEntryStyle(uiState.game, style), null);
      break;
    }
    case 'undo-last-score': {
      const nextGame = undoLastScore(uiState.game);
      if (nextGame !== uiState.game) {
        const player = nextGame.players[nextGame.activePlayerIndex];
        updateRealGame(nextGame, `Last score undone. ${player.name}, enter that turn again.`);
      }
      break;
    }
    case 'select-category':
      handleSelectCategory(trigger.dataset.category);
      break;
    case 'set-leaderboard-board':
      uiState.leaderboardBoard = normalizeLeaderboardBoard(trigger.dataset.board);
      uiState.confirmClearBoard = null;
      render();
      break;
    case 'request-clear-lb':
      uiState.confirmClearBoard = normalizeLeaderboardBoard(trigger.dataset.board);
      render();
      break;
    case 'cancel-clear-lb':
      uiState.confirmClearBoard = null;
      render();
      break;
    case 'confirm-clear-lb': {
      const board = normalizeLeaderboardBoard(trigger.dataset.board);
      uiState.leaderboards[board] = clearLeaderboard(board);
      if (uiState.newLeaderboardBoard === board) uiState.newLeaderboardIds = [];
      uiState.confirmClearBoard = null;
      render();
      break;
    }
    case 'set-print-variant': {
      const variant = getPrintVariant(trigger.dataset.variant);
      uiState.printVariantId = variant.id;
      if (variant.layout === 'multiplayer') {
        uiState.printMultiplayerCount = variant.playerCount;
      }
      render();
      break;
    }
    case 'set-print-player-count': {
      const count = normalizeMultiplayerPlayerCount(trigger.dataset.count);
      uiState.printMultiplayerCount = count;
      const selected = getPrintVariant(uiState.printVariantId);
      if (selected.layout === 'multiplayer') {
        uiState.printVariantId = getMultiplayerPrintVariant(count, selected.color).id;
      }
      render();
      break;
    }
    case 'print-selected-sheet':
      window.print();
      break;
    default:
      break;
  }
});

appRoot.addEventListener('input', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }

  if (target.dataset.input === 'solo-name' || target.dataset.input === 'real-solo-name') {
    uiState.soloName = target.value;
    saveSoloName(target.value);
  } else if (target.dataset.input === 'pass-play-name') {
    const idx = Number.parseInt(target.dataset.index, 10);
    if (Number.isInteger(idx) && idx >= 0 && idx < uiState.passPlayNames.length) {
      uiState.passPlayNames[idx] = target.value;
    }
  } else if (target.dataset.input === 'real-player-name') {
    const idx = Number.parseInt(target.dataset.index, 10);
    if (Number.isInteger(idx) && idx >= 0 && idx < uiState.realNames.length) {
      uiState.realNames[idx] = target.value;
    }
  }
});

document.addEventListener('keydown', (event) => {
  if (uiState.view !== 'game' || uiState.game?.gameKind !== 'real' || !uiState.game.awaitingEntry) {
    return;
  }
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
    return;
  }
  if (/^[1-6]$/.test(event.key)) {
    event.preventDefault();
    updateRealGame(enterRealDie(uiState.game, Number.parseInt(event.key, 10)));
  } else if (event.key === 'Backspace') {
    event.preventDefault();
    updateRealGame(backspaceRealDie(uiState.game));
  }
});

render();
