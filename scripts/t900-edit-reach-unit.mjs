/**
 * t900 — the EDIT-REACH seat: the t899 cure's blast radius, measured and
 * guarded. The t897 prescription named the disease's remaining seats ("the
 * ~37 absolute-path engine-state writers") and the t900 guidance made the
 * migration a first-class item. This seat pins the migration's SPINE:
 *
 *   A. the migrated eight ride the father — each imports editEngineState
 *      (t294/t295/t623/t624/t625/t626 craft spans, the t119 seed, the
 *      t987 cleanup);
 *   B. the OLD shapes are DEAD at those seats — the `raw.runs ? {...raw,
 *      runs} : runs` whole-file write and the t119/t987 whole-write spans
 *      no longer exist in source;
 *   C. the restore-by-design writes STILL STAND — the suites' snapshot
 *      restore (t294's doctrine) is exempt, and the seat names it so an
 *      over-eager sweep cannot "cure" the rollback into a no-op;
 *   D. the reach is MONOTONIC — the count of scripts importing the father
 *      only grows (pinned as a floor, the long tail's migration rides the
 *      next windows);
 *   E. the merge SHAPE the suites now share is exercised FOR REAL on a
 *      CF_ROOT fixture: a set-intent write preserves the foreign key the
 *      "engine" landed mid-span (the disease's exact scenario, cured).
 */
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, readdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";

let pass = 0, fail = 0;
const ok = (name, cond, detail = "") => {
  if (cond) { pass++; console.log(`  ok  (${name}) ${detail}`); }
  else { fail++; console.log(`  FAIL (${name}) ${detail}`); }
};
const src = (f) => readFileSync(new URL(`./${f}`, import.meta.url), "utf8");

// A. the migrated eight import the father
const migrated = [
  "t294-resume-forget.mjs",
  "t295-resume-panorama.mjs",
  "t623-stop-receipt-live-fire.mjs",
  "t624-stop-teardown-live-fire.mjs",
  "t625-accounting-backfill-live-fire.mjs",
  "t626-outputs-ledger-live-fire.mjs",
  "t119-e2e.mjs",
  "t987-idle-job-mint.mjs",
];
ok("a", migrated.every((f) => src(f).includes('from "./t348-lib.mjs"')),
  "the migrated eight import editEngineState (the ONE father)");

// B. the old shapes are dead
const oldRunsWrap = /raw\.runs \? \{ \.\.\.raw, runs \} : runs/;
ok("b1", migrated.filter((f) => oldRunsWrap.test(src(f))).length === 0,
  "the `.runs` wrapper whole-write is dead at every migrated craft seat");
ok("b2", !/writeFileSync\(ENGINE_STATE, JSON\.stringify\(state/.test(src("t119-e2e.mjs")),
  "the t119 seed no longer writes the file wholesale");
ok("b3", !/fs\.writeFileSync\(tmp/.test(src("t987-idle-job-mint.mjs")),
  "the t987 cleanup no longer tmp+mv writes the file wholesale");

// C. the restore-by-design writes still stand (exempt, named)
ok("c1", /writeFileSync\(STATE_FILE, snap0\)/.test(src("t623-stop-receipt-live-fire.mjs")),
  "the t623 pre-suite restore still stands (rollback by contract, not by neglect)");
ok("c2", /snapshot|snap0|restore/i.test(src("t294-resume-forget.mjs").slice(0, 3000)),
  "the t294 snapshot/craft/restore doctrine is still named in its header");

// D. the reach is monotonic (a floor, the tail rides the next windows)
const reach = readdirSync(new URL("./", import.meta.url))
  .filter((f) => f.endsWith(".mjs") && src(f).includes('editEngineState } from "./t348-lib.mjs"')
    || f.endsWith(".mjs") && src(f).includes('editEngineState, readEngineState } from "./t348-lib.mjs"'));
const REACH_FLOOR = 10;
ok("d", reach.length >= REACH_FLOOR,
  `the reach: ${reach.length} scripts ride the father (floor ${REACH_FLOOR}) — monotonic`);

// E. the shared merge shape, exercised for real on a CF_ROOT fixture
// THE LOADING LAW (learned the hard way, the seat's own first ride): ROOT
// is pinned at the father's MODULE LOAD — CF_ROOT must be set BEFORE the
// dynamic import, or the fixture write hits the LIVING ledger (the seat
// author's own fossil, cured by the prune on demand — the cure works).
const tmp = mkdtempSync(path.join(os.tmpdir(), "t900-reach-"));
mkdirSync(path.join(tmp, "data"), { recursive: true });
const seeded = {
  "job-mine": { status: "running", progress: 10 },
  "job-foreign": { status: "completed", progress: 100 },
};
writeFileSync(path.join(tmp, "data", "engine-state.json"), JSON.stringify(seeded, null, 2));
process.env.CF_ROOT = tmp;
const { editEngineState: editAt } = await import("./t348-lib.mjs");
// the helper shape the six craft suites now share (set-intent merge)
const runs = { "job-mine": { status: "running", progress: 42 } };
const fresh = editAt((st) => {
  for (const [k, v] of Object.entries(runs)) st[k] = v;
});
const onDisk = JSON.parse(readFileSync(path.join(tmp, "data", "engine-state.json"), "utf8"));
ok("e1", fresh["job-mine"].progress === 42 && onDisk["job-mine"].progress === 42,
  "the merge shape writes the suite's own intent (42 lands at the FIXTURE root)");
ok("e2", onDisk["job-foreign"]?.status === "completed",
  "the foreign record the engine landed mid-span SURVIVES (the disease cured)");
delete process.env.CF_ROOT;
rmSync(tmp, { recursive: true, force: true });
// the real-ledger leg rides a RAW file read, not the father — the ESM
// module cache would hand back the SAME instance whose ROOT was pinned
// at the fixture (an instrument that answers from the wrong file is
// worse than an instrument that fails — the t899 law, learned twice).
const realLedger = JSON.parse(
  readFileSync(new URL("../data/engine-state.json", import.meta.url), "utf8"));
ok("e3", realLedger["job-foreign"] === undefined && Object.keys(realLedger).length > 0,
  `the real ledger was never touched (${Object.keys(realLedger).length} records, no fixture key)`);

console.log(`t900-edit-reach-unit: ${pass}/${pass + fail} green`);
process.exit(fail === 0 ? 0 : 1);
