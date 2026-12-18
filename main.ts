// Duel Senja — submission entrypoint (Node 22, standard library only).
//
// The playable game is the static site under game/ (index.html plus ES
// modules; no build step, no network). This program hands the entry in:
// it copies game/ and screenshots/ from beside this file into the output
// directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and
// writes dossier.json there using buildDossier from the vendored
// make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output is a pure function of the repository, so two runs over the
// same commit write identical bytes.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the kit's scorer limits. The text cap shapes the dossier;
// the rest let this program refuse early, with a readable reason, rather
// than hand in an entry the scorer would reject anyway.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function collectProblems(): string[] {
  const problems: string[] = [];
  const gameDir = join(here, 'game');
  const shotsDir = join(here, 'screenshots');

  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing');
  }
  if (existsSync(gameDir)) {
    let fileCount = 0;
    let totalBytes = 0;
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) walk(path);
        else if (entry.isFile()) {
          fileCount += 1;
          totalBytes += lstatSync(path).size;
        } else {
          problems.push(`game/${path.slice(gameDir.length + 1)} is not a plain file`);
        }
      }
    };
    walk(gameDir);
    if (fileCount > caps.game_max_files) {
      problems.push(`game/ holds ${fileCount} files (limit ${caps.game_max_files})`);
    }
    if (totalBytes > caps.game_max_bytes) {
      problems.push(`game/ is ${totalBytes} bytes (limit ${caps.game_max_bytes})`);
    }
  }

  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const names = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
    if (names.length === 0) problems.push('screenshots/ holds no image');
    if (names.length > caps.screenshots.max) {
      problems.push(`screenshots/ holds ${names.length} images (limit ${caps.screenshots.max})`);
    }
    for (const name of names) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > caps.screenshots.max_bytes) {
        problems.push(`screenshots/${name} is ${size} bytes (limit ${caps.screenshots.max_bytes})`);
      }
    }
  }
  return problems;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

const problems = collectProblems();
if (problems.length > 0) {
  console.error(`main.ts: this entry is not submittable (${problems.length} problem${problems.length === 1 ? '' : 's'}):`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
    console.log(`Duel Senja: game/, screenshots/ and dossier.json written to ${outDir}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: dossier.json not written: ${err.message}`);
    process.exitCode = 1;
  }
}
