#!/usr/bin/env node
// t901 — the wholesale-writer scan: which scripts still write
// data/engine-state.json WHOLE (writeFileSync at a site that touches the
// state map) without riding the father (editEngineState)?
// The father: scripts/t348-lib.mjs editEngineState — the intent-diff
// fresh-read re-apply primitive (t899). The t900 reach migrated eight; the
// t901 guidance item 2 names the mint/witness family as the next batch.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = "/home/z/my-project";
const dir = join(ROOT, "scripts");
const files = readdirSync(dir).filter((f) => f.endsWith(".mjs"));

const riders = [];
const wholesale = [];
const mixed = [];

for (const f of files) {
  const p = join(dir, f);
  const src = readFileSync(p, "utf8");
  const touchesState = /engine-state\.json/.test(src);
  if (!touchesState) continue;
  const ridesFather = /editEngineState/.test(src);
  const writesState = /writeFileSync\(([^,]*STATE[^,]*|[^,]*stateFile[^,]*|[^,]*ENGINE_STATE[^,]*)/.test(src) ||
    /STATE_FILE/.test(src) && /writeFileSync/.test(src);
  if (ridesFather) riders.push(f);
  else if (writesState) wholesale.push(f);
  else mixed.push(f);
}

console.log(`riders (${riders.length}):`, riders.sort().join(", "));
console.log(`\nWHOLESALE non-rider candidates (${wholesale.length}):`);
console.log(wholesale.sort().join("\n"));
console.log(`\nmentions state but no whole-write / father (${mixed.length}):`);
console.log(mixed.sort().join(", "));
