// Terraced Hillside Farm — entry program (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json with the vendored make.fun library, as the kit asks.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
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
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps, so a local run refuses exactly what the scorer would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written');
} catch (err) {
  if (err instanceof DossierError) {
    // buildDossier stops at its first refusal; check the caps ourselves too
    // so a local run names every broken cap at once, not just the first.
    const extra = capViolations(out);
    console.error(
      ['main.ts: no dossier.json written:', `  buildDossier: ${err.message}`, ...extra.map((line) => `  ${line}`)].join('\n'),
    );
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// The gate's caps on screenshots/ and game/, checked locally so the maker
// sees every violation in one run: at most 4 screenshots of 256 KiB each,
// game/ at most 993 entries and 48 MiB, every game/ path at most 1000 bytes.
function capViolations(outDir) {
  const found = [];
  const shotsDir = join(outDir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length > 4) found.push(`screenshots: ${shots.length} files (max 4)`);
    for (const name of shots) {
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > 262144) found.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
    }
  }
  const gameDir = join(outDir, 'game');
  let entries = 0;
  let total = 0;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop();
    for (const entry of readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > 1000) found.push(`game/${path} is over 1000 bytes of path`);
      const st = lstatSync(join(gameDir, path));
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) total += st.size;
      else found.push(`game/${path} is not a plain file`);
    }
  }
  if (entries > 993) found.push(`game/ has ${entries} entries (max 993)`);
  if (total > 50331648) found.push(`game/ files total ${total} bytes (max 50331648)`);
  return found;
}
