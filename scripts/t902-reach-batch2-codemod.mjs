#!/usr/bin/env node
/**
 * t902 — reach batch two codemod: the seven remaining naive writeStateRuns
 * carriers (the t3xx sbatch family + t540 + diag-t626-leg) migrate to the
 * t899 merge-write father (editEngineState in t348-lib.mjs). Mechanical:
 *   1. import the father (after the last import line),
 *   2. swap the helper's whole-file write body for the set-intent merge.
 * The restore-by-design writes (bare writeFileSync(STATE…, snap0)) are
 * EXEMPT and untouched — rollback by contract, not neglect (the reach
 * seat's c-law).
 * Prints one line per seat; exits non-zero if any seat drifted from the
 * expected shape (the codemod refuses to guess).
 */
import { readFileSync, writeFileSync } from "node:fs";

const SEATS = [
  "t299-slurm-sacct.mjs",
  "t304-sbatch-dependency.mjs",
  "t306-sbatch-array.mjs",
  "t307-sbatch-array-extract-pick.mjs",
  "t308-array-downstream.mjs",
  "t540-race-gate-live-fire.mjs",
  "diag-t626-leg.mjs",
];

const OLD_BODY = `const writeStateRuns = (runs) => {
  const raw = JSON.parse(readFileSync(STATE_FILE, "utf8"));
  const next = raw.runs ? { ...raw, runs } : runs;
  writeFileSync(STATE_FILE, JSON.stringify(next, null, 2));
};`;

const NEW_BODY = `const writeStateRuns = (runs) => {
  // t902 reach migration: the whole-file write became the merge-write
  // cure's own set intent — the fresh-read re-apply preserves any record
  // another writer lands mid-span (the t899 primitive at the seat).
  editEngineState((st) => {
    for (const [k, v] of Object.entries(runs)) st[k] = v;
  });
};`;

const OLD_BODY_ONELINE = `const writeStateRuns = (runs) => {
  const raw = JSON.parse(readFileSync(STATE_FILE, "utf8"));
  writeFileSync(STATE_FILE, JSON.stringify(raw.runs ? { ...raw, runs } : runs, null, 2));
};`;

let bad = 0;
for (const f of SEATS) {
  const p = new URL(`./${f}`, import.meta.url);
  let s = readFileSync(p, "utf8");
  if (s.includes("editEngineState")) {
    console.log(`${f}: ALREADY migrated, skipped`);
    continue;
  }
  if (!s.includes(OLD_BODY) && !s.includes(OLD_BODY_ONELINE)) {
    console.log(`${f}: SHAPE DRIFT — neither known naive body found, NOT touched`);
    bad++;
    continue;
  }
  const body = s.includes(OLD_BODY) ? OLD_BODY : OLD_BODY_ONELINE;
  s = s.replace(body, NEW_BODY);
  // import line: after the LAST top-level import
  const lines = s.split("\n");
  let lastImport = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^import /.test(lines[i])) lastImport = i;
  }
  if (lastImport < 0) {
    console.log(`${f}: NO import block found, NOT touched`);
    bad++;
    continue;
  }
  lines.splice(lastImport + 1, 0, 'import { editEngineState } from "./t348-lib.mjs";');
  s = lines.join("\n");
  writeFileSync(p, s);
  console.log(`${f}: migrated (import + set-intent body)`);
}
if (bad) {
  console.log(`\nverdict: ${bad} seat(s) drifted — inspect by hand`);
  process.exitCode = 1;
} else {
  console.log("\nverdict: batch two migrated clean");
}
