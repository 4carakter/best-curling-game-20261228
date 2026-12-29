// Serut Es — Tropical Curling Club, an original curling game for the make.fun
// Best Curling Game bounty. Top-down sheet with the house, both teams' stones,
// sweepers and a frosty brush trail, end / hammer / score HUD, mouse and
// keyboard delivery with curl, granite collisions, hog-line and back-line
// rules, a skip AI calling draws, guards, freezes, peels and takeouts, and
// procedural WebAudio (ice rumble, clack, brush swish).
//
// Hand-in program (Node 22, standard library only): copies this directory's
// game/ and screenshots/ to /output and writes /output/dossier.json with the
// vendored make.fun library, under the scorer's caps. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the
// rest refuse an entry the scorer would refuse (over 4 screenshots or one
// over 256 KiB, over 993 game entries, over 48 MiB of game files, a game
// path over 1000 bytes), so a local run fails here instead of at grading.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(here, name);
  if (!existsSync(from)) throw new Error(`${name}/ is missing beside main.ts`);
  cpSync(from, join(out, name), { recursive: true });
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}

mkdirSync(out, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots')).length;
  console.log(`Serut Es handed in: ${countFiles(join(out, 'game'))} game files, ` +
    `${shots} screenshots, dossier ${statSync(join(out, 'dossier.json')).size} bytes`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message}`);
  process.exitCode = 1;
}
