/**
 * restore-demo-records.mjs — rebuild missing engine-state records from the
 * DB + disk using the engine's OWN collectOutputs (zero guessing).
 *
 * Provenance (t305 window): the t304 debugging probes' racy read-modify-write
 * clobbered data/engine-state.json and wiped the 19 demo run records; the DB
 * rows (the roster's statuses/results) and the whole data/relion/ tree
 * survived, so every record is reconstructible — workdir from the engine's
 * <type>_<id8> layout, outputs from collectOutputs, result from the DB row.
 *
 * Usage: bun scripts/restore-demo-records.mjs [--dry]
 */
import { existsSync, readFileSync, writeFileSync, statSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
// t733 jiti codemod — Node ≥24 ESM no longer resolves extensionless
// imports; jiti (in-tree) loads the REAL lib for live-fire, with the
// project's @/ alias wired so lib-internal @/ imports resolve too.
// In-place (not hoisted): the probe's own execution order is law.
import { createJiti } from "jiti";
import * as __path from "node:path";
const __jiti = createJiti(import.meta.url, {
  alias: { "@": __path.resolve(import.meta.dirname, "..", "src") },
});
const { DATA_DIR } = await __jiti.import("../src/lib/paths.ts");
const { collectOutputs } = await __jiti.import("../src/lib/relion/engine.ts");

const STATE_FILE = path.join(DATA_DIR, "engine-state.json");
const RELION_DIR = path.join(DATA_DIR, "relion");
const DRY = process.argv.includes("--dry");

const db = new PrismaClient();
const stateRaw = JSON.parse(readFileSync(STATE_FILE, "utf8"));
const runs = stateRaw.runs ?? stateRaw;
const hadWrapper = "runs" in stateRaw;

const jobs = await db.job.findMany({
  orderBy: { createdAt: "asc" },
  select: { id: true, type: true, status: true, name: true, projectId: true, startedAt: true, duration: true, result: true },
});

const restored = [];
const skipped = [];
const addedRecords = {}; // t905 — the records this run rebuilds, for the primitive's one-key intents
for (const job of jobs) {
  if (runs[job.id]) continue; // record alive — never touched
  const workdir = path.join(RELION_DIR, job.projectId, `${job.type}_${job.id.slice(-8)}`);
  if (!existsSync(workdir)) {
    skipped.push(`${job.name}: no workdir on disk (${workdir})`);
    continue;
  }
  const collected = collectOutputs(job.type, workdir);
  const terminal = job.status === "completed" || job.status === "failed";
  const startedAt = job.startedAt ?? new Date(statSync(workdir).mtime);
  runs[job.id] = {
    jobId: job.id,
    projectId: job.projectId,
    type: job.type,
    pid: null,
    cmd: `(restored) demo record rebuilt from disk after the t304-window state clobber — outputs via the engine's own collectOutputs`,
    workdir,
    logFile: path.join(workdir, "run.out"),
    errFile: path.join(workdir, "run.err"),
    startedAt: new Date(startedAt).toISOString(),
    duration: job.duration ?? 5000,
    outputs: collected.outputs,
    done: terminal,
    exitCode: job.status === "failed" ? 1 : terminal ? 0 : null,
    result: job.result ?? collected.result,
  };
  addedRecords[job.id] = runs[job.id];
  restored.push(`${job.name} [${job.type}] → ${Object.keys(collected.outputs).length} output(s)`);
}

console.log(`records before: ${Object.keys(runs).length - restored.length}, restored: ${restored.length}, skipped: ${skipped.length}`);
for (const r of restored) console.log("  +", r);
for (const s of skipped) console.log("  -", s);

if (!DRY) {
  // t905 — the reach batch five: the rebuild lands through the merge-write
  // primitive (one-key intents, if-absent guarded), never the whole-file
  // rewrite — the t305 window's own racy read-modify-write was the disease
  // this tool was born to cure, and its write must not re-infect the ledger
  // it heals. The {runs} wrapper is the t305-era tolerance — this world
  // speaks the bare map; the tool refuses the wrapper loudly (named drift)
  // rather than guessing at its lane. The t184 B5b verse: the primitive
  // speaks <root>/data lanes only — anything else refuses too.
  if (hadWrapper) {
    console.error("  REFUSED: the ledger carries the {runs} wrapper (the t305-era shape) — the primitive speaks the bare map; restore the bare world first");
    process.exit(1);
  }
  if (path.basename(DATA_DIR) !== "data") {
    console.error(`  REFUSED: the primitive speaks <root>/data lanes only (DATA_DIR=${DATA_DIR})`);
    process.exit(1);
  }
  process.env.CF_ROOT = path.dirname(DATA_DIR);
  const { editEngineState } = await import("./t348-lib.mjs");
  editEngineState((st) => {
    for (const [id, rec] of Object.entries(addedRecords)) {
      if (!st[id]) st[id] = rec; // if-absent: a record the engine landed meanwhile is never stomped
    }
  });
  console.log("state file written (merge-write primitive)");
} else {
  console.log("(dry — nothing written)");
}
await db.$disconnect();
