// PriceHound — Black Friday deal finder entry (Node 22, standard library only).
//
// The site lives in app/ beside this file: plain static files (HTML, CSS and
// classic scripts, no build step, no network loads) that any static server
// can serve with app/ at its root. This program is the hand-in: it copies
// app/ and screenshots/ into the output directory and writes dossier.json
// there, using the vendored make.fun dossier library. The library must stay
// untouched — the scorer rebuilds the dossier with its own copy and compares
// the two byte for byte.
//
// Run it outside the grader with MAKEFUN_OUTPUT_DIR standing in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It writes the same bytes on every run: the copy is a plain recursive copy
// and buildDossier reads the same files in the same order, so the two runs
// the grader performs match.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Fresh output tree: app/ first, then the screenshots beside it.
mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, "app"), join(outDir, "app"), { recursive: true });

const shotsDir = join(outDir, "screenshots");
mkdirSync(shotsDir, { recursive: true });
const repoShots = join(repoRoot, "screenshots");
if (existsSync(repoShots)) {
  cpSync(repoShots, shotsDir, { recursive: true });
}

// The dossier is the judge's view of the entry: the screenshots, the first
// load's files and bytes, and the site's source. Caps match the scorer's
// gate (at most 4 screenshots of 256 KiB, app/ at most 993 entries / 16 MiB).
writeFileSync(
  join(outDir, "dossier.json"),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
