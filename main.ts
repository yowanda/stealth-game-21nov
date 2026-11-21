// main.ts — entrypoint for The Quiet Ledger (best-stealth-game-20261121-1759).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with buildDossier from
// vendor/makefun-game.ts. Standard library only; deterministic; no network.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
import { cp, mkdir, readdir, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";

async function copyTreeSorted(src: string, dest: string): Promise<void> {
  await mkdir(dest, { recursive: true });
  const entries = await readdir(src, { withFileTypes: true });
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyTreeSorted(from, to);
    } else if (entry.isFile()) {
      await cp(from, to);
    }
  }
}

const gameDir = join(REPO_ROOT, "game");
const shotsDir = join(REPO_ROOT, "screenshots");

await mkdir(OUTPUT_DIR, { recursive: true });
await copyTreeSorted(gameDir, join(OUTPUT_DIR, "game"));
await copyTreeSorted(shotsDir, join(OUTPUT_DIR, "screenshots"));

// The dossier is built from the files as they now sit in the output dir,
// so it is byte for byte the dossier the gate rebuilds from /output.
// buildDossier returns the dossier bytes (a Uint8Array); write them as-is
// so dossier.json is byte for byte what the gate rebuilds from /output.
const dossier = await buildDossier(OUTPUT_DIR, { text_max_bytes: 163840 });
await writeFile(
  join(OUTPUT_DIR, "dossier.json"),
  typeof dossier === "string" ? dossier : (dossier as Uint8Array)
);

console.log(`Wrote ${OUTPUT_DIR}/game, ${OUTPUT_DIR}/screenshots and ${OUTPUT_DIR}/dossier.json`);
