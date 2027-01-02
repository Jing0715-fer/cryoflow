/**
 * t899 — the merge-write primitive's unit (BUG #3's cure, t897-named).
 *
 * The disease (t897, reproduced live): an external writer's read→mutate→write
 * span held a STALE whole-file map and wrote it back, burying the records the
 * engine landed mid-span (the census clobber: 30→15 mid-ride).
 *
 * The cure (editEngineState, t348-lib): the caller's intent is computed as a
 * per-top-level-key diff, then re-applied onto a FRESH read at write time —
 * untouched keys keep the world's mid-span writes.
 *
 * The test imports the lib with CF_ROOT pointed at a temp data dir, so the
 * real engine ledger is never touched (the lane doctrine: an auditor never
 * writes the world it audits). The external mid-span writer is simulated
 * INSIDE the mutate callback — the span's middle.
 */
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

let pass = 0;
let fail = 0;
const ok = (cond, label) => {
  if (cond) { pass++; console.log(`  ok: ${label}`); }
  else { fail++; console.log(`  FAIL: ${label}`); }
};

const tmp = mkdtempSync(path.join(os.tmpdir(), "t899-merge-write-"));
mkdirSync(path.join(tmp, "data"), { recursive: true });
process.env.CF_ROOT = tmp;

// import AFTER the env pin (the lib resolves ROOT at module scope)
const { editEngineState, readEngineState } = await import("./t348-lib.mjs");

const statePath = path.join(tmp, "data", "engine-state.json");
const seed = {
  "job-a": { id: "job-a", type: "import", status: "completed", outputs: ["a.star"] },
  "job-b": { id: "job-b", type: "extract", status: "running", outputs: [] },
};
writeFileSync(statePath, JSON.stringify(seed, null, 2));

// --- 1. THE DISEASE'S FACE, CURSED: a mid-span world write survives ---
{
  const externalWriter = () => {
    // the engine lands job-c WHILE the caller's span runs
    const cur = JSON.parse(readFileSync(statePath, "utf8"));
    cur["job-c"] = { id: "job-c", type: "ctffind", status: "completed", outputs: ["c.star"] };
    writeFileSync(statePath, JSON.stringify(cur, null, 2));
  };
  const ret = editEngineState((st) => {
    st["job-a"].status = "failed"; // the caller's whole intent
    externalWriter();
  });
  const after = readEngineState();
  ok(after["job-a"]?.status === "failed", "the caller's intent lands (job-a failed)");
  ok(!!after["job-c"], "the mid-span world write SURVIVES (job-c not buried) — the cure");
  ok(after["job-b"]?.status === "running", "the untouched neighbor keeps its world value (job-b)");
  ok(ret["job-c"]?.id === "job-c", "the return carries the world's key too");
}

// --- 2. the naive shape's exact disease, as a witness (would have erased job-c) ---
{
  // simulate the OLD primitive inline to prove the test detects the disease
  const cur = JSON.parse(readFileSync(statePath, "utf8"));
  const externalWriter = () => {
    const live = JSON.parse(readFileSync(statePath, "utf8"));
    live["job-d"] = { id: "job-d", type: "autoppick", status: "completed", outputs: [] };
    writeFileSync(statePath, JSON.stringify(live, null, 2));
  };
  const stale = JSON.parse(JSON.stringify(cur));
  stale["job-a"].status = "completed";
  externalWriter(); // lands job-d after the stale read
  writeFileSync(statePath, JSON.stringify(stale, null, 2)); // the old write
  const after = readEngineState();
  ok(!after["job-d"], "WITNESS: the old shape buries job-d (the disease is real)");
  // restore through the cure for the next leg
  editEngineState((st) => { st["job-a"].status = "failed"; });
}

// --- 3. deletion intent + a mid-span arrival ---
{
  editEngineState((st) => {
    delete st["job-b"];
    const cur = JSON.parse(readFileSync(statePath, "utf8"));
    cur["job-e"] = { id: "job-e", type: "select2d", status: "completed", outputs: [] };
    writeFileSync(statePath, JSON.stringify(cur, null, 2));
  });
  const after = readEngineState();
  ok(!after["job-b"], "the deletion intent lands (job-b gone)");
  ok(!!after["job-e"], "the mid-span arrival survives the deletion span (job-e)");
  ok(!!after["job-a"], "the far neighbor untouched (job-a)");
}

// --- 4. nested in-place mutation surfaces through its owning key ---
{
  editEngineState((st) => {
    st["job-a"].outputs.push("extra.star"); // no top-level set — pure nested
  });
  const after = readEngineState();
  ok(after["job-a"]?.outputs?.includes("extra.star"), "the nested mutation lands (owning key diffed)");
}

// --- 5. a no-op span still lets the world write ---
{
  editEngineState(() => { /* the caller touches nothing */ });
  const after = readEngineState();
  ok(Object.keys(after).sort().join(",") === "job-a,job-c,job-e", "the roster is exactly the surviving three (a,c,e)");
  ok(after["job-a"]?.outputs?.includes("extra.star"), "a no-op span erases nothing");
}

console.log(`\nt899-merge-write-unit: ${pass} pass · ${fail} fail`);
rmSync(tmp, { recursive: true, force: true });
process.exit(fail === 0 ? 0 : 1);
