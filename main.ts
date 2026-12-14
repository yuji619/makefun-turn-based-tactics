// Thornbanner Tactics entry program.
//
// What ships is the static game under game/ (offline, no build step) plus
// four screenshots. Running this file stages both folders into the output
// directory and asks the vendored make.fun helper to summarise them into
// dossier.json for the judges.
//
// Local trial:  MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it with: node serve.ts   (then open the printed localhost address)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const rootDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Limits the scorer applies to this contest, mirrored here so a local run
// fails the same way the graded run would.
const limits: DossierCaps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function stageFolder(name: string): void {
  const from = join(rootDir, name);
  const to = join(outputDir, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
stageFolder('game');
stageFolder('screenshots');

try {
  const dossier = buildDossier(outputDir, limits);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Thornbanner Tactics: dossier.json (${dossier.length} bytes) -> ${outputDir}`);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`Thornbanner Tactics: dossier refused: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
