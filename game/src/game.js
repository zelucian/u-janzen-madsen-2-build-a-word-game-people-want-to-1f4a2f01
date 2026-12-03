// WORDLOOM — the rules: weave words off the loom, finish the round's patterns,
// keep the thread from fraying. Pure state, no DOM: the renderer reads this.

import {
  COMBO_MAX,
  COMBO_STEP,
  MIN_WORD,
  PATTERNS_PER_ROUND,
  PATTERN_BONUS,
  ROUND_SECONDS,
  THREADS,
  WORD_POINTS,
} from './config.js';
import { buildGrid, consumePath, findWordPath, isAdjacentToPath, wordAtPath } from './grid.js';
import { shuffle } from './random.js';
import { PATTERN_CATALOG, WORD_SET } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

/** Points for a word of `length`, capped at the table's longest row. */
export function pointsFor(length) {
  return WORD_POINTS[Math.min(length, WORD_POINTS.length - 1)];
}

/** The combo multiplier after `combo` woven words in a row. */
export function multiplierFor(combo) {
  return Math.min(COMBO_MAX, 1 + Math.floor(combo / COMBO_STEP));
}

export function createGame(random) {
  const state = {
    screen: SCREEN_TITLE,
    grid: buildGrid(random),
    path: [],
    score: 0,
    combo: 0,
    bestCombo: 0,
    threads: THREADS,
    timeLeft: ROUND_SECONDS,
    patterns: [],
    foundWords: [],
    wovenRows: [],
    message: '',
    messageKind: '',
    endReason: '',
    bestWord: '',
    longestWord: 0,
    wordsWoven: 0,
    paused: false,
    // True when the previous woven word was 5+ letters (for the streak pattern).
    prevLong: false,
    // A demo path the title screen highlights, spelling WEAVE when the loom allows.
    demoPath: null,
  };

  function pickPatterns() {
    const picked = shuffle(random, PATTERN_CATALOG).slice(0, PATTERNS_PER_ROUND);
    return picked.map((pattern) => ({ ...pattern, done: false, doneBy: '' }));
  }

  function setMessage(text, kind) {
    state.message = text;
    state.messageKind = kind;
  }

  function weavePattern(word) {
    const ctx = { prevLong: state.prevLong };
    for (const pattern of state.patterns) {
      if (!pattern.done && pattern.test(word, ctx)) {
        pattern.done = true;
        pattern.doneBy = word;
        state.score += PATTERN_BONUS;
        state.wovenRows.push({ color: pattern.color, label: pattern.label, by: word });
      }
    }
  }

  function endRound(reason) {
    state.screen = SCREEN_END;
    state.endReason = reason;
    state.path = [];
    setMessage('', '');
  }

  function startRound() {
    state.grid = buildGrid(random);
    state.path = [];
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.threads = THREADS;
    state.timeLeft = ROUND_SECONDS;
    state.patterns = pickPatterns();
    state.foundWords = [];
    state.wovenRows = [];
    state.endReason = '';
    state.bestWord = '';
    state.longestWord = 0;
    state.wordsWoven = 0;
    state.prevLong = false;
    state.paused = false;
    state.screen = SCREEN_PLAY;
    setMessage('Weave your first word — tap letters that touch.', 'hint');
  }

  function selectCell(row, col) {
    if (state.screen !== SCREEN_PLAY || state.paused) return;
    const at = state.path.findIndex(([r, c]) => r === row && c === col);
    if (at >= 0 && at === state.path.length - 1) {
      // Tapping the last woven tile undoes it (at is -1 when the tile is not in the
      // path at all, which must never match the last tile of an empty path).
      state.path.pop();
      return;
    }
    if (at >= 0) return; // A tile already in the path stays put.
    if (!isAdjacentToPath(row, col, state.path)) {
      // A far tap starts a fresh thread from that tile.
      state.path = [[row, col]];
      return;
    }
    state.path.push([row, col]);
  }

  function undoLast() {
    if (state.screen === SCREEN_PLAY) state.path.pop();
  }

  function clearPath() {
    if (state.screen === SCREEN_PLAY) state.path = [];
  }

  function submitWord() {
    if (state.screen !== SCREEN_PLAY || state.paused) return;
    const word = wordAtPath(state.grid, state.path);
    if (word.length < MIN_WORD) {
      setMessage(`Too short — weave at least ${MIN_WORD} letters.`, 'bad');
      return;
    }
    if (!WORD_SET.has(word)) {
      state.threads -= 1;
      state.combo = 0;
      state.prevLong = false;
      state.path = [];
      if (state.threads <= 0) {
        endRound('threads');
        return;
      }
      setMessage(`"${word}" is not in the book — a thread frays! ${state.threads} left.`, 'bad');
      return;
    }
    if (state.foundWords.includes(word)) {
      setMessage(`"${word}" is already woven — find a new word.`, 'bad');
      state.path = [];
      return;
    }
    const mult = multiplierFor(state.combo);
    const gained = pointsFor(word.length) * mult;
    state.score += gained;
    state.combo += 1;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    state.wordsWoven += 1;
    if (word.length > state.longestWord) {
      state.longestWord = word.length;
      state.bestWord = word;
    }
    state.foundWords.unshift(word);
    weavePattern(word);
    state.prevLong = word.length >= 5;
    consumePath(state.grid, state.path, random);
    state.path = [];
    const done = state.patterns.filter((p) => p.done).length;
    setMessage(
      `"${word}" woven! +${gained}${mult > 1 ? ` (x${mult} combo)` : ''} — patterns ${done}/${state.patterns.length}.`,
      'good',
    );
  }

  function tick(dt) {
    if (state.screen !== SCREEN_PLAY || state.paused) return;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      endRound('time');
    }
  }

  function togglePause() {
    if (state.screen === SCREEN_PLAY) {
      state.paused = !state.paused;
      setMessage(state.paused ? 'Paused — press P or tap Resume to keep weaving.' : 'Back to the loom!', 'hint');
    }
  }

  /** Back to the title screen with a fresh loom and a fresh demo path. */
  function toTitle() {
    state.grid = buildGrid(random);
    state.path = [];
    state.screen = SCREEN_TITLE;
    state.paused = false;
    state.demoPath = findDemoPath();
    setMessage('', '');
  }

  /**
   * A demo path for the title screen: the longest word this loom can spell, found the
   * same way the autopilot finds words, so the cover always shows a word being woven.
   */
  function findDemoPath() {
    const found = findWordPath(state.grid, null);
    return found === null ? null : found.path;
  }

  state.patterns = pickPatterns();
  state.demoPath = findDemoPath();

  return {
    state,
    startRound,
    selectCell,
    undoLast,
    clearPath,
    submitWord,
    tick,
    togglePause,
    toTitle,
    setMessage,
  };
}
