// WORDLOOM — the hand-in (Node 22, standard library only).
//
// The game is this directory's game/ folder: plain static files a desktop browser loads
// offline (game/index.html and its ES modules, no library and no network request). This
// program copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the
// others refuse an entry the scorer would refuse (more than 4 screenshots or one over
// 256 KiB; more than 993 files in game/ or 48 MiB of game files, in all, or a path under
// game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list what a local run can still check
  // (screenshot files and their sizes) and then its own words, and exit 1. The grader
  // keeps a run's output from you, so a local run (above) is where you read this.
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}

/**
 * A short local report for a refused dossier: what the game/ tree and the screenshots
 * break against their caps, then buildDossier's own words (it names the first refusal
 * it met). This runs only on a local run, where the report can still be read.
 */
function refusalReport(dir: string, err: Error): string {
  const lines: string[] = ['main.ts: no dossier.json written: buildDossier refuses this entry:'];
  const gameDir = join(dir, 'game');
  let entries = 0;
  let totalBytes = 0;
  let indexBytes = -1;
  const stack = [''];
  try {
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const name of readdirSync(rel === '' ? gameDir : join(gameDir, rel))) {
        const path = rel === '' ? name : `${rel}/${name}`;
        const stat = lstatSync(join(gameDir, path));
        entries += 1;
        if (stat.isDirectory()) stack.push(path);
        else if (stat.isFile()) {
          totalBytes += stat.size;
          if (path === 'index.html') indexBytes = stat.size;
        }
      }
    }
  } catch {
    lines.push('  dossier: game/ cannot be read');
  }
  if (indexBytes === -1) lines.push('  dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  else if (indexBytes > 1048576) lines.push(`  dossier cap: game/index.html is ${indexBytes.toLocaleString('en-US')} bytes (max 1,048,576)`);
  if (entries > 993) lines.push(`  dossier cap: game/ has ${entries.toLocaleString('en-US')} files and directories (max 993)`);
  if (totalBytes > 50331648) lines.push(`  dossier cap: game/'s files come to ${totalBytes.toLocaleString('en-US')} bytes (max 50,331,648)`);
  const shotsDir = join(dir, 'screenshots');
  try {
    for (const name of readdirSync(shotsDir).sort()) {
      const path = join(shotsDir, name);
      if (!lstatSync(path).isFile()) continue;
      const bytes = lstatSync(path).size;
      if (bytes > 262144) lines.push(`  dossier cap: screenshots/${name} is ${bytes.toLocaleString('en-US')} bytes (max 262,144)`);
    }
  } catch {
    lines.push('  dossier: screenshots/ cannot be read');
  }
  lines.push(`(buildDossier stopped at the first it met: ${err.message})`);
  return lines.join('\n');
}
