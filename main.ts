// SKYBOUND GRAND PRIX — entrypoint make.fun best-kart-racer-game-20261222-1600.
// Menyalin game statis offline, shots.json, dan screenshots dari folder entry ini
// ke direktori output grader, lalu menulis dossier.json dengan library vendor
// resmi kit (buildDossier) persis pola starter, agar dossier yang dihasilkan
// byte-for-byte sama dengan yang dibangun ulang gate dari library yang sama.
// Di luar grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

// Root entry selalu dari lokasi file ini, tidak pernah dari cwd grader.
const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Salin persis aset yang dinilai juri: halaman game + modulnya, daftar shot,
// dan empat screenshot JPEG. shots.json tinggal di root output (bukan di
// screenshots/, yang hanya boleh berisi gambar menurut buildDossier).
mkdirSync(out, { recursive: true });
mkdirSync(join(out, 'game', 'src'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'game', 'index.html'), join(out, 'game', 'index.html'));
cpSync(join(here, 'game', 'src', 'game.js'), join(out, 'game', 'src', 'game.js'));
if (existsSync(join(here, 'shots.json'))) {
  cpSync(join(here, 'shots.json'), join(out, 'shots.json'));
}
for (const name of readdirSync(join(here, 'screenshots')).sort()) {
  if (name.endsWith('.jpg')) {
    cpSync(join(here, 'screenshots', name), join(out, 'screenshots', name));
  }
}

// Caps scorer persis pola starter kit: hanya text_max_bytes yang membentuk
// byte dossier; sisanya menolak entry yang memang akan ditolak scorer
// (maks 4 screenshot, tiap screenshot maks 256 KiB, game/ maks 993 entri
// dan 48 MiB, path di bawah game/ maks 1000 byte).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));

// Longgarkan izin output secara rekursif agar grader (pengguna lain) bisa
// membacanya: direktori 0755, file 0644. Kegagalan chmod tidak menggagalkan
// run — output yang sudah tertulis tetap sah.
function relax(path: string): void {
  try {
    const st = statSync(path);
    if (st.isDirectory()) {
      try { chmodSync(path, 0o755); } catch { /* abaikan */ }
      for (const name of readdirSync(path)) relax(join(path, name));
    } else {
      try { chmodSync(path, 0o644); } catch { /* abaikan */ }
    }
  } catch { /* abaikan: entri hilang di tengah jalan bukan kegagalan */ }
}
relax(out);

process.exit(0);
