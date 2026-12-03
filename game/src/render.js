// WORDLOOM — paints the state onto the page. The loom grid is built once as buttons;
// every draw only updates letters, classes and text, so a round never rebuilds the DOM.

import { GRID, THREADS } from './config.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './game.js';
import { wordAtPath } from './grid.js';

function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function createRenderer(game, els) {
  const tiles = [];
  for (let row = 0; row < GRID; row += 1) {
    for (let col = 0; col < GRID; col += 1) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.row = String(row);
      tile.dataset.col = String(col);
      tile.setAttribute('aria-label', `loom tile row ${row + 1} column ${col + 1}`);
      const letter = document.createElement('span');
      letter.className = 'letter';
      const order = document.createElement('span');
      order.className = 'order';
      tile.append(letter, order);
      els.grid.append(tile);
      tiles.push(tile);
    }
  }

  function drawGrid() {
    const { state } = game;
    const inPath = new Map(state.path.map(([r, c], i) => [r * GRID + c, i + 1]));
    const demo = state.screen === SCREEN_TITLE && state.demoPath !== null
      ? new Set(state.demoPath.map(([r, c]) => r * GRID + c))
      : null;
    for (let row = 0; row < GRID; row += 1) {
      for (let col = 0; col < GRID; col += 1) {
        const tile = tiles[row * GRID + col];
        const key = row * GRID + col;
        tile.querySelector('.letter').textContent = state.grid[row][col];
        const order = tile.querySelector('.order');
        const step = inPath.get(key);
        order.textContent = step === undefined ? '' : String(step);
        tile.classList.toggle('in-path', step !== undefined);
        tile.classList.toggle('last', step === state.path.length && state.path.length > 0);
        tile.classList.toggle('demo', demo !== null && demo.has(key));
        tile.disabled = state.screen !== SCREEN_PLAY;
      }
    }
  }

  function drawHud() {
    const { state } = game;
    els.hudScore.textContent = String(state.score);
    const mult = state.combo >= 3 ? `x${Math.min(5, 1 + Math.floor(state.combo / 3))}` : 'x1';
    els.hudCombo.textContent = state.combo > 0 ? `COMBO ${state.combo} · ${mult}` : 'COMBO —';
    els.hudCombo.classList.toggle('hot', state.combo >= 3);
    els.hudTime.textContent = formatTime(state.timeLeft);
    els.hudTime.classList.toggle('low', state.timeLeft <= 30 && state.screen === SCREEN_PLAY);
    els.hudThreads.textContent = '●'.repeat(state.threads) + '○'.repeat(THREADS - state.threads);
    els.hudThreads.classList.toggle('low', state.threads <= 2);
    els.hudThreads.title = `${state.threads} of ${THREADS} threads left`;
  }

  function drawTray() {
    const { state } = game;
    const word = wordAtPath(state.grid, state.path);
    els.currentWord.textContent = word === '' ? '— tap letters that touch —' : word;
    els.currentWord.classList.toggle('empty', word === '');
    els.btnSubmit.disabled = state.path.length === 0 || state.screen !== SCREEN_PLAY || state.paused;
    els.btnClear.disabled = state.path.length === 0;
    els.message.textContent = state.message;
    els.message.className = `message ${state.messageKind}`;
    els.pauseBanner.hidden = !state.paused;
  }

  function drawPatterns() {
    const { state } = game;
    els.patterns.innerHTML = '';
    for (const pattern of state.patterns) {
      const card = document.createElement('div');
      card.className = `pattern${pattern.done ? ' done' : ''}`;
      card.style.setProperty('--thread', pattern.color);
      const mark = document.createElement('span');
      mark.className = 'pattern-mark';
      mark.textContent = pattern.done ? '✓' : '○';
      const text = document.createElement('span');
      text.className = 'pattern-label';
      text.textContent = pattern.label;
      const by = document.createElement('span');
      by.className = 'pattern-by';
      by.textContent = pattern.done ? `woven with ${pattern.doneBy}` : 'not yet woven';
      card.append(mark, text, by);
      els.patterns.append(card);
    }
    const done = state.patterns.filter((p) => p.done).length;
    els.patternCount.textContent = `${done}/${state.patterns.length} patterns woven`;
  }

  function drawTapestry(into, rows, pending) {
    into.innerHTML = '';
    for (const row of rows) {
      const band = document.createElement('div');
      band.className = 'tapestry-row';
      band.style.setProperty('--thread', row.color);
      const label = document.createElement('span');
      label.textContent = row.label;
      const by = document.createElement('span');
      by.className = 'tapestry-by';
      by.textContent = `— ${row.by}`;
      band.append(label, by);
      into.append(band);
    }
    for (let index = rows.length; index < pending; index += 1) {
      const band = document.createElement('div');
      band.className = 'tapestry-row empty';
      band.textContent = '· · · a pattern not yet woven · · ·';
      into.append(band);
    }
  }

  function drawFound() {
    const { state } = game;
    els.foundCount.textContent = `${state.wordsWoven} word${state.wordsWoven === 1 ? '' : 's'} woven`;
    els.foundList.innerHTML = '';
    if (state.foundWords.length === 0) {
      const none = document.createElement('li');
      none.className = 'found-none';
      none.textContent = 'No words yet — your woven words land here.';
      els.foundList.append(none);
      return;
    }
    for (const word of state.foundWords.slice(0, 12)) {
      const item = document.createElement('li');
      item.className = 'found-word';
      item.textContent = word;
      els.foundList.append(item);
    }
  }

  function drawTitle(best) {
    els.titleBest.textContent = best > 0 ? `Best score: ${best}` : 'First weave — set the best score!';
    els.titlePatterns.innerHTML = '';
    for (const pattern of game.state.patterns) {
      const item = document.createElement('li');
      item.style.setProperty('--thread', pattern.color);
      item.textContent = pattern.label;
      els.titlePatterns.append(item);
    }
  }

  function drawEnd(best) {
    const { state } = game;
    els.endTitle.textContent = state.endReason === 'threads'
      ? 'THE THREAD RAN OUT'
      : 'TIME — THE LOOM RESTS';
    els.endSub.textContent = state.endReason === 'threads'
      ? 'Five frayed words ended the round. The tapestry keeps what you wove.'
      : 'Three minutes of weaving, done. Here is what the loom holds.';
    drawTapestry(els.endTapestry, state.wovenRows, state.patterns.length);
    els.endScore.textContent = String(state.score);
    els.endWords.textContent = String(state.wordsWoven);
    els.endBestWord.textContent = state.bestWord === '' ? '—' : state.bestWord;
    const done = state.patterns.filter((p) => p.done).length;
    els.endPatterns.textContent = `${done} of ${state.patterns.length}`;
    els.endBest.textContent = `Best score: ${best}`;
  }

  return {
    /** Paint the whole page from the current state. `best` is the stored best score. */
    draw(best) {
      const { state } = game;
      // The play screen is the base layer and is always visible: the title and end
      // screens are overlays above it, so the loom shows through behind them.
      els.screenTitle.hidden = state.screen !== SCREEN_TITLE;
      els.screenEnd.hidden = state.screen !== SCREEN_END;
      drawGrid();
      drawHud();
      if (state.screen === SCREEN_PLAY) {
        drawTray();
        drawPatterns();
        drawTapestry(els.tapestry, state.wovenRows, state.patterns.length);
        drawFound();
      } else if (state.screen === SCREEN_TITLE) {
        drawTitle(best);
      } else if (state.screen === SCREEN_END) {
        drawEnd(best);
      }
    },
  };
}
