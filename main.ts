// main.ts — hands the Emberfall Vale entry in: copies game/ and screenshots/ to
// the output directory and writes dossier.json with buildDossier.

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname);
const OUT = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

function copyTree(src: string, dst: string): void {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src)) {
    const from = join(src, name);
    const to = join(dst, name);
    if (statSync(from).isDirectory()) copyTree(from, to);
    else if (statSync(from).isFile()) cpSync(from, to);
  }
}

function main(): void {
  const gameDir = join(ROOT, 'game');
  const shotsDir = join(ROOT, 'screenshots');
  if (!existsSync(gameDir)) throw new Error('game/ is missing from the repository');
  if (!existsSync(shotsDir)) throw new Error('screenshots/ is missing from the repository');
  mkdirSync(OUT, { recursive: true });

  // The dossier is built from the entry directory itself, so it describes
  // exactly the game/ and screenshots/ that are copied below.
  const dossier = buildDossier(ROOT, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 256 * 1024 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });

  copyTree(gameDir, join(OUT, 'game'));
  copyTree(shotsDir, join(OUT, 'screenshots'));
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  console.log(`wrote ${OUT}: game/ + screenshots/ + dossier.json (${dossier.length} bytes)`);
}

main();
