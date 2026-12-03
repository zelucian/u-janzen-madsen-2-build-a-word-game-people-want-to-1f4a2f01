# WORDLOOM — weave words, finish the patterns
[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zelucian/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zelucian/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An original word game: a 6×6 loom of letters. Tap letters that touch (diagonals count)
to spell a word, then weave it — the woven letters leave the loom and fresh ones drop
in, so the board never sits still. Each 3-minute round sets 3 loom patterns to complete
(a word with TH, a 7+ letter word, a word ending in ING…); a word that fits a pattern
weaves a coloured row into your tapestry and pays +50. A word the book doesn’t hold
frays a thread — you have 5. Weave words in a row to raise the combo multiplier up to ×5.

## How to play

- **Weave** — click tiles that touch to spell a word, then **WEAVE IT** (or press Enter).
  Click the last tile again to undo it; **Backspace** undoes one tile, **C** clears the word.
- **Keyboard** — arrow keys move over the loom, **Space** weaves the tile, **Enter** submits, **P** pauses.
- **Score** — longer words pay more (3 letters 10 … 8 letters 110), multiplied by your combo.
  Every pattern woven pays +50 and adds a row to your tapestry.
- **Lose** — the round ends when the 3 minutes run out or all 5 threads fray.

## Layout

- `main.ts` — the hand-in: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored library.
- `game/index.html` + `game/css/style.css` — the page and its loom-and-tapestry look.
- `game/src/config.js` — every tuning number (loom size, round length, scoring, palette).
- `game/src/words.js` — the word book (common English words, hand-picked) and the loom patterns.
- `game/src/grid.js` — the loom: letters, adjacency, weaving words out, finding words on it.
- `game/src/game.js` — the rules: score, combo, threads, timer, patterns, round end.
- `game/src/render.js` — paints the state onto the page.
- `game/src/input.js` — mouse and keyboard controls.
- `game/src/audio.js` — synthesized WebAudio blips (no audio files).
- `game/src/random.js` — seeded randomness, so a seed always deals the same loom.
- `game/src/shots.js` — the deterministic autopilot scenes behind the screenshots.
- `vendor/makefun-game.ts` — the kit's dossier library, byte-identical.

Play it locally with `node serve.ts`, then open the printed URL. Take the screenshots with the scenes in `shots.json`.

<sub>Entered on [make.fun](https://make.fun/?ref=182mp9cr&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
