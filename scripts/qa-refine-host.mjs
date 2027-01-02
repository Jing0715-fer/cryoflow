// qa-refine-host.mjs — the JS twin of qa_lib.resolve_refine_host (+qa67's tiers).
//
// WHY THIS EXISTS (t705): the five qa-batch suites (qa49/50/51/55/57) pinned
// `JOB = "QA Refine3D"` — a name from the pre-t531 world that the canonical
// 17-node roster cannot hold (the t405 seesaw verdict, restated in qa67's
// t407 comment: "the name was only ever one world's spelling of it"). The
// Python side learned the manifest contract at t532 (qa_lib) and the type
// fallback at t407 (qa67); the JS side kept clicking a ghost. The qa batch's
// first whole-batch run since t525 (t705's bed rotation) lit the latent
// disease: 5 REAL-FAILs, one cause.
//
// The law (t703): a probe's expectations are derived from the world, not
// pinned from history. Resolution tiers, mirroring the Python side:
//   1. the manifest contract (data/old-world.json chain.refine3d — written
//      by qa-t531-old-world-seed.mjs) matched against the ACTIVE world's
//      /api/jobs by id — deterministic across renames and reseeds;
//   2. type fallback (the canonical roster carries exactly one refine3d);
//   3. an honest throw — never a fabricated ghost job.
// The NAME is returned, never pinned: suites derive every UI string and
// report assertion from the host object itself.
//
// Usage:
//   import { resolveRefineHost } from "./qa-refine-host.mjs";
//   const host = resolveRefineHost();       // { id, name, type, ... }
//   const JOB = host.name;                  // the world's own spelling

import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const MANIFEST = "/home/z/my-project/data/old-world.json";
const BASE = "http://localhost:3000";

/**
 * t908 — the parent map is DERIVED from the world (the t703 law's own
 * extension). The walk quartet pinned "orthovol.mrc" — the t531 seeder
 * world's spelling of the host's reference map. The healer's chain mints
 * `run_class001.mrc` (a real 64³ volume) and NO orthovol, so the pinned
 * name fails Phase A before the ride even starts — a pin from history,
 * exactly the disease the t703 law named. The honest expectation: the
 * host's outputs listing carries the world's own reference map — the
 * FIRST real 3D volume (kind mrc, >= 8 slices so `run_classes.mrcs`'s
 * 3-slice stack refuses, a 3-long dims). Returns { rel, abs, dims,
 * slices } with abs anchored on the world's own workdir, or null when
 * the world offers no volume (an honest absence the suite asserts).
 */
export function resolveHostMap(host, hostWd) {
  let raw = "";
  try {
    raw = execSync(
      `curl -s --max-time 20 -H "Origin: ${BASE}" "${BASE}/api/jobs/${host.id}/outputs"`,
      { encoding: "utf8", timeout: 30_000 }
    );
  } catch {
    return null;
  }
  let files = [];
  try {
    files = JSON.parse(raw).files ?? [];
  } catch {
    return null;
  }
  const vol = files.find(
    (f) =>
      f.kind === "mrc" &&
      (f.slices ?? 0) >= 8 &&
      Array.isArray(f.dims) &&
      f.dims.length === 3
  );
  if (!vol || !hostWd) return null;
  return { rel: vol.name, abs: path.join(hostWd, vol.name), dims: vol.dims, slices: vol.slices };
}

export function resolveRefineHost() {
  // t1130 — the JS twin learns the door's language: /api/jobs GET carries the
  // isLocalRequest gate (t710's collection read-halves; the guard denies
  // metadata-less curl on this surface), and the Python twin (qa_lib.py) has
  // spoken Origin since t532. The guard's own comment names the cure:
  // "QA scripts should send -H "Origin: http://localhost:3000"".
  const raw = execSync(`curl -s --max-time 20 -H "Origin: ${BASE}" "${BASE}/api/jobs"`, {
    encoding: "utf8",
    timeout: 30_000,
  });
  const arr = (() => {
    try {
      const d = JSON.parse(raw);
      return Array.isArray(d) ? d : d.jobs ?? [];
    } catch {
      return [];
    }
  })();

  let contractId = null;
  try {
    contractId = JSON.parse(readFileSync(MANIFEST, "utf8"))?.chain?.refine3d ?? null;
  } catch {
    // no manifest — the type fallback is the only witness left
  }

  const host =
    (contractId && arr.find((j) => j.id === contractId)) ||
    arr.find((j) => j.type === "refine3d");

  if (!host) {
    throw new Error(
      "qa-refine-host: no refine3d host in the active world " +
        "(manifest id miss + no type match) — run scripts/qa-t531-old-world-seed.mjs",
    );
  }
  if (host.type !== "refine3d") {
    throw new Error(`qa-refine-host: resolved job type '${host.type}', expected refine3d`);
  }
  return host;
}
