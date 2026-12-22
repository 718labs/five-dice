/**
 * Five Dice — Pure Game State & Turn Progression Engine
 * Supports Solo Run (1 player) and Local Pass & Play (2–6 players).
 */

import {
  ALL_CATEGORIES,
  FIVE_DICE_POINTS,
  calculateCategoryScore,
  computeScorecardTotals,
  isFiveOfAKind,
  rankPlayers,
} from './scoring.js';

export const MAX_ROLLS_PER_TURN = 3;
export const TOTAL_TURNS = 13;
export const MIN_PASS_PLAY_PLAYERS = 2;
export const MAX_PASS_PLAY_PLAYERS = 6;
export const REAL_GAME_STORAGE_KEY = 'five-dice-real-game-v1';
export const REAL_ENTRY_STYLES = Object.freeze(['final', 'guided']);

/**
 * Normalizes a player name, falling back to "Player N".
 * @param {string | undefined | null} name
 * @param {number} [index=0]
 * @returns {string}
 */
export function normalizePlayerName(name, index = 0) {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  return trimmed || `Player ${index + 1}`;
}

/**
 * Creates a fresh scorecard with all 13 categories set to null.
 * @returns {Record<string, number | null>}
 */
export function createEmptyScorecard() {
  const card = {};
  for (const cat of ALL_CATEGORIES) {
    card[cat] = null;
  }
  return card;
}

/**
 * Creates a player object.
 * @param {string} name
 * @param {number} index
 */
export function createPlayer(name, index) {
  return {
    id: `p-${index + 1}`,
    name: normalizePlayerName(name, index),
    scorecard: createEmptyScorecard(),
    fiveDiceBonusCount: 0,
  };
}

/**
 * Rolls a single die face (1..6) using the supplied RNG.
 * @param {() => number} [rng=Math.random]
 * @returns {number}
 */
export function rollSingleDie(rng = Math.random) {
  return Math.floor(rng() * 6) + 1;
}

/**
 * Clamps the Pass & Play player count to 2–6.
 * @param {number} count
 * @returns {number}
 */
export function clampPassPlayPlayerCount(count) {
  const parsed = Number.parseInt(count, 10);
  if (Number.isNaN(parsed)) {
    return MIN_PASS_PLAY_PLAYERS;
  }
  return Math.max(MIN_PASS_PLAY_PLAYERS, Math.min(MAX_PASS_PLAY_PLAYERS, parsed));
}

/**
 * Builds a clean initial game state for Digital Dice or Real Dice.
 * Digital and Real games share scorecards and turn order. Real games add
 * entered-dice state for Final Roll or Guided Rolls entry.
 * @param {object} options
 * @param {'solo' | 'pass-play'} [options.mode='solo']
 * @param {'digital' | 'real'} [options.gameKind='digital']
 * @param {'final' | 'guided'} [options.entryStyle='final']
 * @param {string[]} [options.playerNames=[]]
 * @param {number} [options.playerCount]
 */
export function createGameState({
  mode = 'solo',
  gameKind = 'digital',
  entryStyle = 'final',
  playerNames = [],
  playerCount,
} = {}) {
  const normalizedMode = mode === 'pass-play' ? 'pass-play' : 'solo';
  const normalizedGameKind = gameKind === 'real' ? 'real' : 'digital';
  const normalizedEntryStyle = entryStyle === 'guided' ? 'guided' : 'final';

  let count = 1;
  if (normalizedMode === 'pass-play') {
    const requested = playerCount ?? (playerNames.length || MIN_PASS_PLAY_PLAYERS);
    count = clampPassPlayPlayerCount(requested);
  }

  const players = [];
  for (let i = 0; i < count; i += 1) {
    players.push(createPlayer(playerNames[i], i));
  }

  return {
    mode: normalizedMode,
    gameKind: normalizedGameKind,
    entryStyle: normalizedEntryStyle,
    players,
    activePlayerIndex: 0,
    turnNumber: 1,
    dice: [1, 2, 3, 4, 5],
    enteredDice: [null, null, null, null, null],
    selectedEntryIndex: 0,
    awaitingEntry: normalizedGameKind === 'real',
    guidedRollLocked: false,
    held: [false, false, false, false, false],
    rollsLeft: MAX_ROLLS_PER_TURN,
    hasRolledThisTurn: false,
    isGameOver: false,
    lastEvent: null,
    scoreHistory: [],
  };
}

function clonePlayers(players) {
  return players.map((player) => ({
    ...player,
    scorecard: { ...player.scorecard },
  }));
}

function freshRealTurnFields(entryStyle) {
  return {
    enteredDice: [null, null, null, null, null],
    selectedEntryIndex: 0,
    awaitingEntry: true,
    guidedRollLocked: false,
    held: [false, false, false, false, false],
    rollsLeft: MAX_ROLLS_PER_TURN,
    hasRolledThisTurn: false,
    entryStyle,
  };
}

export function isRealGame(state) {
  return state?.gameKind === 'real';
}

export function enteredDiceComplete(state) {
  return Array.isArray(state?.enteredDice)
    && state.enteredDice.length === 5
    && state.enteredDice.every((value) => Number.isInteger(value) && value >= 1 && value <= 6);
}

export function canScoreCurrentTurn(state) {
  if (!state || state.isGameOver) return false;
  if (!isRealGame(state)) return state.hasRolledThisTurn;
  if (!enteredDiceComplete(state)) return false;
  return state.entryStyle === 'final' || state.guidedRollLocked;
}

function isFreshRealTurn(state) {
  return isRealGame(state)
    && !state.isGameOver
    && state.enteredDice.every((value) => value === null)
    && !state.guidedRollLocked
    && state.rollsLeft === MAX_ROLLS_PER_TURN
    && !state.hasRolledThisTurn;
}

/**
 * Changes Real Dice entry style between turns. Mid-turn changes are ignored
 * so a guided roll cannot be reinterpreted halfway through.
 */
export function setRealEntryStyle(state, entryStyle) {
  if (!isFreshRealTurn(state)) return state;
  const normalized = entryStyle === 'guided' ? 'guided' : 'final';
  if (normalized === state.entryStyle) return state;
  return { ...state, ...freshRealTurnFields(normalized), lastEvent: null };
}

export function selectRealDieSlot(state, dieIndex) {
  if (!isRealGame(state) || state.isGameOver || !state.awaitingEntry) return state;
  if (!Number.isInteger(dieIndex) || dieIndex < 0 || dieIndex >= 5) return state;
  if (state.entryStyle === 'guided' && state.held[dieIndex]) return state;
  return { ...state, selectedEntryIndex: dieIndex };
}

function nextEntryIndex(enteredDice, held, startIndex) {
  for (let offset = 1; offset <= 5; offset += 1) {
    const index = (startIndex + offset) % 5;
    if (!held[index] && enteredDice[index] === null) return index;
  }
  return startIndex;
}

/**
 * Enters one physical die face into the selected slot (or an explicit slot),
 * then advances to the next empty editable slot.
 */
export function enterRealDie(state, value, dieIndex = state?.selectedEntryIndex) {
  if (!isRealGame(state) || state.isGameOver || !state.awaitingEntry) return state;
  if (!Number.isInteger(value) || value < 1 || value > 6) return state;
  if (!Number.isInteger(dieIndex) || dieIndex < 0 || dieIndex >= 5) return state;
  if (state.entryStyle === 'guided' && state.held[dieIndex]) return state;

  const enteredDice = [...state.enteredDice];
  enteredDice[dieIndex] = value;
  const complete = enteredDice.every((die) => die !== null);
  return {
    ...state,
    enteredDice,
    dice: complete ? [...enteredDice] : state.dice,
    selectedEntryIndex: nextEntryIndex(enteredDice, state.held, dieIndex),
    hasRolledThisTurn: state.entryStyle === 'final' ? complete : state.hasRolledThisTurn,
    lastEvent: null,
  };
}

export function clearRealDie(state, dieIndex = state?.selectedEntryIndex) {
  if (!isRealGame(state) || state.isGameOver || !state.awaitingEntry) return state;
  if (!Number.isInteger(dieIndex) || dieIndex < 0 || dieIndex >= 5) return state;
  if (state.entryStyle === 'guided' && state.held[dieIndex]) return state;
  const enteredDice = [...state.enteredDice];
  enteredDice[dieIndex] = null;
  return {
    ...state,
    enteredDice,
    selectedEntryIndex: dieIndex,
    hasRolledThisTurn: state.entryStyle === 'final' ? false : state.hasRolledThisTurn,
    lastEvent: null,
  };
}

export function backspaceRealDie(state) {
  if (!isRealGame(state) || state.isGameOver || !state.awaitingEntry) return state;
  const selected = state.selectedEntryIndex;
  if (state.enteredDice[selected] !== null && !state.held[selected]) {
    return clearRealDie(state, selected);
  }
  for (let index = 4; index >= 0; index -= 1) {
    if (state.enteredDice[index] !== null && !state.held[index]) {
      return clearRealDie(state, index);
    }
  }
  return state;
}

export function clearRealEntry(state) {
  if (!isRealGame(state) || state.isGameOver || !state.awaitingEntry) return state;
  const enteredDice = state.enteredDice.map((value, index) => (
    state.entryStyle === 'guided' && state.held[index] ? value : null
  ));
  const firstEditable = enteredDice.findIndex((value, index) => value === null && !state.held[index]);
  return {
    ...state,
    enteredDice,
    selectedEntryIndex: firstEditable >= 0 ? firstEditable : 0,
    hasRolledThisTurn: state.entryStyle === 'final' ? false : state.hasRolledThisTurn,
    lastEvent: null,
  };
}

/**
 * Locks a complete Guided Rolls entry as the current physical roll.
 * The player may then hold dice and reroll, or score immediately.
 */
export function lockGuidedRoll(state) {
  if (!isRealGame(state) || state.entryStyle !== 'guided' || state.isGameOver) return state;
  if (!state.awaitingEntry || !enteredDiceComplete(state) || state.rollsLeft <= 0) return state;
  return {
    ...state,
    dice: [...state.enteredDice],
    awaitingEntry: false,
    guidedRollLocked: true,
    hasRolledThisTurn: true,
    rollsLeft: state.rollsLeft - 1,
    lastEvent: {
      type: 'guided-roll',
      playerIndex: state.activePlayerIndex,
      dice: [...state.enteredDice],
      rollsLeft: state.rollsLeft - 1,
    },
  };
}

/**
 * Starts entering a Guided Rolls reroll. Held dice stay fixed; unheld slots
 * clear for the new physical result.
 */
export function beginGuidedReroll(state) {
  if (!isRealGame(state) || state.entryStyle !== 'guided' || state.isGameOver) return state;
  if (!state.guidedRollLocked || state.awaitingEntry || state.rollsLeft <= 0) return state;
  if (state.held.every(Boolean)) return state;
  const enteredDice = state.enteredDice.map((value, index) => (state.held[index] ? value : null));
  return {
    ...state,
    enteredDice,
    selectedEntryIndex: enteredDice.findIndex((value) => value === null),
    awaitingEntry: true,
    guidedRollLocked: false,
    lastEvent: null,
  };
}

/**
 * Returns the currently active player.
 * @param {object} state
 */
export function getActivePlayer(state) {
  return state.players[state.activePlayerIndex];
}

/**
 * Returns the next player who will take a turn after the current player scores,
 * or null in Solo mode or if the game is ending.
 * @param {object} state
 */
export function getNextPlayerPreview(state) {
  if (state.isGameOver || state.players.length <= 1) {
    return null;
  }
  const nextIndex = (state.activePlayerIndex + 1) % state.players.length;
  const isFinalTurn =
    state.turnNumber === TOTAL_TURNS &&
    state.activePlayerIndex === state.players.length - 1;
  if (isFinalTurn) {
    return null;
  }
  return state.players[nextIndex];
}

/**
 * Checks whether every player has filled all 13 categories.
 * @param {object} state
 * @returns {boolean}
 */
export function isGameComplete(state) {
  return state.players.every((player) => computeScorecardTotals(player.scorecard, player.fiveDiceBonusCount).isComplete);
}

/**
 * Rolls all unheld dice if rolls remain and game is active.
 * @param {object} state
 * @param {() => number} [rng=Math.random]
 */
export function rollDice(state, rng = Math.random) {
  if (isRealGame(state) || state.isGameOver || state.rollsLeft <= 0) {
    return state;
  }

  const nextDice = state.dice.map((value, index) => {
    if (state.hasRolledThisTurn && state.held[index]) {
      return value;
    }
    return rollSingleDie(rng);
  });

  return {
    ...state,
    dice: nextDice,
    rollsLeft: state.rollsLeft - 1,
    hasRolledThisTurn: true,
    lastEvent: {
      type: 'roll',
      playerIndex: state.activePlayerIndex,
      dice: nextDice,
    },
  };
}

/**
 * Toggles the hold/lock state of a single die (0–4).
 * Only allowed after the player has rolled at least once this turn.
 * @param {object} state
 * @param {number} dieIndex
 */
export function toggleHoldDie(state, dieIndex) {
  if (state.isGameOver || !state.hasRolledThisTurn) {
    return state;
  }
  if (isRealGame(state) && (state.entryStyle !== 'guided' || !state.guidedRollLocked || state.awaitingEntry)) {
    return state;
  }
  if (!Number.isInteger(dieIndex) || dieIndex < 0 || dieIndex >= 5) {
    return state;
  }

  const nextHeld = [...state.held];
  nextHeld[dieIndex] = !nextHeld[dieIndex];

  return {
    ...state,
    held: nextHeld,
  };
}

/**
 * Returns live preview scores for all 13 categories.
 * Categories that are already filled or when the player hasn't rolled return null.
 * @param {object} state
 * @returns {Record<string, number | null>}
 */
export function getPreviewScores(state) {
  const player = getActivePlayer(state);
  const previews = {};

  for (const cat of ALL_CATEGORIES) {
    if (!canScoreCurrentTurn(state) || player.scorecard[cat] !== null) {
      previews[cat] = null;
    } else {
      previews[cat] = calculateCategoryScore(cat, isRealGame(state) ? state.enteredDice : state.dice);
    }
  }

  return previews;
}

/**
 * Scores the selected category for the active player, applies Five Dice +100 bonus
 * when applicable, advances the turn/player, and detects end-of-game.
 * @param {object} state
 * @param {string} categoryId
 */
export function selectCategory(state, categoryId) {
  if (!canScoreCurrentTurn(state)) {
    return state;
  }
  if (!ALL_CATEGORIES.includes(categoryId)) {
    throw new Error(`Unknown scoring category: ${categoryId}`);
  }

  const activePlayer = getActivePlayer(state);
  if (activePlayer.scorecard[categoryId] !== null) {
    return state;
  }

  const scoringDice = isRealGame(state) ? state.enteredDice : state.dice;
  const scoredPoints = calculateCategoryScore(categoryId, scoringDice);
  const rolledFiveKind = isFiveOfAKind(scoringDice);
  const alreadyScoredFiveDice = activePlayer.scorecard.fiveDice === FIVE_DICE_POINTS;
  const awardedFiveDiceBonus = rolledFiveKind && alreadyScoredFiveDice;

  const updatedPlayers = state.players.map((player, index) => {
    if (index !== state.activePlayerIndex) {
      return player;
    }
    return {
      ...player,
      scorecard: {
        ...player.scorecard,
        [categoryId]: scoredPoints,
      },
      fiveDiceBonusCount: player.fiveDiceBonusCount + (awardedFiveDiceBonus ? 1 : 0),
    };
  });

  const nextStateBase = {
    ...state,
    players: updatedPlayers,
  };

  const gameDone = isGameComplete(nextStateBase);

  let nextPlayerIndex = state.activePlayerIndex;
  let nextTurnNumber = state.turnNumber;

  if (!gameDone) {
    nextPlayerIndex = (state.activePlayerIndex + 1) % state.players.length;
    if (nextPlayerIndex === 0) {
      nextTurnNumber = state.turnNumber + 1;
    }
  }

  const scoreHistory = isRealGame(state)
    ? [...(state.scoreHistory || []), {
        players: clonePlayers(state.players),
        activePlayerIndex: state.activePlayerIndex,
        turnNumber: state.turnNumber,
        entryStyle: state.entryStyle,
      }]
    : state.scoreHistory || [];

  return {
    ...nextStateBase,
    activePlayerIndex: nextPlayerIndex,
    turnNumber: nextTurnNumber,
    ...(isRealGame(state)
      ? freshRealTurnFields(state.entryStyle)
      : {
          held: [false, false, false, false, false],
          rollsLeft: MAX_ROLLS_PER_TURN,
          hasRolledThisTurn: false,
        }),
    scoreHistory,
    isGameOver: gameDone,
    lastEvent: {
      type: 'score',
      playerId: activePlayer.id,
      playerName: activePlayer.name,
      categoryId,
      scoredPoints,
      awardedFiveDiceBonus,
      nextPlayerName: gameDone ? null : updatedPlayers[nextPlayerIndex].name,
      isGameOver: gameDone,
    },
  };
}


/**
 * Undoes the most recent Real Dice scored turn, restoring the scorecard,
 * Five Dice bonus count, active player, round, and entry style from before
 * that score. Entered dice start fresh so the turn can be replayed cleanly.
 */
export function undoLastScore(state) {
  if (!isRealGame(state) || state.isGameOver || !state.scoreHistory?.length) return state;
  const history = [...state.scoreHistory];
  const snapshot = history.pop();
  return {
    ...state,
    players: clonePlayers(snapshot.players),
    activePlayerIndex: snapshot.activePlayerIndex,
    turnNumber: snapshot.turnNumber,
    ...freshRealTurnFields(snapshot.entryStyle || state.entryStyle),
    isGameOver: false,
    scoreHistory: history,
    lastEvent: { type: 'undo', playerIndex: snapshot.activePlayerIndex },
  };
}

function sanitizeScorecard(scorecard) {
  const clean = createEmptyScorecard();
  if (!scorecard || typeof scorecard !== 'object') return clean;
  for (const category of ALL_CATEGORIES) {
    const value = scorecard[category];
    clean[category] = Number.isInteger(value) && value >= 0 && value <= 50 ? value : null;
  }
  return clean;
}

function sanitizePlayers(players, mode) {
  if (!Array.isArray(players)) return null;
  const expected = mode === 'solo' ? 1 : players.length;
  if (expected < 1 || expected > MAX_PASS_PLAY_PLAYERS) return null;
  if (mode === 'pass-play' && expected < MIN_PASS_PLAY_PLAYERS) return null;
  return players.slice(0, expected).map((player, index) => ({
    id: `p-${index + 1}`,
    name: normalizePlayerName(player?.name, index),
    scorecard: sanitizeScorecard(player?.scorecard),
    fiveDiceBonusCount: Math.max(0, Math.min(12, Math.floor(Number(player?.fiveDiceBonusCount) || 0))),
  }));
}

function sanitizeEnteredDice(values) {
  if (!Array.isArray(values) || values.length !== 5) return [null, null, null, null, null];
  return values.map((value) => (Number.isInteger(value) && value >= 1 && value <= 6 ? value : null));
}

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history.slice(-78).flatMap((snapshot) => {
    const players = sanitizePlayers(snapshot?.players, snapshot?.players?.length === 1 ? 'solo' : 'pass-play');
    if (!players) return [];
    return [{
      players,
      activePlayerIndex: Math.max(0, Math.min(players.length - 1, Math.floor(Number(snapshot.activePlayerIndex) || 0))),
      turnNumber: Math.max(1, Math.min(TOTAL_TURNS, Math.floor(Number(snapshot.turnNumber) || 1))),
      entryStyle: snapshot.entryStyle === 'guided' ? 'guided' : 'final',
    }];
  });
}

/**
 * Serializes an in-progress Real Dice game for localStorage.
 */
export function serializeRealGame(state) {
  if (!isRealGame(state) || state.isGameOver) return null;
  return JSON.stringify({
    version: 1,
    savedAt: Date.now(),
    state: {
      mode: state.mode,
      gameKind: 'real',
      entryStyle: state.entryStyle,
      players: clonePlayers(state.players),
      activePlayerIndex: state.activePlayerIndex,
      turnNumber: state.turnNumber,
      dice: state.dice,
      enteredDice: state.enteredDice,
      selectedEntryIndex: state.selectedEntryIndex,
      awaitingEntry: state.awaitingEntry,
      guidedRollLocked: state.guidedRollLocked,
      held: state.held,
      rollsLeft: state.rollsLeft,
      hasRolledThisTurn: state.hasRolledThisTurn,
      scoreHistory: state.scoreHistory || [],
    },
  });
}

/**
 * Restores and validates a serialized Real Dice game. Invalid or finished
 * saves return null instead of breaking the home screen.
 */
export function deserializeRealGame(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw);
    const saved = parsed?.state;
    if (!saved || saved.gameKind !== 'real') return null;
    const mode = saved.mode === 'pass-play' ? 'pass-play' : 'solo';
    const players = sanitizePlayers(saved.players, mode);
    if (!players) return null;
    const entryStyle = saved.entryStyle === 'guided' ? 'guided' : 'final';
    const enteredDice = sanitizeEnteredDice(saved.enteredDice);
    const held = Array.isArray(saved.held) && saved.held.length === 5
      ? saved.held.map(Boolean)
      : [false, false, false, false, false];
    const state = {
      mode,
      gameKind: 'real',
      entryStyle,
      players,
      activePlayerIndex: Math.max(0, Math.min(players.length - 1, Math.floor(Number(saved.activePlayerIndex) || 0))),
      turnNumber: Math.max(1, Math.min(TOTAL_TURNS, Math.floor(Number(saved.turnNumber) || 1))),
      dice: enteredDiceComplete({ enteredDice }) ? [...enteredDice] : [1, 2, 3, 4, 5],
      enteredDice,
      selectedEntryIndex: Math.max(0, Math.min(4, Math.floor(Number(saved.selectedEntryIndex) || 0))),
      awaitingEntry: saved.awaitingEntry !== false,
      guidedRollLocked: entryStyle === 'guided' && saved.guidedRollLocked === true,
      held: entryStyle === 'guided' ? held : [false, false, false, false, false],
      rollsLeft: Math.max(0, Math.min(MAX_ROLLS_PER_TURN, Math.floor(Number(saved.rollsLeft) || 0))),
      hasRolledThisTurn: saved.hasRolledThisTurn === true,
      isGameOver: false,
      lastEvent: null,
      scoreHistory: sanitizeHistory(saved.scoreHistory),
    };
    if (isGameComplete(state)) return null;
    if (entryStyle === 'final') {
      state.awaitingEntry = true;
      state.guidedRollLocked = false;
      state.hasRolledThisTurn = enteredDiceComplete(state);
      state.rollsLeft = MAX_ROLLS_PER_TURN;
    } else if (state.guidedRollLocked) {
      state.awaitingEntry = false;
      state.hasRolledThisTurn = enteredDiceComplete(state);
      if (!state.hasRolledThisTurn) {
        state.guidedRollLocked = false;
        state.awaitingEntry = true;
      }
    }
    return state;
  } catch {
    return null;
  }
}

function getDefaultStorage() {
  return typeof globalThis !== 'undefined' && globalThis.localStorage
    ? globalThis.localStorage
    : null;
}

export function saveRealGame(state, storage = getDefaultStorage()) {
  if (!storage) return false;
  try {
    const serialized = serializeRealGame(state);
    if (!serialized) {
      storage.removeItem(REAL_GAME_STORAGE_KEY);
      return false;
    }
    storage.setItem(REAL_GAME_STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function loadRealGame(storage = getDefaultStorage()) {
  if (!storage) return null;
  try {
    return deserializeRealGame(storage.getItem(REAL_GAME_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function clearRealGame(storage = getDefaultStorage()) {
  if (!storage) return;
  try {
    storage.removeItem(REAL_GAME_STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully.
  }
}

/**
 * Returns ranked final standings for all players.
 * @param {object} state
 */
export function getStandings(state) {
  return rankPlayers(state.players);
}
