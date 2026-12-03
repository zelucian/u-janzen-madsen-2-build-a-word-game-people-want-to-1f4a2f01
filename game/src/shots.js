// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh round with a deterministic autopilot, so the frame is what a short
// game really looks like and the same seed always gives the same frame.
//
// The autopilot weaves real words it finds on the loom (preferring words that finish a
// loom pattern), and the end scene then frays the thread on purpose with words the book
// does not hold, as a hurried player would.

import { findNonWordPath, findWordPath } from './grid.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './game.js';

/** Seconds left on the clock in the play scene: a round well under way. */
const PLAY_TIME_LEFT = 132;

/** How many words the play scene weaves before the frame is taken. */
const PLAY_WORDS = 7;

/** How many words the end scene weaves before it starts fraying the thread. */
const END_WORDS = 4;

/** Weave one word the autopilot found; false when the loom holds no word at all. */
function weaveOne(game) {
  const { state } = game;
  const unfinished = state.patterns.find((pattern) => !pattern.done);
  const match = unfinished === undefined ? null : (word) => unfinished.test(word, { prevLong: state.prevLong });
  const found = findWordPath(state.grid, match) ?? findWordPath(state.grid, null);
  if (found === null) return false;
  for (const [row, col] of found.path) game.selectCell(row, col);
  game.submitWord();
  return true;
}

/** Fray one thread with a path the word book does not hold. */
function frayOne(game) {
  const path = findNonWordPath(game.state.grid);
  if (path === null) return false;
  for (const [row, col] of path) game.selectCell(row, col);
  game.submitWord();
  return true;
}

/**
 * Set the game to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, game) {
  game.startRound();
  if (name !== 'play' && name !== 'end') {
    game.toTitle();
    return { screen: SCREEN_TITLE };
  }
  const words = name === 'end' ? END_WORDS : PLAY_WORDS;
  for (let index = 0; index < words; index += 1) {
    if (!weaveOne(game)) break;
  }
  if (name === 'play') {
    game.state.timeLeft = PLAY_TIME_LEFT;
    return { screen: SCREEN_PLAY };
  }
  while (game.state.screen === SCREEN_PLAY) {
    if (!frayOne(game)) break;
  }
  // The staged round ran for a while before the thread ran out: leave a believable
  // amount of time on the clock behind the end screen, instead of a full 3:00.
  game.state.timeLeft = 96;
  return { screen: game.state.screen === SCREEN_END ? SCREEN_END : SCREEN_PLAY };
}
