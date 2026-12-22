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
 * Builds a clean initial game state for Solo Run or Local Pass & Play.
 * @param {object} options
 * @param {'solo' | 'pass-play'} [options.mode='solo']
 * @param {string[]} [options.playerNames=[]]
 * @param {number} [options.playerCount]
 */
export function createGameState({
  mode = 'solo',
  playerNames = [],
  playerCount,
} = {}) {
  const normalizedMode = mode === 'pass-play' ? 'pass-play' : 'solo';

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
    players,
    activePlayerIndex: 0,
    turnNumber: 1,
    dice: [1, 2, 3, 4, 5],
    held: [false, false, false, false, false],
    rollsLeft: MAX_ROLLS_PER_TURN,
    hasRolledThisTurn: false,
    isGameOver: false,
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
  if (state.isGameOver || state.rollsLeft <= 0) {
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
    if (!state.hasRolledThisTurn || state.isGameOver || player.scorecard[cat] !== null) {
      previews[cat] = null;
    } else {
      previews[cat] = calculateCategoryScore(cat, state.dice);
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
  if (state.isGameOver || !state.hasRolledThisTurn) {
    return state;
  }
  if (!ALL_CATEGORIES.includes(categoryId)) {
    throw new Error(`Unknown scoring category: ${categoryId}`);
  }

  const activePlayer = getActivePlayer(state);
  if (activePlayer.scorecard[categoryId] !== null) {
    return state;
  }

  const scoredPoints = calculateCategoryScore(categoryId, state.dice);
  const rolledFiveKind = isFiveOfAKind(state.dice);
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

  return {
    ...nextStateBase,
    activePlayerIndex: nextPlayerIndex,
    turnNumber: nextTurnNumber,
    held: [false, false, false, false, false],
    rollsLeft: MAX_ROLLS_PER_TURN,
    hasRolledThisTurn: false,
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
 * Returns ranked final standings for all players.
 * @param {object} state
 */
export function getStandings(state) {
  return rankPlayers(state.players);
}
