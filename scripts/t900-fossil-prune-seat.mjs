/**
 * t900 — the fossil-prune's census seat (the guidance's "one parametrized"
 * shape): the prune's three faces, each asserted where it lives.
 *
 *   (a) the FIXTURE leg  — a temp CF_ROOT world (2 live ids in a temp db,
 *       3 records in the temp ledger, 1 fossil) proves the prune's TEETH:
 *       3 → 2 records, remaining fossils 0, exit 0;
 *   (b) the IDEMPOTENCE leg — the same fixture re-run: "nothing to prune",
 *       exit 0 — the prune never invents work;
 *   (c) the LIVE leg — the real repo (CF_ROOT unset): the world t899
 *       hardened (engine-state:15, all alive) answers "nothing to prune"
 *       and exits 0 — the census's audit face; if the world grew a fossil,
 *       this seat REDs honestly (and the prune, run by hand, cures it).
 *
 * The auditor's own law: the fixture legs never touch the living ledger —
 * the hammer's test swing never hits the real nail (t900's CF_ROOT cure
 * in the prune itself).
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, mkdtempSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import os from "node:os";
import path from "node:path";

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PRUNE = path.join(REPO, "scripts", "t899-fossil-prune.mjs");

let pass = 0, fail = 0;
const ok = (name, cond, detail = "") => {
  if (cond) { pass++; console.log(`  ok  (${name}) ${detail}`); }
  else { fail++; console.log(`  FAIL (${name}) ${detail}`); }
};

// ── the fixture world: a temp root with its own db + ledger ──
const tmp = mkdtempSync(path.join(os.tmpdir(), "t900-prune-seat-"));
mkdirSync(path.join(tmp, "db"), { recursive: true });
mkdirSync(path.join(tmp, "data"), { recursive: true });
const dbPath = path.join(tmp, "db", "cryoflow.db");
const db = new DatabaseSync(dbPath);
db.exec("CREATE TABLE Job (id TEXT PRIMARY KEY, type TEXT)");
db.prepare("INSERT INTO Job (id) VALUES (?)").run("job-live-1");
db.prepare("INSERT INTO Job (id) VALUES (?)").run("job-live-2");
db.close();
const state = {
  "job-live-1": { status: "completed" },
  "job-live-2": { status: "completed" },
  "job-fossil-dead": { status: "completed" },
};
writeFileSync(path.join(tmp, "data", "engine-state.json"), JSON.stringify(state, null, 2));

const run = (env) => spawnSync("node", [PRUNE], {
  cwd: REPO,
  env: { ...process.env, ...env },
  encoding: "utf8",
});

// (a) the fixture leg — the teeth
const first = run({ CF_ROOT: tmp });
ok("a", first.status === 0
  && /3 → 2 records/.test(first.stdout)
  && /remaining fossils: 0/.test(first.stdout)
  && /1 fossils/.test(first.stdout),
  `the fixture prune: exit ${first.status}, "${(first.stdout.match(/fossil-prune: \d+ → \d+ records · remaining fossils: \d+/) ?? ["?"])[0]}"`);
ok("a2", /only the deletion intent|state holds 3 records \(2 live · 1 fossils\)/.test(first.stdout),
  `the fixture verdict names the census: "${(first.stdout.match(/db holds \d+ jobs · state holds \d+ records \(\d+ live · \d+ fossils\)/) ?? ["?"])[0]}"`);

// (b) the idempotence leg — no invented work
const second = run({ CF_ROOT: tmp });
ok("b", second.status === 0 && /nothing to prune/.test(second.stdout),
  `the re-run invents nothing: exit ${second.status}, "nothing to prune" spoken`);

// (c) the live leg — the audit face (alive-only since t899)
const live = run({});
ok("c", live.status === 0 && /nothing to prune/.test(live.stdout),
  `the living ledger is alive-only: exit ${live.status}, "nothing to prune" spoken`);

rmSync(tmp, { recursive: true, force: true });
console.log(`t900-fossil-prune-seat: ${pass}/${pass + fail} green`);
process.exit(fail === 0 ? 0 : 1);
