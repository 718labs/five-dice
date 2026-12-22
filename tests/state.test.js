import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ALL_CATEGORIES, FIVE_DICE_BONUS_POINTS } from '../src/game/scoring.js';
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
  deserializeRealGame,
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
  selectRealDieSlot,
  serializeRealGame,
  setRealEntryStyle,
  selectCategory,
  toggleHoldDie,
  undoLastScore,
} from '../src/game/state.js';

function fixedRng(sequence) {
  let idx = 0;
  return () => {
    const val = sequence[idx % sequence.length];
    idx += 1;
    // Map face value 1..6 to [0, 1) float that yields that face.
    return (val - 1 + 0.05) / 6;
  };
}

describe('Game State — Setup & Name Defaults', () => {
  it('initializes Solo Run with default name "Player 1"', () => {
    const state = createGameState({ mode: 'solo', playerNames: ['   '] });
    assert.equal(state.mode, 'solo');
    assert.equal(state.players.length, 1);
    assert.equal(state.players[0].name, 'Player 1');
    assert.equal(state.turnNumber, 1);
    assert.equal(state.rollsLeft, MAX_ROLLS_PER_TURN);
    assert.equal(getNextPlayerPreview(state), null);
  });

  it('supports Local Pass & Play for 2–6 players and clamps out-of-range counts', () => {
    const tooFew = createGameState({ mode: 'pass-play', playerCount: 1 });
    assert.equal(tooFew.players.length, MIN_PASS_PLAY_PLAYERS);

    const tooMany = createGameState({ mode: 'pass-play', playerCount: 9 });
    assert.equal(tooMany.players.length, MAX_PASS_PLAY_PLAYERS);

    const fourPlayers = createGameState({
      mode: 'pass-play',
      playerCount: 4,
      playerNames: ['Alice', '', 'Carol', '  Dave  '],
    });
    assert.deepEqual(
      fourPlayers.players.map((p) => p.name),
      ['Alice', 'Player 2', 'Carol', 'Dave'],
    );
  });
});

describe('Game State — Rolls, Holds, & Live Previews', () => {
  it('prevents holding dice or scoring before the first roll', () => {
    let state = createGameState({ mode: 'solo' });
    state = toggleHoldDie(state, 0);
    assert.deepEqual(state.held, [false, false, false, false, false]);

    const previews = getPreviewScores(state);
    assert.equal(previews.ones, null);

    const afterAttempt = selectCategory(state, 'ones');
    assert.equal(afterAttempt, state);
  });

  it('enforces hold/lock behavior and 3-roll limit per turn', () => {
    let state = createGameState({ mode: 'solo' });
    state = rollDice(state, fixedRng([6, 6, 2, 3, 4]));
    assert.equal(state.rollsLeft, 2);
    assert.deepEqual(state.dice, [6, 6, 2, 3, 4]);

    state = toggleHoldDie(state, 0);
    state = toggleHoldDie(state, 1);
    assert.deepEqual(state.held, [true, true, false, false, false]);

    state = rollDice(state, fixedRng([1, 1, 5]));
    assert.equal(state.rollsLeft, 1);
    // Held dice remain 6, 6; others update to 1, 1, 5.
    assert.deepEqual(state.dice, [6, 6, 1, 1, 5]);

    state = rollDice(state, fixedRng([2, 2, 2]));
    assert.equal(state.rollsLeft, 0);

    // 4th roll attempt is ignored.
    const unchanged = rollDice(state, fixedRng([4, 4, 4, 4, 4]));
    assert.equal(unchanged, state);
  });

  it('shows live preview scores including 0/bust for non-matching categories', () => {
    let state = createGameState({ mode: 'solo' });
    state = rollDice(state, fixedRng([1, 2, 3, 4, 5]));
    const previews = getPreviewScores(state);
    assert.equal(previews.largeStraight, 40);
    assert.equal(previews.smallStraight, 30);
    assert.equal(previews.chance, 15);
    assert.equal(previews.sixes, 0);
    assert.equal(previews.fiveDice, 0);
  });
});

describe('Game State — Turn Progression, Five Dice Bonus & Game Over', () => {
  it('awards +100 Five Dice bonus on additional 5-of-a-kind after scoring 50', () => {
    let state = createGameState({ mode: 'solo' });
    state = rollDice(state, fixedRng([5, 5, 5, 5, 5]));
    state = selectCategory(state, 'fiveDice');
    assert.equal(state.players[0].scorecard.fiveDice, 50);
    assert.equal(state.players[0].fiveDiceBonusCount, 0);

    state = rollDice(state, fixedRng([6, 6, 6, 6, 6]));
    state = selectCategory(state, 'sixes');
    assert.equal(state.players[0].scorecard.sixes, 30);
    assert.equal(state.players[0].fiveDiceBonusCount, 1);
    assert.equal(state.lastEvent.awardedFiveDiceBonus, true);

    const standings = getStandings(state);
    assert.equal(standings[0].fiveDiceBonus, FIVE_DICE_BONUS_POINTS);
    assert.equal(standings[0].grandTotal, 180);
  });

  it('rotates turns across 2–6 players and completes cleanly after 13 turns', () => {
    let state = createGameState({
      mode: 'pass-play',
      playerCount: 3,
      playerNames: ['One', 'Two', 'Three'],
    });

    assert.equal(getActivePlayer(state).name, 'One');
    assert.equal(getNextPlayerPreview(state).name, 'Two');

    const rng = fixedRng([2, 3, 4, 5, 6]);
    for (let turn = 0; turn < TOTAL_TURNS; turn += 1) {
      const category = ALL_CATEGORIES[turn];
      for (let p = 0; p < 3; p += 1) {
        assert.equal(state.turnNumber, turn + 1);
        assert.equal(state.activePlayerIndex, p);
        state = rollDice(state, rng);
        state = selectCategory(state, category);
      }
    }

    assert.equal(state.isGameOver, true);
    assert.equal(getNextPlayerPreview(state), null);
    const standings = getStandings(state);
    assert.equal(standings.length, 3);
    assert.equal(standings[0].isComplete, true);
  });
});


function enterDice(state, values) {
  return values.reduce((next, value) => enterRealDie(next, value), state);
}

describe('Real Dice — Final Roll Entry', () => {
  it('requires five entered dice before previews or scoring', () => {
    let state = createGameState({ mode: 'solo', gameKind: 'real', entryStyle: 'final' });
    state = enterDice(state, [6, 6, 6]);
    assert.equal(enteredDiceComplete(state), false);
    assert.equal(canScoreCurrentTurn(state), false);
    assert.equal(getPreviewScores(state).sixes, null);
    assert.equal(selectCategory(state, 'sixes'), state);

    state = enterDice(state, [6, 1]);
    assert.equal(enteredDiceComplete(state), true);
    assert.equal(canScoreCurrentTurn(state), true);
    assert.equal(getPreviewScores(state).sixes, 24);
    assert.equal(getPreviewScores(state).fourOfAKind, 25);

    state = selectCategory(state, 'sixes');
    assert.equal(state.players[0].scorecard.sixes, 24);
    assert.deepEqual(state.enteredDice, [null, null, null, null, null]);
    assert.equal(state.turnNumber, 2);
  });

  it('supports slot editing, backspace, and clear before scoring', () => {
    let state = createGameState({ mode: 'solo', gameKind: 'real' });
    state = enterDice(state, [1, 2, 3, 4, 5]);
    state = selectRealDieSlot(state, 4);
    state = enterRealDie(state, 6);
    assert.deepEqual(state.enteredDice, [1, 2, 3, 4, 6]);

    state = backspaceRealDie(state);
    assert.deepEqual(state.enteredDice, [1, 2, 3, 4, null]);
    state = clearRealEntry(state);
    assert.deepEqual(state.enteredDice, [null, null, null, null, null]);
    assert.equal(canScoreCurrentTurn(state), false);
  });

  it('changes entry style only between turns', () => {
    let state = createGameState({ mode: 'solo', gameKind: 'real', entryStyle: 'final' });
    state = setRealEntryStyle(state, 'guided');
    assert.equal(state.entryStyle, 'guided');
    state = enterRealDie(state, 3);
    const unchanged = setRealEntryStyle(state, 'final');
    assert.equal(unchanged, state);
  });
});

describe('Real Dice — Guided Rolls', () => {
  it('locks rolls, holds dice, clears only unheld slots, and forces scoring after roll three', () => {
    let state = createGameState({ mode: 'solo', gameKind: 'real', entryStyle: 'guided' });
    state = enterDice(state, [6, 6, 2, 3, 4]);
    assert.equal(canScoreCurrentTurn(state), false);
    state = lockGuidedRoll(state);
    assert.equal(state.rollsLeft, 2);
    assert.equal(canScoreCurrentTurn(state), true);

    state = toggleHoldDie(state, 0);
    state = toggleHoldDie(state, 1);
    state = beginGuidedReroll(state);
    assert.deepEqual(state.enteredDice, [6, 6, null, null, null]);
    assert.equal(canScoreCurrentTurn(state), false);

    state = enterDice(state, [6, 1, 2]);
    state = lockGuidedRoll(state);
    assert.equal(state.rollsLeft, 1);
    assert.deepEqual(state.dice, [6, 6, 6, 1, 2]);

    state = beginGuidedReroll(state);
    assert.deepEqual(state.enteredDice, [6, 6, null, null, null]);
    state = enterDice(state, [6, 6, 6]);
    state = lockGuidedRoll(state);
    assert.equal(state.rollsLeft, 0);
    assert.equal(beginGuidedReroll(state), state);
    assert.equal(getPreviewScores(state).fiveDice, 50);

    state = selectCategory(state, 'fiveDice');
    assert.equal(state.players[0].scorecard.fiveDice, 50);
    assert.equal(state.rollsLeft, MAX_ROLLS_PER_TURN);
  });

  it('does not allow editing held dice during a guided reroll', () => {
    let state = createGameState({ mode: 'solo', gameKind: 'real', entryStyle: 'guided' });
    state = lockGuidedRoll(enterDice(state, [5, 5, 1, 2, 3]));
    state = toggleHoldDie(state, 0);
    state = beginGuidedReroll(state);
    assert.equal(enterRealDie(state, 6, 0), state);
    assert.equal(selectRealDieSlot(state, 0), state);
  });
});

describe('Real Dice — Undo, Multiplayer, and Resume', () => {
  it('undoes the last scored turn including Five Dice bonus count and player order', () => {
    let state = createGameState({
      mode: 'pass-play',
      gameKind: 'real',
      playerCount: 2,
      playerNames: ['Ana', 'Ben'],
    });
    state = selectCategory(enterDice(state, [5, 5, 5, 5, 5]), 'fiveDice');
    assert.equal(state.activePlayerIndex, 1);
    state = selectCategory(enterDice(state, [1, 2, 3, 4, 6]), 'chance');
    assert.equal(state.activePlayerIndex, 0);
    assert.equal(state.turnNumber, 2);

    state = selectCategory(enterDice(state, [6, 6, 6, 6, 6]), 'sixes');
    assert.equal(state.players[0].fiveDiceBonusCount, 1);
    assert.equal(state.activePlayerIndex, 1);

    state = undoLastScore(state);
    assert.equal(state.activePlayerIndex, 0);
    assert.equal(state.turnNumber, 2);
    assert.equal(state.players[0].scorecard.sixes, null);
    assert.equal(state.players[0].fiveDiceBonusCount, 0);
    assert.deepEqual(state.enteredDice, [null, null, null, null, null]);

    state = selectCategory(enterDice(state, [6, 6, 6, 6, 2]), 'sixes');
    assert.equal(state.players[0].scorecard.sixes, 24);
    assert.equal(state.players[0].fiveDiceBonusCount, 0);
  });

  it('serializes, saves, loads, and discards an in-progress Real game', () => {
    const store = new Map();
    const storage = {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, String(value)),
      removeItem: (key) => store.delete(key),
    };
    let state = createGameState({
      mode: 'pass-play',
      gameKind: 'real',
      entryStyle: 'guided',
      playerCount: 3,
      playerNames: ['Ana', 'Ben', 'Cam'],
    });
    state = selectCategory(lockGuidedRoll(enterDice(state, [2, 2, 2, 4, 5])), 'threeOfAKind');
    state = lockGuidedRoll(enterDice(state, [6, 6, 1, 2, 3]));
    state = toggleHoldDie(state, 0);

    const restored = deserializeRealGame(serializeRealGame(state));
    assert.equal(restored.players.length, 3);
    assert.equal(restored.activePlayerIndex, 1);
    assert.equal(restored.players[0].scorecard.threeOfAKind, 15);
    assert.deepEqual(restored.enteredDice, [6, 6, 1, 2, 3]);
    assert.deepEqual(restored.held, [true, false, false, false, false]);
    assert.equal(restored.scoreHistory.length, 1);

    assert.equal(saveRealGame(state, storage), true);
    assert.equal(loadRealGame(storage).players[1].name, 'Ben');
    clearRealGame(storage);
    assert.equal(loadRealGame(storage), null);
    assert.equal(deserializeRealGame('{bad json'), null);
  });
});
