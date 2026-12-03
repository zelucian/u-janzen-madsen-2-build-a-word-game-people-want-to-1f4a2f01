// Keyboard and pointer input. Clicking a tile weaves it into the word; arrow keys move a
// cursor over the loom, Space weaves the tile under it, Enter submits, Backspace undoes
// one tile, P pauses. One-shot presses are queued as flags and taken once by the loop.

import { GRID } from './config.js';
export const ACTION_SUBMIT = 1;
export const ACTION_UNDO = 2;
export const ACTION_CLEAR = 4;
export const ACTION_PAUSE = 8;
export const ACTION_START = 16;

export function createInput(game, els, audio) {
  let actions = 0;
  let cursor = { row: 0, col: 0 };

  function press(flag) {
    actions |= flag;
  }

  els.grid.addEventListener('click', (event) => {
    const tile = event.target.closest('.tile');
    if (tile === null) return;
    cursor = { row: Number(tile.dataset.row), col: Number(tile.dataset.col) };
    game.selectCell(cursor.row, cursor.col);
    audio.blip(660, 0.04, 'triangle');
  });

  els.btnSubmit.addEventListener('click', () => press(ACTION_SUBMIT));
  els.btnClear.addEventListener('click', () => press(ACTION_CLEAR));
  els.btnStart.addEventListener('click', () => press(ACTION_START));
  els.btnAgain.addEventListener('click', () => press(ACTION_START));
  els.btnTitle.addEventListener('click', () => game.toTitle());
  els.btnPause.addEventListener('click', () => press(ACTION_PAUSE));
  els.btnResume.addEventListener('click', () => press(ACTION_PAUSE));

  window.addEventListener('keydown', (event) => {
    const { state } = game;
    if (state.screen !== 'play') {
      if ((event.code === 'Enter' || event.code === 'Space') && state.screen !== 'play') press(ACTION_START);
      return;
    }
    switch (event.code) {
      case 'ArrowUp': cursor.row = Math.max(0, cursor.row - 1); break;
      case 'ArrowDown': cursor.row = Math.min(GRID - 1, cursor.row + 1); break;
      case 'ArrowLeft': cursor.col = Math.max(0, cursor.col - 1); break;
      case 'ArrowRight': cursor.col = Math.min(GRID - 1, cursor.col + 1); break;
      case 'Space':
        game.selectCell(cursor.row, cursor.col);
        audio.blip(660, 0.04, 'triangle');
        break;
      case 'Enter': press(ACTION_SUBMIT); break;
      case 'Backspace': press(ACTION_UNDO); break;
      case 'KeyC': press(ACTION_CLEAR); break;
      case 'KeyP':
      case 'Escape': press(ACTION_PAUSE); break;
      default: return;
    }
    event.preventDefault();
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
