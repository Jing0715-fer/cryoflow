/**
 * t899 — the fossil prune through the merge-write cure's own delete intent
 * (the t897 prescription's second half: "the fossil prune rides the same
 * cure's restore"). The准绳 is the LIVING database: an engine-state record
 * whose job id is not in the Job table is a fossil of a recycled world
 * (the inspector's "No on-disk outputs" face, t896 BUG #1) — the run door
 * can never open for it again. The prune deletes exactly those keys via
 * editEngineState, so the write carries ONLY the deletion intent: any
 * record the engine lands mid-span survives (the t899 cure's own law).
 *
 * Idempotent: re-running on a pruned world deletes nothing and reports so.
 */
import { DatabaseSync } from "node:sqlite";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { editEngineState } from "./t348-lib.mjs";

const REPO = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
// CF_ROOT (the t348 law): the fixture leg seats the prune against a temp
// root — the hammer's test swing never hits the real nail; unset → the
// living repo, byte-identical behavior (t900).
const ROOT = process.env.CF_ROOT ?? REPO;
const dbPath = `${ROOT}/db/cryoflow.db`;
const statePath = `${ROOT}/data/engine-state.json`;

if (!existsSync(dbPath)) {
  console.error(`fossil-prune: no living db at ${dbPath} — refusing (the准绳 is the db)`);
  process.exit(1);
}

const db = new DatabaseSync(dbPath, { readOnly: true });
const ids = new Set(db.prepare("SELECT id FROM Job").all().map((r) => r.id));
db.close();

const before = Object.keys(JSON.parse(readFileSync(statePath, "utf8")));
const fossils = before.filter((k) => !ids.has(k));
const liveCount = before.length - fossils.length;
console.log(`fossil-prune: db holds ${ids.size} jobs · state holds ${before.length} records (${liveCount} live · ${fossils.length} fossils)`);

if (fossils.length === 0) {
  console.log("fossil-prune: nothing to prune — the ledger is already alive-only");
  process.exit(0);
}

editEngineState((st) => {
  for (const k of fossils) delete st[k];
});

const after = JSON.parse(readFileSync(statePath, "utf8"));
const afterKeys = Object.keys(after);
const remainingFossils = afterKeys.filter((k) => !ids.has(k));
console.log(`fossil-prune: ${before.length} → ${afterKeys.length} records · remaining fossils: ${remainingFossils.length}`);
process.exit(remainingFossils.length === 0 ? 0 : 1);
