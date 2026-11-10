#!/usr/bin/env node
/**
 * t879 — THE IMPORT SYMLINK REPAIR (a data-layer coherence fix; the
 * world's own furniture brought inside the containment policy).
 *
 * THE BUG the walk discovered (ride one, W2b/W2e red): the tutorial
 * import job's workdir holds `micrographs -> /home/z/empiar-10017/micrographs`
 * — a SYMLINK whose target is OUTSIDE the app data tree. The unified
 * containment policy (src/lib/relion/jobfile.ts — the #5-family
 * hardening) correctly refuses any file whose realpath is inside neither
 * the data tree nor the workdir, so EVERY lane that serves this job's
 * frame pixels through outputs/file 400s ("Path escapes the job
 * directory"):
 *   · the import gallery's grid images   → naturalWidth 0 (broken)
 *   · the gallery's lightbox image       → naturalWidth 0 (broken)
 *   · the palette's t663 frames thumb    → the honest ABSENT arm
 * The micrographs LIST route still works (its own pathref-aware reader),
 * which is why the gallery's chrome speaks while its pixels are dead —
 * the t878 guidance's #6/#14 family (pathref vs star containment
 * inconsistency) wearing a user-visible face.
 *
 * THE REPAIR (data layer, not code): the engine's own doc assumption is
 * "engine-created symlinks always point at project-level files inside
 * it" — this fixture's symlink breaks the assumption it was built on.
 * The coherent furniture is HARDLINKS: the source lives on the SAME
 * filesystem (one rootfs), so linking every movie into the workdir costs
 * ZERO extra bytes, survives the source dir's removal (the inode lives
 * in the data tree's links), and puts the realpath INSIDE the data tree
 * — the containment policy holds UNCHANGED, its threat model intact (no
 * out-of-tree path is ever served; the files now genuinely live here).
 *
 * THE PRODUCT GAP that remains (recorded for the next build day): a
 * REAL out-of-tree import source (another drive / UNC share) cannot be
 * hardlinked cross-device — the engine's Linux path should write
 * .pathref markers (the design's own answer for unlinkable sources,
 * which the file route already follows) instead of raw out-of-tree
 * symlinks. This repair fixes the WORLD; the build day fixes the CODE.
 *
 * Witnesses: the before/after of outputs/file (400 → 200 PNG), the
 * micrographs list untouched (200/24), the hardlink verification (nlink,
 * realpath inside the tree, byte-identical sizes).
 *
 *   node scripts/t879-import-symlink-repair.mjs
 */
import { execSync } from "node:child_process";
import { writeFileSync, readdirSync, statSync, lstatSync, realpathSync, readFileSync, unlinkSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const RECEIPT = join(ROOT, "shots-qa", "t879-import-symlink-repair.json");

const SH = {
  Origin: "http://localhost:3000",
  Referer: "http://localhost:3000/",
  "Sec-Fetch-Site": "same-origin",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Dest": "empty",
};
const apiHead = async (path) => {
  const r = await fetch(`http://localhost:3000${path}`, { headers: SH });
  const buf = r.status === 200 ? Buffer.from(await r.arrayBuffer()) : Buffer.from(await r.arrayBuffer());
  return { status: r.status, type: r.headers.get("content-type") || "", bytes: buf.length, isPng: buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 };
};

const JOB_DIR = join(ROOT, "data", "relion", "cmw9wm30h0000q6a6qbuzh619", "import_3su0xomv");
const MIC_DIR = join(JOB_DIR, "micrographs");
const SRC_DIR = "/home/z/empiar-10017/micrographs";

const steps = [];
const step = (name, ok, detail) => {
  steps.push({ name, ok: !!ok, detail: detail ?? null });
  console.log(`  ${ok ? "✓" : "✗"} ${name}${detail ? `  ${detail}` : ""}`);
  return ok;
};

console.log("Phase B — the before (the bug's shape, live through the doors)");
const beforeList = await apiHead(`/api/jobs/cmw9wm30p0002q6a63su0xomv/micrographs`);
const beforePng = await apiHead(`/api/jobs/cmw9wm30p0002q6a63su0xomv/outputs/file?path=${encodeURIComponent("micrographs/mic_001.mrc")}&format=png`);
const link = lstatSync(MIC_DIR);
const linkIsSymlink = link.isSymbolicLink();
const linkTarget = linkIsSymlink ? readlinkOf(MIC_DIR) : null;
function readlinkOf(p) {
  return execSync(`readlink ${JSON.stringify(p)}`, { encoding: "utf8" }).trim();
}
step(
  "B1 the before: the PNG leg refuses the symlinked source (400 'Path escapes the job directory'), the list leg speaks (the chrome-alive-pixels-dead signature)",
  beforePng.status === 400 && beforeList.status === 200 && linkIsSymlink,
  `png ${beforePng.status} · list ${beforeList.status} · symlink → ${linkTarget}`
);

console.log("Phase R — the repair (hardlinks, byte-neutral)");
const sources = readdirSync(SRC_DIR).filter((f) => f.endsWith(".mrc")).sort();
if (sources.length === 0) {
  console.log("  ✗ the source dir holds no movies — ABORT (the world must not be stripped).");
  process.exit(1);
}
/* keep the workdir's own catalogue files untouched; replace ONLY the dir symlink */
if (!linkIsSymlink) {
  console.log("  · micrographs is already a real directory — nothing to repair");
  process.exit(0);
}
const tmp = join(JOB_DIR, "micrographs.linkbackup");
execSync(`mv ${JSON.stringify(MIC_DIR)} ${JSON.stringify(tmp)}`);
mkdirSync(MIC_DIR, { recursive: true });
let linked = 0;
for (const f of sources) {
  try {
    execSync(`ln ${JSON.stringify(join(SRC_DIR, f))} ${JSON.stringify(join(MIC_DIR, f))}`);
    linked++;
  } catch (e) {
    /* cross-device or vanished source — roll back to the symlink world */
    execSync(`rm -rf ${JSON.stringify(MIC_DIR)}`);
    execSync(`mv ${JSON.stringify(tmp)} ${JSON.stringify(MIC_DIR)}`);
    console.log(`  ✗ hardlink failed on ${f} (${String(e).slice(0, 60)}) — rolled back, the symlink world restored`);
    process.exit(1);
  }
}
/* the backup symlink is removed only after every link landed */
execSync(`rm ${JSON.stringify(tmp)}`);

const st = statSync(join(MIC_DIR, "mic_001.mrc"));
const real = realpathSync(join(MIC_DIR, "mic_001.mrc"));
const dataRoot = realpathSync(join(ROOT, "data"));
const insideTree = real === dataRoot || real.startsWith(dataRoot + "/");
step(
  `R1 ${linked} movies hardlinked into the workdir (same filesystem, zero extra bytes; the source dir's removal can no longer kill them)`,
  linked === sources.length && insideTree && st.nlink >= 2 && st.size === 1_049_600,
  `linked ${linked}/${sources.length} · realpath inside data tree ${insideTree} · nlink ${st.nlink} · size ${st.size}`
);

console.log("Phase A — the after (the doors agree again)");
const afterList = await apiHead(`/api/jobs/cmw9wm30p0002q6a63su0xomv/micrographs`);
const afterPng = await apiHead(`/api/jobs/cmw9wm30p0002q6a63su0xomv/outputs/file?path=${encodeURIComponent("micrographs/mic_001.mrc")}&format=png`);
const afterPng2 = await apiHead(`/api/jobs/cmw9wm30p0002q6a63su0xomv/outputs/file?path=${encodeURIComponent("micrographs/mic_024.mrc")}&format=png`);
step(
  "A1 the PNG leg serves again (first + last frame, real PNG bytes), the list leg untouched (200/24) — the containment policy unchanged, the furniture now inside it",
  afterPng.status === 200 && afterPng.isPng && afterPng2.status === 200 && afterPng2.isPng && afterList.status === 200,
  `png mic_001 ${afterPng.status} ${afterPng.bytes}B · mic_024 ${afterPng2.status} ${afterPng2.bytes}B · list ${afterList.status}`
);

const pass = steps.filter((s) => s.ok).length;
const fail = steps.length - pass;
console.log(`\nIMPORT-SYMLINK-REPAIR t879: ${pass}/${steps.length} ${fail === 0 ? "green" : `RED (${fail})`}`);
writeFileSync(
  RECEIPT,
  JSON.stringify(
    {
      repair: "t879-import-symlink-repair",
      date: new Date().toISOString(),
      job: "cmw9wm30p0002q6a63su0xomv (Import Movies 1)",
      before: { symlinkTarget: linkTarget, pngStatus: beforePng.status, listStatus: beforeList.status },
      after: { hardlinked: linked, pngStatus: afterPng.status, pngBytes: afterPng.bytes, listStatus: afterList.status, realpathInsideDataTree: insideTree },
      productGapForBuildDay:
        "A genuinely out-of-tree import source (another drive / UNC share) cannot be hardlinked cross-device — the engine's Linux import path should write .pathref markers (the design's own answer for unlinkable sources, which outputs/file already follows after containment accepts the marker) instead of raw out-of-tree symlinks. Sites: the import engine's workdir construction; the fixture chain (t372-empiar-chain / qa-t527-empiar-real-seed) chose the same symlink shape.",
      steps,
      pass,
      fail,
    },
    null,
    2
  )
);
console.log(`receipt: ${RECEIPT}`);
process.exit(fail === 0 ? 0 : 1);
