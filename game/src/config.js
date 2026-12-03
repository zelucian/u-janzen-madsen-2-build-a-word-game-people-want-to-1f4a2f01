// WORDLOOM — every tuning number and colour in one place.
// A round is one 3-minute weave on a 6x6 loom of letters.

export const GRID = 6;

/** Seconds of play in one round. */
export const ROUND_SECONDS = 180;

/** Threads are lives: a word that is not in the book frays one. */
export const THREADS = 5;

/** Points for a woven word, by its length (index 0 unused). */
export const WORD_POINTS = [0, 0, 0, 10, 20, 35, 55, 80, 110];

/** Every 3 woven words in a row raise the multiplier, up to x5. */
export const COMBO_STEP = 3;
export const COMBO_MAX = 5;

/** Bonus points for completing one loom pattern. */
export const PATTERN_BONUS = 50;

/** How many loom patterns each round asks the player to complete. */
export const PATTERNS_PER_ROUND = 3;

/** Weighted letter bag: one draw per tile, vowels kept common. */
export const LETTER_BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUU' +
  'DDDDGGGGBBCCMMPPFFHHVVWWYYKJXQZ';

/** Minimum vowels on a fresh loom, so words are always findable. */
export const MIN_VOWELS = 12;

/** A woven word must be at least this long. */
export const MIN_WORD = 3;

/** Longest word the loom ever tries to weave. */
export const MAX_WORD = 8;

export const PALETTE = {
  backdrop: '#171224',
  panel: '#221b33',
  panelEdge: '#3a2f55',
  tile: '#2e2547',
  tileEdge: '#4a3d6e',
  tileHot: '#f2c94c',
  tileHotInk: '#241a05',
  text: '#f5efe2',
  muted: '#b3a8cc',
  gold: '#f2c94c',
  teal: '#4fc3a1',
  rose: '#e57373',
  violet: '#9b7ede',
  amber: '#f2a65a',
  danger: '#ef5350',
  good: '#81c784',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordloom.best';
