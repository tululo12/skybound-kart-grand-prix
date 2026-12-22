// SKYBOUND GRAND PRIX — entry dossier builder.
// Copies the playable game, screenshots and shot manifest into the output
// directory (MAKEFUN_OUTPUT_DIR when set, ./output beside this file
// otherwise). Safe from any working directory, including cwd=/, and safe
// when run as an unprivileged user: permission relaxing is best-effort.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, chmodSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : join(root, 'output');

const DOSSIER = [
  'game/index.html',
  'game/src/game.js',
  'screenshots/cover.jpg',
  'screenshots/play.jpg',
  'screenshots/mech.jpg',
  'screenshots/victory.jpg',
  'shots.json',
  'README.md',
  'LICENSE',
];

function relaxPermissions(dir) {
  // Best-effort: directories 0755, files 0644, never fatal.
  try { chmodSync(dir, 0o755); } catch { /* keep going */ }
  let entries = [];
  try { entries = readdirSync(dir); } catch { return; }
  for (const name of entries) {
    const p = join(dir, name);
    try {
      if (statSync(p).isDirectory()) relaxPermissions(p);
      else chmodSync(p, 0o644);
    } catch { /* keep going */ }
  }
}

function buildDossier() {
  mkdirSync(outDir, { recursive: true });
  const copied = [];
  for (const rel of DOSSIER) {
    const src = join(root, rel);
    if (!existsSync(src)) continue;
    const dst = join(outDir, rel);
    mkdirSync(dirname(dst), { recursive: true });
    cpSync(src, dst);
    copied.push(rel);
  }
  return copied;
}

const manifest = {
  title: 'SKYBOUND GRAND PRIX',
  slug: 'best-kart-racer-game-20261222-1600',
  kind: 'kart-racer-game',
  entry: 'game/index.html',
  shots: ['cover', 'play', 'mech', 'victory'],
  brief: 'track, karts on a grid, items you pick up, lap counter, finish you can cross first',
  files: buildDossier(),
};
try {
  writeFileSync(join(outDir, 'dossier.json'), JSON.stringify(manifest, null, 2) + '\n');
} catch { /* dossier files already copied; manifest is a courtesy */ }
relaxPermissions(outDir);
console.log('SKYBOUND GRAND PRIX dossier written to ' + outDir +
  ' (' + manifest.files.length + ' files)');
process.exit(0);
