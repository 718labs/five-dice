/**
 * Five Dice — Pure Scoring Engine & Leaderboard Helpers
 * Zero DOM dependencies so it runs identically in browsers and Node.js tests.
 */

export const UPPER_CATEGORIES = [
  'ones',
  'twos',
  'threes',
  'fours',
  'fives',
  'sixes',
];

export const LOWER_CATEGORIES = [
  'threeOfAKind',
  'fourOfAKind',
  'fullHouse',
  'smallStraight',
  'largeStraight',
  'fiveDice',
  'chance',
];

export const ALL_CATEGORIES = [...UPPER_CATEGORIES, ...LOWER_CATEGORIES];

export const UPPER_BONUS_THRESHOLD = 63;
export const UPPER_BONUS_POINTS = 35;
export const FIVE_DICE_POINTS = 50;
export const FIVE_DICE_BONUS_POINTS = 100;
export const LEADERBOARD_LIMIT = 10;

export const LEADERBOARD_STORAGE_KEY = 'five-dice-leaderboard-v1';
export const DIGITAL_LEADERBOARD_STORAGE_KEY = 'five-dice-leaderboard-digital-v2';
export const REAL_LEADERBOARD_STORAGE_KEY = 'five-dice-leaderboard-real-v2';
export const LEADERBOARD_BOARDS = Object.freeze(['digital', 'real']);
export const SOLO_NAME_STORAGE_KEY = 'five-dice-solo-name-v1';

export const CATEGORY_META = Object.freeze({
  ones: {
    id: 'ones',
    label: 'Ones',
    shortLabel: '1s',
    section: 'upper',
    faceValue: 1,
    description: 'Sum of all dice showing 1.',
  },
  twos: {
    id: 'twos',
    label: 'Twos',
    shortLabel: '2s',
    section: 'upper',
    faceValue: 2,
    description: 'Sum of all dice showing 2.',
  },
  threes: {
    id: 'threes',
    label: 'Threes',
    shortLabel: '3s',
    section: 'upper',
    faceValue: 3,
    description: 'Sum of all dice showing 3.',
  },
  fours: {
    id: 'fours',
    label: 'Fours',
    shortLabel: '4s',
    section: 'upper',
    faceValue: 4,
    description: 'Sum of all dice showing 4.',
  },
  fives: {
    id: 'fives',
    label: 'Fives',
    shortLabel: '5s',
    section: 'upper',
    faceValue: 5,
    description: 'Sum of all dice showing 5.',
  },
  sixes: {
    id: 'sixes',
    label: 'Sixes',
    shortLabel: '6s',
    section: 'upper',
    faceValue: 6,
    description: 'Sum of all dice showing 6.',
  },
  threeOfAKind: {
    id: 'threeOfAKind',
    label: 'Three of a Kind',
    shortLabel: '3 Kind',
    section: 'lower',
    description: 'At least 3 matching dice. Scores sum of all 5 dice.',
  },
  fourOfAKind: {
    id: 'fourOfAKind',
    label: 'Four of a Kind',
    shortLabel: '4 Kind',
    section: 'lower',
    description: 'At least 4 matching dice. Scores sum of all 5 dice.',
  },
  fullHouse: {
    id: 'fullHouse',
    label: 'Full House',
    shortLabel: 'Full H.',
    section: 'lower',
    description: 'Three of one value and two of another. Scores 25 points.',
  },
  smallStraight: {
    id: 'smallStraight',
    label: 'Small Straight',
    shortLabel: 'Sm Str.',
    section: 'lower',
    description: 'Four sequential dice (e.g. 1-2-3-4). Scores 30 points.',
  },
  largeStraight: {
    id: 'largeStraight',
    label: 'Large Straight',
    shortLabel: 'Lg Str.',
    section: 'lower',
    description: 'Five sequential dice (1-2-3-4-5 or 2-3-4-5-6). Scores 40 points.',
  },
  fiveDice: {
    id: 'fiveDice',
    label: 'Five Dice',
    shortLabel: '5 Dice',
    section: 'lower',
    description: 'All 5 dice match. Scores 50 points (+100 for each additional roll).',
  },
  chance: {
    id: 'chance',
    label: 'Chance',
    shortLabel: 'Chance',
    section: 'lower',
    description: 'Any combination. Scores sum of all 5 dice.',
  },
});

/**
 * Validates that dice is an array of 5 integers between 1 and 6.
 * @param {number[]} dice
 */
export function validateDice(dice) {
  if (!Array.isArray(dice) || dice.length !== 5) {
    throw new Error('Dice must be an array of exactly 5 values.');
  }
  for (const die of dice) {
    if (!Number.isInteger(die) || die < 1 || die > 6) {
      throw new Error(`Invalid die value: ${die}. Expected integer 1–6.`);
    }
  }
}

/**
 * Returns face counts array indexed 1..6 (index 0 unused).
 * @param {number[]} dice
 * @returns {number[]}
 */
export function countDice(dice) {
  validateDice(dice);
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const die of dice) {
    counts[die] += 1;
  }
  return counts;
}

/**
 * Returns total pip sum of 5 dice.
 * @param {number[]} dice
 * @returns {number}
 */
export function sumDice(dice) {
  validateDice(dice);
  return dice.reduce((acc, value) => acc + value, 0);
}

/**
 * Returns true if all five dice show the same face value.
 * @param {number[]} dice
 * @returns {boolean}
 */
export function isFiveOfAKind(dice) {
  const counts = countDice(dice);
  return counts.some((c) => c === 5);
}

/**
 * Checks whether a sorted unique face list contains a run of at least `runLength`.
 * @param {number[]} counts
 * @param {number} runLength
 * @returns {boolean}
 */
function hasStraightRun(counts, runLength) {
  let streak = 0;
  for (let face = 1; face <= 6; face += 1) {
    if (counts[face] > 0) {
      streak += 1;
      if (streak >= runLength) {
        return true;
      }
    } else {
      streak = 0;
    }
  }
  return false;
}

/**
 * Calculates the score for a given category and 5 dice.
 * @param {string} categoryId
 * @param {number[]} dice
 * @returns {number}
 */
export function calculateCategoryScore(categoryId, dice) {
  if (!ALL_CATEGORIES.includes(categoryId)) {
    throw new Error(`Unknown scoring category: ${categoryId}`);
  }

  const counts = countDice(dice);
  const total = sumDice(dice);
  const faceCounts = counts.slice(1);
  const maxCount = Math.max(...faceCounts);

  switch (categoryId) {
    case 'ones':
      return counts[1] * 1;
    case 'twos':
      return counts[2] * 2;
    case 'threes':
      return counts[3] * 3;
    case 'fours':
      return counts[4] * 4;
    case 'fives':
      return counts[5] * 5;
    case 'sixes':
      return counts[6] * 6;
    case 'threeOfAKind':
      return maxCount >= 3 ? total : 0;
    case 'fourOfAKind':
      return maxCount >= 4 ? total : 0;
    case 'fullHouse': {
      const hasThree = faceCounts.includes(3);
      const hasTwo = faceCounts.includes(2);
      return hasThree && hasTwo ? 25 : 0;
    }
    case 'smallStraight':
      return hasStraightRun(counts, 4) ? 30 : 0;
    case 'largeStraight':
      return hasStraightRun(counts, 5) ? 40 : 0;
    case 'fiveDice':
      return maxCount === 5 ? FIVE_DICE_POINTS : 0;
    case 'chance':
      return total;
    default:
      return 0;
  }
}

/**
 * Computes Upper, Bonus, Lower, and Grand Total breakdowns for a scorecard.
 * @param {Record<string, number | null>} scorecard
 * @param {number} [fiveDiceBonusCount=0]
 */
export function computeScorecardTotals(scorecard, fiveDiceBonusCount = 0) {
  const safeBonusCount = Math.max(0, Math.floor(Number(fiveDiceBonusCount) || 0));

  let upperSubtotal = 0;
  let filledCount = 0;

  for (const cat of UPPER_CATEGORIES) {
    const val = scorecard?.[cat];
    if (typeof val === 'number') {
      upperSubtotal += val;
      filledCount += 1;
    }
  }

  let lowerSubtotal = 0;
  for (const cat of LOWER_CATEGORIES) {
    const val = scorecard?.[cat];
    if (typeof val === 'number') {
      lowerSubtotal += val;
      filledCount += 1;
    }
  }

  const upperBonus = upperSubtotal >= UPPER_BONUS_THRESHOLD ? UPPER_BONUS_POINTS : 0;
  const upperTotal = upperSubtotal + upperBonus;
  const fiveDiceBonus = safeBonusCount * FIVE_DICE_BONUS_POINTS;
  const lowerTotal = lowerSubtotal + fiveDiceBonus;
  const grandTotal = upperTotal + lowerTotal;

  const upperRemaining = Math.max(0, UPPER_BONUS_THRESHOLD - upperSubtotal);
  const upperProgress = Math.min(100, Math.round((upperSubtotal / UPPER_BONUS_THRESHOLD) * 100));

  return {
    upperSubtotal,
    upperBonus,
    upperTotal,
    lowerSubtotal,
    fiveDiceBonusCount: safeBonusCount,
    fiveDiceBonus,
    lowerTotal,
    grandTotal,
    upperRemaining,
    upperProgress,
    filledCount,
    isComplete: filledCount === ALL_CATEGORIES.length,
  };
}

/**
 * Ranks players descending by grand total using standard competition ranking (1, 1, 3) for ties.
 * @param {Array<{ id: string, name: string, scorecard: Record<string, number | null>, fiveDiceBonusCount?: number }>} players
 */
export function rankPlayers(players) {
  const enriched = players.map((player, originalIndex) => {
    const totals = computeScorecardTotals(player.scorecard, player.fiveDiceBonusCount || 0);
    return {
      id: player.id,
      name: player.name,
      originalIndex,
      ...totals,
    };
  });

  enriched.sort((a, b) => {
    if (b.grandTotal !== a.grandTotal) {
      return b.grandTotal - a.grandTotal;
    }
    return a.originalIndex - b.originalIndex;
  });

  // Count occurrences of each grand total to mark ties accurately.
  const scoreCounts = new Map();
  for (const entry of enriched) {
    scoreCounts.set(entry.grandTotal, (scoreCounts.get(entry.grandTotal) || 0) + 1);
  }

  let currentRank = 1;
  return enriched.map((entry, idx) => {
    if (idx > 0 && entry.grandTotal < enriched[idx - 1].grandTotal) {
      currentRank = idx + 1;
    }
    const isTie = scoreCounts.get(entry.grandTotal) > 1;
    return {
      ...entry,
      rank: currentRank,
      isTie,
      isWinner: currentRank === 1,
    };
  });
}

/**
 * Formats a Date or ISO string into a compact human-readable label (e.g. "Dec 21, 2026").
 * @param {Date | string | number} [value]
 * @returns {string}
 */
export function formatLeaderboardDate(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown';
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Normalizes and caps leaderboard entries to the top `limit` scores.
 * Tie-breaker: newer timestamp first.
 * @param {Array<object>} entries
 * @param {number} [limit=LEADERBOARD_LIMIT]
 */
export function sortAndCapLeaderboard(entries, limit = LEADERBOARD_LIMIT) {
  if (!Array.isArray(entries)) {
    return [];
  }

  const sanitized = entries
    .filter((entry) => entry && typeof entry.score === 'number' && Number.isFinite(entry.score))
    .map((entry) => ({
      id: String(entry.id || `${entry.name || 'Player'}-${entry.score}-${entry.timestamp || 0}`),
      name: String(entry.name || 'Player 1').trim() || 'Player 1',
      score: Math.round(entry.score),
      mode: entry.mode === 'pass-play' ? 'pass-play' : 'solo',
      board: entry.board === 'real' ? 'real' : 'digital',
      date: entry.date || formatLeaderboardDate(entry.timestamp || Date.now()),
      timestamp: Number(entry.timestamp) || 0,
    }));

  sanitized.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return b.timestamp - a.timestamp;
  });

  return sanitized.slice(0, Math.max(0, limit));
}

function getDefaultStorage() {
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

export function normalizeLeaderboardBoard(board) {
  return board === 'real' ? 'real' : 'digital';
}

function leaderboardStorageKey(board) {
  return normalizeLeaderboardBoard(board) === 'real'
    ? REAL_LEADERBOARD_STORAGE_KEY
    : DIGITAL_LEADERBOARD_STORAGE_KEY;
}

function readStoredLeaderboard(storage, key, board) {
  let raw;
  try {
    raw = storage.getItem(key);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return sortAndCapLeaderboard(
      parsed.map((entry) => ({ ...entry, board })),
      LEADERBOARD_LIMIT,
    );
  } catch {
    // A corrupt board must not mask a still-readable legacy board.
    return null;
  }
}

function mergeLeaderboardEntries(primary, secondary) {
  const seen = new Set();
  const merged = [];
  for (const entry of [...(primary || []), ...(secondary || [])]) {
    if (!entry || seen.has(entry.id)) continue;
    seen.add(entry.id);
    merged.push(entry);
  }
  return sortAndCapLeaderboard(merged, LEADERBOARD_LIMIT);
}

function persistLeaderboard(storage, entries, board) {
  storage.setItem(leaderboardStorageKey(board), JSON.stringify(entries));
  if (board === 'digital') storage.removeItem(LEADERBOARD_STORAGE_KEY);
}

/**
 * Loads one leaderboard board from storage. The old unified board migrates
 * into Digital Dice: legacy entries are merged in even if an empty/corrupt
 * Digital board already exists, and the legacy key is removed only after
 * the merged board persists successfully. If persisting fails, the merged
 * entries are still returned and the legacy copy is kept for the next load,
 * so starting/returning from a game can never make scores vanish.
 * @param {'digital' | 'real'} [board='digital']
 * @param {Storage | null} [storage]
 */
export function loadLeaderboard(board = 'digital', storage = getDefaultStorage()) {
  // Backwards-compatible call shape: loadLeaderboard(storage).
  if (board && typeof board === 'object') {
    storage = board;
    board = 'digital';
  }
  if (!storage) return [];
  const normalizedBoard = normalizeLeaderboardBoard(board);
  const current = readStoredLeaderboard(storage, leaderboardStorageKey(normalizedBoard), normalizedBoard);

  if (normalizedBoard === 'digital') {
    const legacy = readStoredLeaderboard(storage, LEADERBOARD_STORAGE_KEY, 'digital');
    if (legacy && legacy.length) {
      const merged = mergeLeaderboardEntries(current, legacy);
      try {
        persistLeaderboard(storage, merged, 'digital');
      } catch {
        // Keep the legacy key so migration retries on the next load.
      }
      return merged;
    }
    if (legacy) {
      // Empty legacy board: tidy it away once a Digital board exists.
      try {
        if (current) storage.removeItem(LEADERBOARD_STORAGE_KEY);
      } catch {
        // Ignore storage errors gracefully.
      }
    }
  }
  return current || [];
}

/**
 * Persists one sorted/capped leaderboard board. Saving Digital first merges
 * any unmigrated legacy entries so a save can never delete them unseen.
 * @param {Array<object>} entries
 * @param {'digital' | 'real'} [board='digital']
 * @param {Storage | null} [storage]
 */
export function saveLeaderboard(entries, board = 'digital', storage = getDefaultStorage()) {
  if (board && typeof board === 'object') {
    storage = board;
    board = 'digital';
  }
  const normalizedBoard = normalizeLeaderboardBoard(board);
  let capped = sortAndCapLeaderboard(
    (Array.isArray(entries) ? entries : []).map((entry) => ({ ...entry, board: normalizedBoard })),
    LEADERBOARD_LIMIT,
  );
  if (storage && normalizedBoard === 'digital') {
    const legacy = readStoredLeaderboard(storage, LEADERBOARD_STORAGE_KEY, 'digital');
    if (legacy && legacy.length) {
      capped = mergeLeaderboardEntries(capped, legacy);
    }
  }
  if (storage) {
    try {
      persistLeaderboard(storage, capped, normalizedBoard);
    } catch {
      // Ignore quota/storage errors gracefully; legacy key stays if the
      // Digital write failed because persist removes it only after setItem.
    }
  }
  return capped;
}

/**
 * Clears only the requested leaderboard board.
 * @param {'digital' | 'real'} [board='digital']
 * @param {Storage | null} [storage]
 */
export function clearLeaderboard(board = 'digital', storage = getDefaultStorage()) {
  if (board && typeof board === 'object') {
    storage = board;
    board = 'digital';
  }
  const normalizedBoard = normalizeLeaderboardBoard(board);
  if (storage) {
    try {
      storage.removeItem(leaderboardStorageKey(normalizedBoard));
      if (normalizedBoard === 'digital') storage.removeItem(LEADERBOARD_STORAGE_KEY);
    } catch {
      // Ignore storage errors gracefully.
    }
  }
  return [];
}

/**
 * Appends all players' final scores to the requested Top 10 board.
 * Solo and multiplayer results share a board; Digital and Real do not.
 */
export function addGameResultsToLeaderboard({
  standings,
  mode,
  board = 'digital',
  timestamp = Date.now(),
  date = formatLeaderboardDate(timestamp),
  storage = getDefaultStorage(),
}) {
  const normalizedBoard = normalizeLeaderboardBoard(board);
  const existing = loadLeaderboard(normalizedBoard, storage);
  const modeNormalized = mode === 'pass-play' ? 'pass-play' : 'solo';

  const candidates = standings.map((player, index) => ({
    id: `fd-${normalizedBoard}-${timestamp}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    name: player.name,
    score: player.grandTotal,
    mode: modeNormalized,
    board: normalizedBoard,
    date,
    timestamp: timestamp + (standings.length - index),
  }));

  const candidateIds = new Set(candidates.map((c) => c.id));
  const saved = saveLeaderboard([...existing, ...candidates], normalizedBoard, storage);
  const newEntryIds = saved.filter((entry) => candidateIds.has(entry.id)).map((entry) => entry.id);

  return {
    entries: saved,
    newEntryIds,
    board: normalizedBoard,
  };
}

/**
 * Loads the persisted Solo Run player name (defaults to "Player 1").
 * @param {Storage | null} [storage]
 */
export function loadSoloName(storage = getDefaultStorage()) {
  if (!storage) {
    return 'Player 1';
  }
  try {
    const raw = storage.getItem(SOLO_NAME_STORAGE_KEY);
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    return trimmed || 'Player 1';
  } catch {
    return 'Player 1';
  }
}

/**
 * Saves the Solo Run player name.
 * @param {string} name
 * @param {Storage | null} [storage]
 */
export function saveSoloName(name, storage = getDefaultStorage()) {
  const normalized = (typeof name === 'string' ? name.trim() : '') || 'Player 1';
  if (storage) {
    try {
      storage.setItem(SOLO_NAME_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage errors gracefully.
    }
  }
  return normalized;
}
