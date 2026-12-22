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
  saveSoloName,
} from './game/scoring.js';

import {
  MAX_PASS_PLAY_PLAYERS,
  MAX_ROLLS_PER_TURN,
  MIN_PASS_PLAY_PLAYERS,
  TOTAL_TURNS,
  createGameState,
  getActivePlayer,
  getNextPlayerPreview,
  getPreviewScores,
  getStandings,
  rollDice,
  selectCategory,
  toggleHoldDie,
} from './game/state.js';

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
  view: 'home', // 'home' | 'game' | 'results' | 'rules' | 'style'
  mode: 'solo', // 'solo' | 'pass-play'
  soloName: loadSoloName(),
  passPlayCount: 2,
  // Persisted buffer of 6 name slots so changing player count preserves edits.
  passPlayNames: ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5', 'Player 6'],
  leaderboard: loadLeaderboard(),
  newLeaderboardIds: [],
  confirmClearLeaderboard: false,
  game: null,
  lastStandings: [],
  rollingAnimation: false,
  handoffMessage: null,
  resultsSavedForCurrentGame: false,
};

const appRoot = document.getElementById('app');

function renderDieFace(value, held, index, rolling, disabled) {
  const pips = PIP_LAYOUTS[value] || PIP_LAYOUTS[1];
  const isAmberFace = value === 1 || value === 3;
  const pipHtml = pips
    .map(([row, col], pipIdx) => {
      const amberCenter = value === 5 && pipIdx === 2;
      const colorClass = amberCenter || isAmberFace ? 'amber' : 'emerald';
      return `<span class="pip ${colorClass}" style="grid-row:${row};grid-column:${col};"></span>`;
    })
    .join('');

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
        ${pipHtml}
      </button>
      <span class="die-hold-label ${held ? 'held' : ''}">${held ? 'Held' : disabled ? '' : 'Tap'}</span>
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

function renderLeaderboardCard(highlightIds = []) {
  const highlightSet = new Set(highlightIds);
  const entries = uiState.leaderboard;

  const clearControl = entries.length
    ? uiState.confirmClearLeaderboard
      ? `
        <div style="display:flex;gap:8px;align-items:center;">
          <button type="button" class="btn btn-ghost btn-sm" data-action="cancel-clear-lb">Cancel</button>
          <button type="button" class="btn btn-danger-outline btn-sm" data-action="confirm-clear-lb">Confirm Clear</button>
        </div>
      `
      : `<button type="button" class="btn btn-ghost btn-sm" data-action="request-clear-lb">${ICONS.trash}<span>Clear</span></button>`
    : '';

  const listHtml = entries.length
    ? `<div class="leaderboard-list">
        ${entries
          .map((entry, idx) => {
            const rank = idx + 1;
            const isTop = rank === 1;
            const isNew = highlightSet.has(entry.id);
            const modeLabel = entry.mode === 'pass-play' ? 'Pass & Play' : 'Solo Run';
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
        <p>No high scores yet. Finish a Solo Run or Pass &amp; Play match to claim #1.</p>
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
      ${listHtml}
    </section>
  `;
}

function renderHomeView() {
  const isSolo = uiState.mode === 'solo';
  const countPills = [];
  for (let c = MIN_PASS_PLAY_PLAYERS; c <= MAX_PASS_PLAY_PLAYERS; c += 1) {
    countPills.push(`
      <button
        type="button"
        class="count-pill ${uiState.passPlayCount === c ? 'active' : ''}"
        data-action="set-player-count"
        data-count="${c}"
        aria-pressed="${uiState.passPlayCount === c ? 'true' : 'false'}"
      >${c}</button>
    `);
  }

  const nameInputsHtml = isSolo
    ? `
      <div class="field-group">
        <label class="field-label" for="solo-name-input">
          <span>Your Name</span>
          <span class="caption">Saved automatically</span>
        </label>
        <input
          id="solo-name-input"
          class="text-input"
          type="text"
          maxlength="24"
          placeholder="Player 1"
          value="${escapeHtml(uiState.soloName)}"
          data-input="solo-name"
        />
      </div>
    `
    : `
      <div class="field-group">
        <span class="field-label">
          <span>Number of Players</span>
          <span class="caption">2 to 6 players</span>
        </span>
        <div class="player-count-pills" role="group" aria-label="Select number of players">
          ${countPills.join('')}
        </div>
      </div>
      <div class="field-group">
        <span class="field-label">Player Names</span>
        <div class="player-names-grid">
          ${Array.from({ length: uiState.passPlayCount }, (_, idx) => `
            <div class="player-name-row">
              <span class="player-index-dot">${idx + 1}</span>
              <input
                class="text-input"
                type="text"
                maxlength="24"
                placeholder="Player ${idx + 1}"
                value="${escapeHtml(uiState.passPlayNames[idx] ?? `Player ${idx + 1}`)}"
                data-input="pass-play-name"
                data-index="${idx}"
                aria-label="Player ${idx + 1} name"
              />
            </div>
          `).join('')}
        </div>
      </div>
    `;

  return `
    ${renderTopbar()}
    <main class="home-grid">
      <section class="card">
        <div class="hero-brand">
          <img src="./public/logo.svg" alt="Five Dice Logo" class="brand-logo-lg" width="64" height="64" />
          <div>
            <h1 class="display-title">Five Dice</h1>
            <p class="hero-subtitle">Roll, hold, and chase the Upper bonus across 13 sharp turns.</p>
          </div>
        </div>

        <div class="mode-tabs" role="tablist" aria-label="Game mode">
          <button
            type="button"
            role="tab"
            class="mode-tab ${isSolo ? 'active' : ''}"
            aria-selected="${isSolo ? 'true' : 'false'}"
            data-action="set-mode"
            data-mode="solo"
          >
            ${ICONS.user}<span>Solo Run</span>
          </button>
          <button
            type="button"
            role="tab"
            class="mode-tab ${!isSolo ? 'active' : ''}"
            aria-selected="${!isSolo ? 'true' : 'false'}"
            data-action="set-mode"
            data-mode="pass-play"
          >
            ${ICONS.users}<span>Local Pass &amp; Play</span>
          </button>
        </div>

        ${nameInputsHtml}

        <button type="button" class="btn btn-primary btn-full" data-action="start-game">
          ${ICONS.dice}<span>Start ${isSolo ? 'Solo Run' : `${uiState.passPlayCount}-Player Game`}</span>
        </button>

        <div class="quick-links-row">
          <button type="button" class="btn btn-secondary btn-sm" data-action="go-rules">
            ${ICONS.book}<span>How to Play</span>
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="go-style">
            ${ICONS.palette}<span>Design Tokens &amp; Style Guide</span>
          </button>
        </div>
      </section>

      ${renderLeaderboardCard(uiState.newLeaderboardIds)}
    </main>
    <footer class="footer-note">Five Dice · Pure ES Modules · Local High Scores persisted on this device</footer>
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
          <span class="badge badge-slate">${game.mode === 'pass-play' ? 'Pass & Play' : 'Solo Run'}</span>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-action="restart-game">
          ${ICONS.refresh}<span>New Game</span>
        </button>
      </div>

      ${game.players.length > 1 ? `<div class="roster-strip" aria-label="Players roster">${rosterHtml}</div>` : ''}

      ${handoffHtml}

      <div class="game-layout">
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
        <p class="caption" style="font-size:14px;">All player scores have been recorded to the unified Top 10 leaderboard.</p>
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

      ${renderLeaderboardCard(uiState.newLeaderboardIds)}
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
          Each player gets <strong>13 turns</strong> to fill every category on their scorecard. On a turn, roll five dice up to <strong>3 times</strong>. Tap dice to hold them between rolls, then select one open category to lock in your score.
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
          Play a <strong>Solo Run</strong> to beat your personal best, or <strong>Local Pass &amp; Play</strong> with 2–6 players taking turns on one device. Every finished game saves all players' scores to the unified <strong>Top 10 High Scores</strong> board with mode badges and dates.
        </p>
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
    case 'style':
      html = renderStyleGuideView();
      break;
    case 'home':
    default:
      html = renderHomeView();
      break;
  }
  appRoot.innerHTML = html;
}

function startNewGame() {
  if (uiState.mode === 'solo') {
    const saved = saveSoloName(uiState.soloName);
    uiState.soloName = saved;
    uiState.game = createGameState({
      mode: 'solo',
      playerNames: [saved],
    });
  } else {
    uiState.game = createGameState({
      mode: 'pass-play',
      playerCount: uiState.passPlayCount,
      playerNames: uiState.passPlayNames.slice(0, uiState.passPlayCount),
    });
  }
  uiState.newLeaderboardIds = [];
  uiState.resultsSavedForCurrentGame = false;
  uiState.handoffMessage = null;
  uiState.view = 'game';
  render();
}

function handleRoll() {
  if (!uiState.game || uiState.game.rollsLeft <= 0) {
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
  if (!uiState.game || !uiState.game.hasRolledThisTurn) {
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
    uiState.lastStandings = standings;
    if (!uiState.resultsSavedForCurrentGame) {
      const { entries, newEntryIds } = addGameResultsToLeaderboard({
        standings,
        mode: nextGame.mode,
      });
      uiState.leaderboard = entries;
      uiState.newLeaderboardIds = newEntryIds;
      uiState.resultsSavedForCurrentGame = true;
    }
    uiState.view = 'results';
    render();
    return;
  }

  if (nextGame.players.length > 1 && event?.nextPlayerName) {
    const bonusNote = event.awardedFiveDiceBonus ? ` (+${FIVE_DICE_BONUS_POINTS} Five Dice bonus!)` : '';
    uiState.handoffMessage = `${event.playerName} scored ${event.scoredPoints}${bonusNote}. Pass device to ${event.nextPlayerName}.`;
  } else if (event?.awardedFiveDiceBonus) {
    uiState.handoffMessage = `Five Dice bonus! +${FIVE_DICE_BONUS_POINTS} added.`;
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
      uiState.confirmClearLeaderboard = false;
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
    case 'set-mode':
      uiState.mode = trigger.dataset.mode === 'pass-play' ? 'pass-play' : 'solo';
      render();
      break;
    case 'set-player-count':
      uiState.passPlayCount = Number.parseInt(trigger.dataset.count, 10);
      render();
      break;
    case 'start-game':
    case 'restart-game':
      startNewGame();
      break;
    case 'roll-dice':
      handleRoll();
      break;
    case 'toggle-hold': {
      const idx = Number.parseInt(trigger.dataset.index, 10);
      if (uiState.game) {
        uiState.game = toggleHoldDie(uiState.game, idx);
        render();
      }
      break;
    }
    case 'select-category':
      handleSelectCategory(trigger.dataset.category);
      break;
    case 'request-clear-lb':
      uiState.confirmClearLeaderboard = true;
      render();
      break;
    case 'cancel-clear-lb':
      uiState.confirmClearLeaderboard = false;
      render();
      break;
    case 'confirm-clear-lb':
      uiState.leaderboard = clearLeaderboard();
      uiState.newLeaderboardIds = [];
      uiState.confirmClearLeaderboard = false;
      render();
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

  if (target.dataset.input === 'solo-name') {
    uiState.soloName = target.value;
    saveSoloName(target.value);
  } else if (target.dataset.input === 'pass-play-name') {
    const idx = Number.parseInt(target.dataset.index, 10);
    if (Number.isInteger(idx) && idx >= 0 && idx < uiState.passPlayNames.length) {
      uiState.passPlayNames[idx] = target.value;
    }
  }
});

render();
