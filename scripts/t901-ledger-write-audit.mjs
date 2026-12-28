#!/usr/bin/env node
// t901 — the LEDGER-WRITE AUDIT: every script that touches
// data/engine-state.json, classified by WHAT ITS WRITES MEAN.
//
// The t901 window's lesson: the first scan (wholesale-scan) flagged by
// CO-OCCURRENCE (a writeFileSync + the string "engine-state.json" in the
// same file) and the witnesses came back false-positive — their
// writeFileSync targets their OWN session file (data/t934-*.json), the
// ledger is only READ. An instrument that answers from the wrong
// pattern is worse than one that fails (the t899 law, third verse).
// This classifier reads the actual WRITE SITE and resolves its target:
//
//   rider      — imports editEngineState (the father); intent-merge writes
//   ledger-ws  — writes the LEDGER wholesale (read→mutate→whole-write);
//                the migration project's true queue
//   restore-ws — writes the ledger wholesale FROM SCRATCH or as a
//                rollback (restore-by-design — exempt, named, never cured)
//   reader     — touches the ledger but never writes it
//   session-ws — writes its own session file beside the ledger (harmless)
//
// The father: scripts/t348-lib.mjs editEngineState (t899) — the
// intent-diff re-applied on a fresh read, now landing via tmp+renameSync.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.env.CF_ROOT ?? "/home/z/my-project";
const dir = join(ROOT, "scripts");
const files = readdirSync(dir).filter((f) => f.endsWith(".mjs"));

// the restore-by-design rolls, named so no sweep cures them (the t900
// exemption law; the walks' write-and-dissolve shape included)
const RESTORE_BY_DESIGN = new Set([
  "world-snapshot.mjs",          // the snapshot restore (wipe + rebuild)
  "t623-stop-receipt-live-fire.mjs", // the pre-suite snap0 rollback
  "t989-rounds-face-walk.mjs",   // the write-and-dissolve walk (backup→mutate→restore)
  "t990-archived-face-walk.mjs", // the write-and-dissolve walk (backup→mutate→restore)
  "t119-e2e.mjs",                // rides the father now, but its seed shape is restore-by-contract
  "t299-diag-sync.mjs",          // the t902 reclassification: its ONLY ledger write is the
                                 // finally's `writeFileSync(STATE, snap0)` rollback (the
                                 // walk's mutation is owned and restored) — a co-occurrence
                                 // verdict, not a read site (the audit's own founding lesson,
                                 // second verse: resolve the WRITE SITE, not the file's words)
  "t402b-select-intermediate.mjs", // the t905 reclassification: a WORLD-BUILDER seeder — its
                                 // state is built from `let state = {}` (never read-modify-write
                                 // of a live ledger), so the whole-write IS the world's birth;
                                 // the same contract class as world-snapshot's own restore
]);

const verdicts = { rider: [], "ledger-ws": [], "restore-ws": [], reader: [], "session-ws": [] };

for (const f of files) {
  const src = readFileSync(join(dir, f), "utf8");
  if (!/engine-state\.json/.test(src)) continue;
  const ridesFather = /editEngineState/.test(src);

  // find every writeFileSync whose first argument mentions a state-ish
  // identifier, then resolve whether that identifier holds the LEDGER path
  // or a session file path (the witnesses' data/tNNN-*.json shape).
  // resolve each write-site identifier to its definition ANYWHERE in the
  // file (chains like BASE = ROOT+"/x" then STATE_FILE = BASE + "/y"
  // resolve transitively — a one-hop regex misses those and answers from
  // the wrong file, the t899 law's instrument verse).
  const writeSites = [...src.matchAll(/writeFileSync\(\s*([A-Za-z_$][\w$.]*)/g)].map((m) => m[1]);
  const ledgerIdents = new Set();
  const defOf = (id) => {
    // the word boundary is the instrument's honesty: without it, STATE's
    // definition search swallows ENGINE_STATE = (the ledger path) and the
    // verdict answers from the wrong file (the t899 law, fourth verse)
    const re = new RegExp("(^|[^\\w$])" + id.replace(/\$/g, "\\$") + "\\s*=\\s*([^;\\n]+)", "g");
    let m, rhs = "";
    while ((m = re.exec(src)) !== null) rhs += " | " + m[2];
    return rhs;
  };
  const directLedgerWrite = /writeFileSync\(\s*`[^`]*engine-state\.json`/.test(src) ||
    /writeFileSync\(\s*["'][^"']*engine-state\.json["']/.test(src);
  for (const id of writeSites) {
    let cur = id.replace(/^\.\.\./, "");
    for (let hop = 0; hop < 4 && cur; hop++) {
      const rhs = defOf(cur);
      if (/engine-state\.json/.test(rhs)) { ledgerIdents.add(id.replace(/^\.\.\./, "")); break; }
      // follow the chain one hop: RHS is a single bare identifier
      const next = rhs.match(/^\s*\|\s*([A-Za-z_$][\w$]*)\s*(?:\|\s*)?$/);
      if (!next || next[1] === cur) break;
      cur = next[1];
    }
  }
  const ledgerWriteViaIdent = writeSites.some((id) => ledgerIdents.has(id.replace(/^\.\.\./, "")));
  const sessionStateWrite = writeSites.some((id) => /^STATE$/.test(id)) && !ledgerIdents.has("STATE") && !directLedgerWrite;

  let v;
  if (ridesFather) v = "rider";
  else if (RESTORE_BY_DESIGN.has(f)) v = "restore-ws";
  else if (directLedgerWrite || ledgerWriteViaIdent) v = "ledger-ws";
  else if (sessionStateWrite) v = "session-ws";
  else v = "reader";
  if (process.env.CF_AUDIT_DEBUG === "1" && f === "t934-stop-face-witness.mjs") {
    console.error("DEBUG", f, JSON.stringify({
      writeSites, directLedgerWrite,
      ledgerIdents: [...ledgerIdents],
      ledgerWriteViaIdent, sessionStateWrite, chosen: v,
    }));
  }
  verdicts[v].push(f);
}

for (const k of Object.keys(verdicts)) verdicts[k].sort();
console.log(`riders (${verdicts.rider.length}): ${verdicts.rider.join(", ")}`);
console.log(`\nLEDGER wholesale — the migration queue (${verdicts["ledger-ws"].length}):`);
console.log(verdicts["ledger-ws"].join("\n"));
console.log(`\nrestore-by-design, exempt & named (${verdicts["restore-ws"].length}): ${verdicts["restore-ws"].join(", ")}`);
console.log(`session-file writers, harmless (${verdicts["session-ws"].length}): ${verdicts["session-ws"].join(", ")}`);
console.log(`readers only (${verdicts.reader.length}): ${verdicts.reader.join(", ")}`);
const queue = verdicts["ledger-ws"].length;
console.log(`\nverdict: the migration queue holds ${queue} true wholesale-ledger writers`);
process.exit(0);
