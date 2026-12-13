// Tidebreak Deeps v2 - rebuilt with a real recorded opencode session
// Tidebreak Deeps — make.fun entry hand-in program (Node 22).
// Copies the game (game/) and its real screenshots (screenshots/) into the output
// directory and writes dossier.json with the kit's vendored library, so the judge
// gets the contact sheet plus an outline of the game's source.
// Locally: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   (the grader uses /output)

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Gate caps (from the kit's RULES.txt): a screenshot at most 256 KiB, 4 at most;
// game/ at most 993 entries and 48 MiB; a dossier at most 160 KiB of source text.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log('tidebreak-deeps: dossier.json written,', Buffer.byteLength(dossier), 'bytes');
} catch (err) {
  console.error('tidebreak-deeps: buildDossier refused this entry:', err.message);
  process.exitCode = 1;
}
