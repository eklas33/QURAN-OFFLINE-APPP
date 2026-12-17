// Validates the audio catalog against actual files on disk.
// Run: node scripts/validate-audio.mjs
// Stubs minimal browser globals so audio-catalog.js can be imported in Node.
const fakeDocument = { querySelector: () => null, querySelectorAll: () => [] };
if (!globalThis.document) globalThis.document = fakeDocument;
if (!globalThis.window) globalThis.window = { location: { origin: "http://localhost" } };

import { readdirSync } from "node:fs";
import { BUNDLES, bundleTracks, NAV_SURAH_NUMBERS } from "../js/audio-catalog.js";

const dir = "assets/audio";
const onDisk = new Set(readdirSync(dir).filter((f) => f.endsWith(".mp3")));

let failures = 0;
const check = (label, cond) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}`);
  if (!cond) failures++;
};

console.log(`On-disk audio files: ${onDisk.size}`);
console.log(`Catalog bundles: ${Object.keys(BUNDLES).length}`);
console.log(`Nav entries (flat): ${NAV_SURAH_NUMBERS.length}`);
console.log("");

// 1. Every catalog track exists on disk
const catalogFiles = new Set();
for (const id of Object.keys(BUNDLES)) {
  for (const t of bundleTracks(id)) {
    const filename = t.src.split("/").pop();
    catalogFiles.add(filename);
    check(`file exists: ${filename}`, onDisk.has(filename));
  }
}

// 2. Every on-disk mp3 is referenced by the catalog (no orphans)
console.log("\n-- on-disk files not referenced by catalog --");
const orphaned = [...onDisk].filter((f) => !catalogFiles.has(f));
if (orphaned.length === 0) {
  check("no orphaned audio files", true);
} else {
  check(`no orphaned audio files (${orphaned.length} orphaned)`, false);
  orphaned.forEach((f) => console.log(`  orphaned: ${f}`));
}

// 3. Nav entries resolve to valid bundles
console.log("\n-- nav entries resolve --");
let navMissing = 0;
for (const id of NAV_SURAH_NUMBERS) {
  const tracks = bundleTracks(String(id));
  if (!tracks.length) navMissing++;
}
check(`all ${NAV_SURAH_NUMBERS.length} nav entries resolve to tracks`, navMissing === 0);

// 4. Duplicate filenames across catalog
console.log("\n-- duplicate filename detection --");
const counts = {};
for (const f of catalogFiles) counts[f] = (counts[f] || 0) + 1;
const dupes = Object.entries(counts).filter(([, c]) => c > 1);
check("no duplicate catalog filenames", dupes.length === 0);
dupes.slice(0, 20).forEach(([f, c]) => console.log(`  duplicate: ${f} x${c}`));

// 5. Files referenced by catalog that are NOT on disk (redundant with #1 but explicit)
console.log("\n-- catalog files missing on disk --");
const missing = [...catalogFiles].filter((f) => !onDisk.has(f));
check("all catalog files exist on disk", missing.length === 0);
missing.forEach((f) => console.log(`  missing: ${f}`));

// 6. Surah 60 should have no audio (it's unavailable); everything else present
console.log("\n-- expected 60 (unavailable) --");
check("sura 60.mp3 is NOT in catalog", !catalogFiles.has("sura 60.mp3"));

console.log("\n== SUMMARY ==");
console.log(failures === 0 ? "AUDIO VALIDATION PASSED" : `AUDIO VALIDATION FAILED (${failures} issue(s))`);
process.exit(failures === 0 ? 0 : 1);
