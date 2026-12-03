// Boot and the one loop: input is read every frame, the round clock advances in real
// time, and the renderer paints what is there. The game moves between three screens:
// title, play and end of round.
//
// ?seed=N fixes the loom and the round's patterns. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createAudio } from './audio.js';
import { createGame, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './game.js';
import {
  ACTION_CLEAR,
  ACTION_PAUSE,
  ACTION_START,
  ACTION_SUBMIT,
  ACTION_UNDO,
  createInput,
} from './input.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const els = {
  grid: document.getElementById('grid'),
  screenTitle: document.getElementById('screen-title'),
  screenPlay: document.getElementById('screen-play'),
  screenEnd: document.getElementById('screen-end'),
  hudScore: document.getElementById('hud-score'),
  hudCombo: document.getElementById('hud-combo'),
  hudTime: document.getElementById('hud-time'),
  hudThreads: document.getElementById('hud-threads'),
  currentWord: document.getElementById('current-word'),
  btnSubmit: document.getElementById('btn-submit'),
  btnClear: document.getElementById('btn-clear'),
  message: document.getElementById('message'),
  pauseBanner: document.getElementById('pause-banner'),
  btnPause: document.getElementById('btn-pause'),
  btnResume: document.getElementById('btn-resume'),
  patterns: document.getElementById('patterns'),
  patternCount: document.getElementById('pattern-count'),
  tapestry: document.getElementById('tapestry'),
  foundList: document.getElementById('found-list'),
  foundCount: document.getElementById('found-count'),
  titlePatterns: document.getElementById('title-patterns'),
  titleBest: document.getElementById('title-best'),
  btnStart: document.getElementById('btn-start'),
  endTitle: document.getElementById('end-title'),
  endSub: document.getElementById('end-sub'),
  endTapestry: document.getElementById('end-tapestry'),
  endScore: document.getElementById('end-score'),
  endWords: document.getElementById('end-words'),
  endBestWord: document.getElementById('end-best-word'),
  endPatterns: document.getElementById('end-patterns'),
  endBest: document.getElementById('end-best'),
  btnAgain: document.getElementById('btn-again'),
  btnTitle: document.getElementById('btn-title'),
  status: document.getElementById('status'),
};

const game = createGame(createRandom(seed));
const audio = createAudio();
const renderer = createRenderer(game, els);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  const best = scene.screen === SCREEN_END ? Math.max(readBest(), game.state.score) : readBest();
  let painted = 0;
  function paint() {
    renderer.draw(best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(game, els, audio);
  let best = readBest();
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    els.status.textContent = message;
  }

  function startGame() {
    game.startRound();
    announce('Playing. Three minutes, five threads, three loom patterns.');
  }

  function endGame() {
    if (game.state.score > best) {
      best = game.state.score;
      saveBest(best);
    }
    audio.end();
    announce(`Round over. Score ${game.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const { state } = game;
    if (actions & ACTION_START && (state.screen === SCREEN_TITLE || state.screen === SCREEN_END)) {
      startGame();
      return;
    }
    if (state.screen !== SCREEN_PLAY) return;
    if (actions & ACTION_PAUSE) {
      game.togglePause();
      return;
    }
    if (state.paused) return;
    const wordsBefore = state.wordsWoven;
    const patternsBefore = state.patterns.filter((p) => p.done).length;
    const threadsBefore = state.threads;
    if (actions & ACTION_SUBMIT) game.submitWord();
    else if (actions & ACTION_UNDO) game.undoLast();
    else if (actions & ACTION_CLEAR) game.clearPath();
    if (state.wordsWoven > wordsBefore) {
      if (state.patterns.filter((p) => p.done).length > patternsBefore) audio.pattern();
      else audio.weave();
    } else if (state.threads < threadsBefore) audio.fray();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    handleActions();
    const wasPlaying = game.state.screen === SCREEN_PLAY;
    game.tick(dt);
    if (wasPlaying && game.state.screen === SCREEN_END) endGame();
    renderer.draw(best);
  }

  // Leaving the tab pauses a running round rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state.screen === SCREEN_PLAY && !game.state.paused) {
      game.togglePause();
      announce('Paused.');
    }
  });

  announce('Wordloom. Tap letters that touch to weave a word, then submit it.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
