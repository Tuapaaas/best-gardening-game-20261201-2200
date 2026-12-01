// Sunpatch Hollow — a make.fun gardening-game entry (Node 22, standard library only).
// The program hands the game in: it copies game/ and screenshots/ from beside this
// file into the output directory (MAKEFUN_OUTPUT_DIR, or /output in the grader) and
// writes /output/dossier.json with buildDossier from the vendored make.fun library.
// Run it locally with: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It is deterministic: two runs write the same bytes.
//
// The hand-in path is kept deliberately lean for the grader sandbox: files are
// copied one by one with copyFileSync (no mode/timestamp preservation, which is
// slow on a read-only /bot mount), the dossier is built once and written once,
// and nothing is walked, hashed or re-read that the dossier does not need.

import { closeSync, copyFileSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const entryRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Stage the hand-in: the whole static game, then the screenshots beside it.
// A plain per-file copy: fast on a cold or read-only mount, and it never touches
// a symlink or special file (game/ and screenshots/ hold plain files only).
mkdirSync(outputDir, { recursive: true });
copyTreeSync(join(entryRoot, 'game'), join(outputDir, 'game'));
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(entryRoot, 'screenshots'))) {
  copyTreeSync(join(entryRoot, 'screenshots'), join(outputDir, 'screenshots'));
}

// The caps the sealed scorer enforces (see the kit's RULES.txt): the dossier text
// budget, at most four screenshots of 256 KiB, and the game tree's size limits.
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, dossierCaps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(handInRefusalSummary(outputDir, err));
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// ---- a fast per-file tree copy (no cpSync mode/timestamp work) ----

/**
 * Copy every regular file under `src` to the matching path under `dest`,
 * creating directories as needed. Symlinks and special files are skipped,
 * never followed: the hand-in holds plain files only.
 */
function copyTreeSync(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  const stack: Array<[string, string]> = [[src, dest]];
  while (stack.length > 0) {
    const [fromDir, toDir] = stack.pop()!;
    for (const item of readdirSync(fromDir, { withFileTypes: true })) {
      const from = join(fromDir, item.name);
      const to = join(toDir, item.name);
      if (item.isDirectory()) {
        mkdirSync(to, { recursive: true });
        stack.push([from, to]);
      } else if (item.isFile()) {
        copyFileSync(from, to);
      }
      // Anything else (a symlink, a socket, a device) is skipped.
    }
  }
}

// ---- hand-in refusals: a short human-readable summary when the dossier is refused ----

/** True when `path` exists and is a directory. */
function isPlainDirectory(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Every obvious reason buildDossier would refuse this hand-in, one line each:
 * a missing game/ or screenshots/ folder, too many files, or a screenshot that
 * is not a PNG/JPEG or is over the size cap. buildDossier itself stops at the
 * first refusal; this lists them all so a local run shows the whole picture.
 */
function handInRefusalSummary(outDir: string, err: Error): string {
  const reasons: string[] = [];
  const gameDir = join(outDir, 'game');
  if (!isPlainDirectory(gameDir)) {
    reasons.push('dossier: game/ is missing or not a directory (the static game, index.html at its root)');
  } else {
    let entries = 0;
    const stack = [gameDir];
    while (stack.length > 0) {
      const dir = stack.pop()!;
      for (const item of readdirSync(dir, { withFileTypes: true })) {
        entries += 1;
        if (item.isDirectory()) stack.push(join(dir, item.name));
        else if (!item.isFile()) reasons.push(`dossier: game/${item.name} is a link or special file (game/ holds plain files only)`);
      }
    }
    if (entries > 993) reasons.push(`dossier cap: game/ has ${entries} files and directories (max 993)`);
  }
  const shotsDir = join(outDir, 'screenshots');
  if (!isPlainDirectory(shotsDir)) {
    reasons.push('dossier: screenshots/ is missing or not a directory (it holds the game screenshots)');
  } else {
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) reasons.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > 4) reasons.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const shotPath = join(shotsDir, name);
      const size = lstatSync(shotPath).size;
      if (size > 262144) reasons.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
      const head = Buffer.alloc(8);
      const fd = openSync(shotPath, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngHead);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) reasons.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  if (reasons.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${reasons.length} reason${reasons.length === 1 ? '' : 's'}):`,
    ...reasons.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
