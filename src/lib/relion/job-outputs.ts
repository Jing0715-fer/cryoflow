/**
 * CryoFlow — one job's on-disk PRODUCTS (SERVER ONLY, no "use client").
 *
 * t515 — the outputs route's assembly lifts VERBATIM into ONE well (the
 * t511 doctrine: twins fork, imports don't). What the walk produces is
 * order-sensitive — the remote manifest join lands AFTER the local walk
 * and the summary's capped star re-reads close over the JOINED list — so
 * the assembly lives here whole, and both readers (the inspector's
 * outputs card via the route, the agent's face via the tool) drink the
 * same cup in the same order.
 *
 * The caller owns the job row (the route resolves it via
 * findEffectiveJob, the tool scopes it to its project) and passes the
 * essence in: { id, type, status } — the type drives the key numbers,
 * the status picks the honest no-record voice. Result shapes are
 * status-tagged for the presenter's four honest branches: "ok" (the
 * walk spoke), "no-run" (never dispatched), "missing-record" (completed
 * but the record is gone — re-run), and "missing-dir" (dispatched, the
 * directory is gone).
 */

import { closeSync, openSync, readFileSync, readSync, statSync } from "fs";
import path from "path";
import { getRun } from "@/lib/relion/engine";
import {
  classify,
  joinRemotePage,
  KIND_ORDER,
  naturalCompare,
  walkWorkdir,
  type OutputFile,
} from "@/lib/relion/outputs-list";
import { readRemoteManifest, describeListingNote } from "@/lib/remote/remote-files";
import { parseRunWarnings, summarizeOutputs, type OutputSummary } from "@/lib/relion/output-summary";
import { readMrcHeader } from "@/lib/mrc"; // t908 — the injected address-book entries speak the same header facts the walk speaks

/** Input file paths consumed by the run (parsed from the recorded argv). */
const INPUT_FLAGS = ["--i", "--ref", "--mask", "--f", "--coord_list", "--part_star"];

function inputFilesFromCmd(cmd: string): { flag: string; path: string }[] {
  const tokens = cmd.split(/\s+/);
  const out: { flag: string; path: string }[] = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    if (INPUT_FLAGS.includes(tokens[i])) {
      const p = tokens[i + 1];
      if (p && !p.startsWith("-")) out.push({ flag: tokens[i], path: p });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* t330 — key numbers + run warnings                                   */
/* ------------------------------------------------------------------ */

/** Read cap for the summary's star re-reads: the walk's 2 MB budget is a
 *  DISPLAY budget (row chips); the summary's counts (particles!) must
 *  survive the multi-MB particle stars real datasets write. 64 MB covers
 *  ~500k particles with room; beyond that the count is honestly absent. */
const SUMMARY_STAR_CAP = 64 * 1024 * 1024;

function readStarFileCapped(abs: string): string | null {
  try {
    const st = statSync(abs);
    if (!st.isFile() || st.size === 0 || st.size > SUMMARY_STAR_CAP) return null;
    return readFileSync(abs, "utf8");
  } catch {
    return null;
  }
}

/** run.out tail (≤1 MB) — the warnings card's source of truth. A partial
 *  tail can only miss EARLlier warnings, never invent one. */
function readRunOutTail(workdir: string): string | null {
  try {
    const p = path.join(workdir, "run.out");
    const st = statSync(p);
    if (!st.isFile() || st.size === 0) return null;
    const CAP = 1024 * 1024;
    if (st.size <= CAP) return readFileSync(p, "utf8");
    const fd = openSync(p, "r");
    try {
      const buf = Buffer.alloc(CAP);
      const n = readSync(fd, buf, 0, CAP, st.size - CAP);
      return buf.toString("utf8", 0, n);
    } finally {
      closeSync(fd);
    }
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* The one well                                                        */
/* ------------------------------------------------------------------ */

export interface JobOutputsOk {
  status: "ok";
  workdir: string;
  engine: "relion";
  files: OutputFile[];
  inputs: { flag: string; path: string }[];
  cmd?: string;
  summary: OutputSummary | null;
  warnings: string[];
  /** undefined → the key vanishes from the JSON, exactly as the route
   *  always sent it (no truncation = no note). */
  note: string | undefined;
  /** t956 — the deep band's door: when the remote join's 300-card page
   *  ended on a truncated ledger, this speaks the NEXT page's offset
   *  (the UI's "show 300 more" affordance fetches ?remoteOffset=N).
   *  undefined → the ledger is spent (or there is no remote world) —
   *  the key vanishes, exactly like the note's own law. */
  remoteNextOffset?: number;
}

export interface JobOutputsEmpty {
  status: "no-run" | "missing-record" | "missing-dir";
  workdir: string | null;
  engine: "relion";
  files: OutputFile[];
  inputs: { flag: string; path: string }[];
  summary: null;
  warnings: string[];
  note: string;
}

export type JobOutputsResult = JobOutputsOk | JobOutputsEmpty;

/**
 * One job's on-disk products, assembled EXACTLY as the outputs route has
 * since t330/t289/t464/t501 — the walk, the remote-manifest join (ledger
 * sizes, no SSH, capped at 300 additions — and PAGEABLE since t956), the
 * kind-order re-sort, the per-type key numbers over the JOINED list, the
 * run.out warnings, and the listing note that carries every truncation
 * flag. Never throws — a hostile directory answers an empty, honestly-
 * noted listing.
 *
 * t956 — `opts.remoteOffset` (default 0 = the standing face, byte-
 * compatible with every existing caller) skips that many remote-only
 * ledger entries before the page; the response's `remoteNextOffset`
 * speaks the next page's door. The t944 deep-band law's affordance:
 * the 300-card budget spends itself door→spine→front first, and the
 * deep band is now one honest page away instead of unreachable.
 */
export function computeJobOutputs(
  job: { id: string; type: string; status: string },
  opts?: { remoteOffset?: number }
): JobOutputsResult {
  const run = getRun(job.id);
  const engine: "relion" = "relion";

  if (!run || !run.workdir) {
    // t330 — a COMPLETED job without a run record is not "has not run
    // yet": the record was lost (app restart with a moved data dir, or a
    // stale database) and the honest remediation is a re-run.
    const lostRecord = job.status === "completed";
    return {
      status: lostRecord ? "missing-record" : "no-run",
      workdir: null,
      engine,
      files: [],
      inputs: [],
      summary: null,
      warnings: [],
      note: lostRecord
        ? "This job completed, but its run record is missing — re-run the job to rebuild it."
        : "No on-disk outputs (job has not run yet)",
    };
  }

  const workdir = run.workdir;
  let exists = false;
  try {
    exists = statSync(workdir).isDirectory();
  } catch {
    exists = false;
  }
  if (!exists) {
    return {
      status: "missing-dir",
      workdir,
      engine,
      files: [],
      inputs: inputFilesFromCmd(run.cmd),
      summary: null,
      warnings: [],
      note: "Run directory no longer exists on disk",
    };
  }

  const { files, truncated } = walkWorkdir(workdir);
  // t289 — the remote manifest: files finalize left on the cluster join
  // the listing marked `remote` (sizes from the ledger — no SSH here, the
  // listing stays instant). Header facts (dims/slices) are unknown until
  // the file is fetched; the card speaks size + label + kind, honestly.
  let remoteTruncated = false;
  let ledgerTruncated = false;
  let remoteNextOffset: number | undefined;
  if (run.remote) {
    const manifest = readRemoteManifest(workdir);
    if (manifest) {
      // t464 — the ledger's own honesty flag: the enumeration that built
      // it hit the cap, so the cluster holds files this listing has never
      // heard of (not even as "on cluster" cards). The note names it.
      ledgerTruncated = manifest.truncated === true;
      // t956 — the join is now PAGEABLE (the deep band's door): the page
      // cap, the duplicate-never-spends law and the kind-order re-sort
      // are the t289 join's own, extracted into joinRemotePage and pinned
      // by the t956 unit; the push + re-sort stay at the assembly.
      const { added, truncated: pageTruncated, nextOffset } = joinRemotePage(
        files,
        manifest,
        opts?.remoteOffset ?? 0
      );
      if (added.length > 0) {
        files.push(...added);
        files.sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || naturalCompare(a.path, b.path));
      }
      remoteTruncated = pageTruncated;
      remoteNextOffset = nextOffset ?? undefined;
    }
  }
  // t908 — the engine's address-book law (the t531 sentence, verbatim in
  // duty): "the ledger, not the workdir, is the address book." The walk
  // caps at 300 and the remote ledger pages at 300 — an iterative job (an
  // InitialModel writes run_it001..run_it200 × several files) can push the
  // file the ENGINE ITSELF named in run.outputs past both caps (witnessed:
  // the initialmodel's run_it200_class001.mrc — model_mrc — missing from
  // its own 600-file listing, so the reference card's Show-in-parent door
  // opened run_class001.mrc, the wrong generation, because the name-
  // preference scan could not find its preferred file and the plain
  // geometric scan answered with passing[0]). The listing must always
  // carry the files the engine's outputs keys name: one statSync each,
  // only for keys pointing INSIDE the workdir, only when the caps dropped
  // them. The kind-order re-sort below keeps the listing lawful.
  if (run.outputs && typeof run.outputs === "object") {
    for (const rel of Object.values(run.outputs)) {
      if (typeof rel !== "string" || !rel.startsWith(workdir)) continue;
      const relPath = rel.slice(workdir.length + 1);
      if (!relPath || files.some((f) => f.path === relPath)) continue;
      try {
        const st = statSync(rel);
        if (!st.isFile() || st.size === 0) continue;
        const kind = classify(relPath);
        const file: OutputFile = {
          path: relPath,
          name: path.basename(relPath),
          kind,
          size: st.size,
        };
        // the injected entry speaks the SAME header facts the walk speaks
        // (t256's identity-card fields) — without dims the geometric gates
        // (the anchor-parent's contains()) would refuse the engine's own
        // file and the wrong-generation pick would repeat (the witnessed
        // disease: the first inject rode without dims and the door still
        // opened run_class001.mrc).
        if (kind === "mrc") {
          const hdr = readMrcHeader(rel);
          if (hdr) {
            file.slices = hdr.nz;
            if (!relPath.toLowerCase().endsWith(".mrcs")) {
              file.dims = [hdr.nx, hdr.ny, hdr.nz];
              file.map = {
                origin: hdr.start,
                pixel: hdr.cella[2] > 0 && hdr.nz > 0 ? hdr.cella[2] / hdr.nz : 0,
                dmin: hdr.dmin,
                dmax: hdr.dmax,
                dmean: hdr.dmean,
                rms: hdr.rms,
              };
            }
          }
        }
        files.push(file);
      } catch {
        // the key names a file that is not on disk — the honest listing
        // stays silent (the key's own consumer names the absence)
      }
    }
    files.sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || naturalCompare(a.path, b.path));
  }
  // t330 — the per-type key numbers (particles above all: the user's
  // "每一步都要突出 particles 的数量"). Pure computation over the listing
  // + capped star re-reads; honest nulls when a number can't be counted.
  const summary: OutputSummary | null = summarizeOutputs(job.type, files, {
    readStarText: (rel) => {
      const f = files.find((x) => x.path === rel && !x.remote);
      if (!f || f.size > SUMMARY_STAR_CAP) return null;
      return readStarFileCapped(path.join(workdir, rel));
    },
    readStarAbs: (abs) => readStarFileCapped(abs),
    cmd: run.cmd,
    // t353 — the cs2star cluster-side lane keeps its star on the cluster;
    // the receipt line is the key numbers' source then
    result: run.result ?? undefined,
  });
  const warnings = parseRunWarnings(readRunOutTail(workdir) ?? "");

  return {
    status: "ok",
    workdir,
    engine,
    files,
    inputs: inputFilesFromCmd(run.cmd),
    cmd: run.cmd,
    summary,
    warnings,
    note: describeListingNote({
      localTruncated: truncated,
      ledgerTruncated,
      displayTruncated: remoteTruncated,
      count: files.length,
    }),
    remoteNextOffset,
  };
}
