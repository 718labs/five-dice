import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  ALL_CATEGORIES,
  FIVE_DICE_BONUS_POINTS,
  FIVE_DICE_POINTS,
  UPPER_BONUS_POINTS,
  UPPER_BONUS_THRESHOLD,
  DIGITAL_LEADERBOARD_STORAGE_KEY,
  LEADERBOARD_STORAGE_KEY,
  REAL_LEADERBOARD_STORAGE_KEY,
  addGameResultsToLeaderboard,
  calculateCategoryScore,
  clearLeaderboard,
  computeScorecardTotals,
  isFiveOfAKind,
  loadLeaderboard,
  loadSoloName,
  rankPlayers,
  saveSoloName,
  sortAndCapLeaderboard,
} from '../src/game/scoring.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Five Dice Scoring — Upper Section', () => {
  it('scores Ones through Sixes accurately', () => {
    assert.equal(calculateCategoryScore('ones', [1, 1, 2, 3, 1]), 3);
    assert.equal(calculateCategoryScore('twos', [2, 2, 2, 5, 6]), 6);
    assert.equal(calculateCategoryScore('threes', [3, 3, 1, 4, 3]), 9);
    assert.equal(calculateCategoryScore('fours', [4, 4, 4, 4, 1]), 16);
    assert.equal(calculateCategoryScore('fives', [5, 1, 5, 2, 5]), 15);
    assert.equal(calculateCategoryScore('sixes', [6, 6, 6, 6, 6]), 30);
  });

  it('scores 0 when matching face is absent', () => {
    assert.equal(calculateCategoryScore('ones', [2, 3, 4, 5, 6]), 0);
    assert.equal(calculateCategoryScore('sixes', [1, 2, 3, 4, 5]), 0);
  });
});

describe('Five Dice Scoring — Lower Section', () => {
  it('scores Three of a Kind and Four of a Kind as sum of all 5 dice', () => {
    assert.equal(calculateCategoryScore('threeOfAKind', [3, 3, 3, 5, 2]), 16);
    assert.equal(calculateCategoryScore('threeOfAKind', [4, 4, 4, 4, 1]), 17);
    assert.equal(calculateCategoryScore('threeOfAKind', [2, 2, 5, 5, 1]), 0);

    assert.equal(calculateCategoryScore('fourOfAKind', [6, 6, 6, 6, 2]), 26);
    assert.equal(calculateCategoryScore('fourOfAKind', [5, 5, 5, 5, 5]), 25);
    assert.equal(calculateCategoryScore('fourOfAKind', [6, 6, 6, 2, 1]), 0);
  });

  it('scores Full House strictly as 3+2 (not 5-of-a-kind)', () => {
    assert.equal(calculateCategoryScore('fullHouse', [2, 2, 5, 5, 5]), 25);
    assert.equal(calculateCategoryScore('fullHouse', [6, 1, 6, 1, 6]), 25);
    assert.equal(calculateCategoryScore('fullHouse', [3, 3, 3, 3, 3]), 0);
    assert.equal(calculateCategoryScore('fullHouse', [2, 2, 2, 3, 4]), 0);
  });

  it('scores Small Straight including duplicates and out-of-order dice', () => {
    assert.equal(calculateCategoryScore('smallStraight', [1, 2, 3, 4, 6]), 30);
    assert.equal(calculateCategoryScore('smallStraight', [4, 2, 3, 5, 2]), 30);
    assert.equal(calculateCategoryScore('smallStraight', [6, 3, 4, 5, 6]), 30);
    assert.equal(calculateCategoryScore('smallStraight', [1, 2, 3, 5, 6]), 0);
  });

  it('scores Large Straight only for 1-2-3-4-5 or 2-3-4-5-6', () => {
    assert.equal(calculateCategoryScore('largeStraight', [5, 3, 1, 4, 2]), 40);
    assert.equal(calculateCategoryScore('largeStraight', [2, 4, 6, 3, 5]), 40);
    assert.equal(calculateCategoryScore('largeStraight', [1, 2, 3, 4, 4]), 0);
  });

  it('scores Five Dice and Chance properly', () => {
    assert.equal(isFiveOfAKind([4, 4, 4, 4, 4]), true);
    assert.equal(isFiveOfAKind([4, 4, 4, 4, 3]), false);
    assert.equal(calculateCategoryScore('fiveDice', [4, 4, 4, 4, 4]), FIVE_DICE_POINTS);
    assert.equal(calculateCategoryScore('fiveDice', [4, 4, 4, 4, 3]), 0);
    assert.equal(calculateCategoryScore('chance', [1, 2, 3, 4, 5]), 15);
    assert.equal(calculateCategoryScore('chance', [6, 6, 6, 6, 6]), 30);
  });

  it('throws on invalid dice arrays or unknown categories', () => {
    assert.throws(() => calculateCategoryScore('ones', [1, 2, 3, 4]));
    assert.throws(() => calculateCategoryScore('ones', [0, 2, 3, 4, 5]));
    assert.throws(() => calculateCategoryScore('ones', [1, 2, 3, 4, 7]));
    assert.throws(() => calculateCategoryScore('unknown', [1, 2, 3, 4, 5]));
  });
});

describe('Five Dice Totals & Bonuses', () => {
  it('enforces exact upper bonus boundary (62 vs 63)', () => {
    const at62 = {
      ones: 2,
      twos: 6,
      threes: 9,
      fours: 12,
      fives: 15,
      sixes: 18,
    };
    const totals62 = computeScorecardTotals(at62);
    assert.equal(totals62.upperSubtotal, 62);
    assert.equal(totals62.upperBonus, 0);
    assert.equal(totals62.upperRemaining, 1);

    const at63 = { ...at62, ones: 3 };
    const totals63 = computeScorecardTotals(at63);
    assert.equal(totals63.upperSubtotal, UPPER_BONUS_THRESHOLD);
    assert.equal(totals63.upperBonus, UPPER_BONUS_POINTS);
    assert.equal(totals63.upperTotal, 98);
    assert.equal(totals63.upperRemaining, 0);
    assert.equal(totals63.upperProgress, 100);
  });

  it('adds Five Dice bonus points (+100 per additional Five Dice)', () => {
    const card = Object.fromEntries(ALL_CATEGORIES.map((c) => [c, 0]));
    card.fiveDice = FIVE_DICE_POINTS;
    const totals = computeScorecardTotals(card, 2);
    assert.equal(totals.fiveDiceBonus, 2 * FIVE_DICE_BONUS_POINTS);
    assert.equal(totals.lowerTotal, 250);
    assert.equal(totals.grandTotal, 250);
    assert.equal(totals.isComplete, true);
  });
});

describe('Standings & Tie Rankings', () => {
  it('uses competition ranking (1, 1, 3) and marks tied winners', () => {
    const players = [
      { id: 'p1', name: 'Alex', scorecard: { chance: 15 }, fiveDiceBonusCount: 0 },
      { id: 'p2', name: 'Sam', scorecard: { chance: 22 }, fiveDiceBonusCount: 0 },
      { id: 'p3', name: 'Jordan', scorecard: { chance: 22 }, fiveDiceBonusCount: 0 },
    ];
    const ranked = rankPlayers(players);
    assert.equal(ranked[0].name, 'Sam');
    assert.equal(ranked[0].rank, 1);
    assert.equal(ranked[0].isWinner, true);
    assert.equal(ranked[0].isTie, true);

    assert.equal(ranked[1].name, 'Jordan');
    assert.equal(ranked[1].rank, 1);
    assert.equal(ranked[1].isWinner, true);
    assert.equal(ranked[1].isTie, true);

    assert.equal(ranked[2].name, 'Alex');
    assert.equal(ranked[2].rank, 3);
    assert.equal(ranked[2].isWinner, false);
    assert.equal(ranked[2].isTie, false);
  });
});

describe('Separate Digital and Real Top 10 Leaderboards', () => {
  it('sorts descending by score and caps at 10 entries', () => {
    const many = Array.from({ length: 14 }, (_, i) => ({
      id: `id-${i}`,
      name: `P${i}`,
      score: i * 10 + 100,
      mode: i % 2 === 0 ? 'solo' : 'pass-play',
      date: 'Dec 21, 2026',
      timestamp: 1000 + i,
    }));
    const top10 = sortAndCapLeaderboard(many);
    assert.equal(top10.length, 10);
    assert.equal(top10[0].score, 230);
    assert.equal(top10[9].score, 140);
  });

  it('persists results across both modes, highlights NEW entries, and clears cleanly', () => {
    const storage = createMemoryStorage();
    const res1 = addGameResultsToLeaderboard({
      standings: [{ name: 'Mia', grandTotal: 210 }],
      mode: 'solo',
      timestamp: 1000,
      date: 'Dec 20, 2026',
      storage,
    });
    assert.equal(res1.entries.length, 1);
    assert.equal(res1.newEntryIds.length, 1);

    const res2 = addGameResultsToLeaderboard({
      standings: [
        { name: 'Liam', grandTotal: 260 },
        { name: 'Noah', grandTotal: 190 },
      ],
      mode: 'pass-play',
      timestamp: 2000,
      date: 'Dec 21, 2026',
      storage,
    });
    assert.equal(res2.entries.length, 3);
    assert.equal(res2.entries[0].name, 'Liam');
    assert.equal(res2.entries[0].mode, 'pass-play');
    assert.equal(res2.newEntryIds.length, 2);

    const reloaded = loadLeaderboard(storage);
    assert.equal(reloaded.length, 3);
    assert.equal(reloaded[0].score, 260);

    clearLeaderboard(storage);
    assert.deepEqual(loadLeaderboard(storage), []);
  });

  it('persists and defaults Solo Run player name', () => {
    const storage = createMemoryStorage();
    assert.equal(loadSoloName(storage), 'Player 1');
    saveSoloName('  Taylor  ', storage);
    assert.equal(loadSoloName(storage), 'Taylor');
    saveSoloName('   ', storage);
    assert.equal(loadSoloName(storage), 'Player 1');
  });
});


describe('Leaderboard Migration & Board Separation', () => {
  it('migrates the legacy unified board to Digital without losing entries', () => {
    const storage = createMemoryStorage();
    storage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify([
      { id: 'legacy-1', name: 'Legacy', score: 275, mode: 'pass-play', date: 'Dec 21, 2026', timestamp: 10 },
    ]));

    const digital = loadLeaderboard('digital', storage);
    assert.equal(digital.length, 1);
    assert.equal(digital[0].name, 'Legacy');
    assert.equal(digital[0].board, 'digital');
    assert.equal(storage.getItem(LEADERBOARD_STORAGE_KEY), null);
    assert.ok(storage.getItem(DIGITAL_LEADERBOARD_STORAGE_KEY));
    assert.deepEqual(loadLeaderboard('real', storage), []);
  });

  it('saves and clears Digital and Real boards independently', () => {
    const storage = createMemoryStorage();
    addGameResultsToLeaderboard({
      standings: [{ name: 'Digital Dana', grandTotal: 240 }],
      mode: 'solo',
      board: 'digital',
      timestamp: 1000,
      storage,
    });
    const real = addGameResultsToLeaderboard({
      standings: [
        { name: 'Real Rae', grandTotal: 260 },
        { name: 'Real Rob', grandTotal: 210 },
      ],
      mode: 'pass-play',
      board: 'real',
      timestamp: 2000,
      storage,
    });

    assert.equal(real.board, 'real');
    assert.deepEqual(loadLeaderboard('digital', storage).map((entry) => entry.name), ['Digital Dana']);
    assert.deepEqual(loadLeaderboard('real', storage).map((entry) => entry.name), ['Real Rae', 'Real Rob']);
    assert.ok(storage.getItem(REAL_LEADERBOARD_STORAGE_KEY));

    clearLeaderboard('real', storage);
    assert.deepEqual(loadLeaderboard('real', storage), []);
    assert.equal(loadLeaderboard('digital', storage).length, 1);
  });

  it('regression: legacy entry survives an empty Digital board and repeated home loads', () => {
    const storage = createMemoryStorage();
    storage.setItem(DIGITAL_LEADERBOARD_STORAGE_KEY, '[]');
    storage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify([
      { id: 'legacy-211', name: 'Player 1', score: 211, mode: 'solo', date: 'Dec 21, 2026', timestamp: 10 },
    ]));

    // First home load migrates; starting a Digital game and returning home
    // reloads the board and must still show the entry.
    assert.deepEqual(loadLeaderboard('digital', storage).map((entry) => entry.score), [211]);
    assert.deepEqual(loadLeaderboard('digital', storage).map((entry) => entry.score), [211]);
    assert.equal(storage.getItem(LEADERBOARD_STORAGE_KEY), null);
    assert.match(storage.getItem(DIGITAL_LEADERBOARD_STORAGE_KEY), /211/);
    assert.deepEqual(loadLeaderboard('real', storage), []);
  });

  it('regression: merges legacy entries when both boards exist, without duplicates', () => {
    const storage = createMemoryStorage();
    storage.setItem(DIGITAL_LEADERBOARD_STORAGE_KEY, JSON.stringify([
      { id: 'digital-1', name: 'Digital Dana', score: 240, mode: 'solo', timestamp: 20 },
      { id: 'shared-1', name: 'Shared', score: 200, mode: 'solo', timestamp: 15 },
    ]));
    storage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify([
      { id: 'legacy-211', name: 'Player 1', score: 211, mode: 'solo', timestamp: 10 },
      { id: 'shared-1', name: 'Shared', score: 200, mode: 'solo', timestamp: 15 },
    ]));

    const digital = loadLeaderboard('digital', storage);
    assert.deepEqual(digital.map((entry) => entry.id), ['digital-1', 'legacy-211', 'shared-1']);
    assert.equal(storage.getItem(LEADERBOARD_STORAGE_KEY), null);
  });

  it('regression: corrupt Digital board falls back to the legacy board', () => {
    const storage = createMemoryStorage();
    storage.setItem(DIGITAL_LEADERBOARD_STORAGE_KEY, '{not json');
    storage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify([
      { id: 'legacy-211', name: 'Player 1', score: 211, mode: 'solo', timestamp: 10 },
    ]));

    assert.deepEqual(loadLeaderboard('digital', storage).map((entry) => entry.score), [211]);
    assert.deepEqual(loadLeaderboard('digital', storage).map((entry) => entry.score), [211]);
  });

  it('regression: failed migration persist still returns entries and keeps the legacy copy', () => {
    const backing = createMemoryStorage();
    backing.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify([
      { id: 'legacy-211', name: 'Player 1', score: 211, mode: 'solo', timestamp: 10 },
    ]));
    const storage = {
      getItem: (key) => backing.getItem(key),
      setItem: () => { throw new Error('quota'); },
      removeItem: (key) => backing.removeItem(key),
    };

    assert.deepEqual(loadLeaderboard('digital', storage).map((entry) => entry.score), [211]);
    assert.ok(backing.getItem(LEADERBOARD_STORAGE_KEY), 'legacy copy kept for retry');
    assert.deepEqual(loadLeaderboard('digital', storage).map((entry) => entry.score), [211]);
  });
});
