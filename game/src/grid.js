// The loom: a GRID x GRID board of letter tiles.
// Tiles are woven (taken) by spelling words along adjacent tiles; the tiles above a woven
// word fall down and fresh letters drop in from the top, like thread through a loom.

import { GRID, LETTER_BAG, MAX_WORD, MIN_VOWELS } from './config.js';
import { PREFIX_SET, WORD_SET } from './words.js';

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

function drawLetter(random) {
  return LETTER_BAG[Math.floor(random() * LETTER_BAG.length)];
}

/** A fresh loom: random letters, with enough vowels that words are always findable. */
export function buildGrid(random) {
  const grid = [];
  for (let row = 0; row < GRID; row += 1) {
    const line = [];
    for (let col = 0; col < GRID; col += 1) line.push(drawLetter(random));
    grid.push(line);
  }
  let vowels = 0;
  for (const line of grid) for (const letter of line) if (VOWELS.has(letter)) vowels += 1;
  while (vowels < MIN_VOWELS) {
    const row = Math.floor(random() * GRID);
    const col = Math.floor(random() * GRID);
    if (!VOWELS.has(grid[row][col])) {
      grid[row][col] = 'AEIOU'[Math.floor(random() * 5)];
      vowels += 1;
    }
  }
  return grid;
}

/** The eight cells around (row, col), inside the loom. */
export function neighbours(row, col) {
  const found = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r >= 0 && r < GRID && c >= 0 && c < GRID) found.push([r, c]);
    }
  }
  return found;
}

/** True when (row, col) touches the last cell of `path` (diagonals count). */
export function isAdjacentToPath(row, col, path) {
  if (path.length === 0) return true;
  const [lastRow, lastCol] = path[path.length - 1];
  return Math.abs(row - lastRow) <= 1 && Math.abs(col - lastCol) <= 1 && !(row === lastRow && col === lastCol);
}

/** The word spelled by walking `path` over the loom. */
export function wordAtPath(grid, path) {
  return path.map(([row, col]) => grid[row][col]).join('');
}

/**
 * Weave the word out of the loom: the woven tiles leave, the tiles above them fall down,
 * and fresh letters drop in at the top. `path` is a list of [row, col] cells.
 */
export function consumePath(grid, path, random) {
  const taken = new Set(path.map(([row, col]) => row * GRID + col));
  for (let col = 0; col < GRID; col += 1) {
    let write = GRID - 1;
    for (let row = GRID - 1; row >= 0; row -= 1) {
      if (!taken.has(row * GRID + col)) {
        grid[write][col] = grid[row][col];
        write -= 1;
      }
    }
    while (write >= 0) {
      grid[write][col] = drawLetter(random);
      write -= 1;
    }
  }
}

/**
 * Find a word the loom can spell, walking adjacent tiles without reusing one.
 * Depth-first with the prefix set as a prune, cells in reading order, so the same
 * loom always gives the same answer. `match` (optional) keeps only words it accepts.
 * Returns { word, path } or null.
 */
export function findWordPath(grid, match) {
  let best = null;
  const used = new Set();
  const path = [];

  function search(row, col, word) {
    const next = word + grid[row][col];
    if (next.length > MAX_WORD) return;
    if (next.length >= 3 && WORD_SET.has(next) && (!match || match(next))) {
      if (best === null || next.length > best.word.length) best = { word: next, path: [...path, [row, col]] };
      if (next.length === MAX_WORD) return;
    }
    if (!PREFIX_SET.has(next)) return;
    used.add(row * GRID + col);
    path.push([row, col]);
    for (const [nr, nc] of neighbours(row, col)) {
      if (!used.has(nr * GRID + nc)) search(nr, nc, next);
    }
    path.pop();
    used.delete(row * GRID + col);
  }

  for (let row = 0; row < GRID; row += 1) {
    for (let col = 0; col < GRID; col += 1) {
      search(row, col, '');
      if (best !== null && best.word.length === MAX_WORD) return best;
    }
  }
  return best;
}

/** A short path of adjacent tiles whose letters spell no word in the book (for a fray). */
export function findNonWordPath(grid) {
  for (let row = 0; row < GRID; row += 1) {
    for (let col = 0; col < GRID; col += 1) {
      for (const [r2, c2] of neighbours(row, col)) {
        for (const [r3, c3] of neighbours(r2, c2)) {
          if (r3 === row && c3 === col) continue;
          const word = grid[row][col] + grid[r2][c2] + grid[r3][c3];
          if (!WORD_SET.has(word)) return [[row, col], [r2, c2], [r3, c3]];
        }
      }
    }
  }
  return null;
}
