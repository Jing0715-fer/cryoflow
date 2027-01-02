#!/usr/bin/env node
// t901 — the crop re-cut: the fifth box reset ate the world's FILE half
// (both sub-volume crops gone). The honest repair rides the app's OWN
// crop math — GET /api/jobs/[id]/outputs/subvolume returns the crop's
// MRC bytes computed by src/lib/mrc readMrcSubvolume — and materializes
// them at the EXACT paths the two mapimport jobs' params expect (the
// same naming convention the send door uses; identical geometry
// overwrites the same file, the route's own idempotence law).
//
//   layer 1: the postprocess map → crop 0-64 ³  → job 17's mapPath
//            (…/postprocess_ubxcuo5s/SubVolumes/postprocess_crop_0-64_…mrc)
//   layer 2: job 17's imported crop (64³) → full-box crop → job 18's mapPath
//            (…/mapimport_895g4ttz/SubVolumes/postprocess_crop_0-64…_crop_0-64…mrc)
//
// The t893 provenance law will verify the result on the tree: the stem
// chain AND the headers' start arithmetic. The bytes are the APP's —
// never hand-rolled.
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const BASE = "http://127.0.0.1:3000";
const ORIGIN = { Origin: BASE, Referer: `${BASE}/`, Accept: "application/octet-stream" };

const POSTPROCESS_ID = "cmw2l534q000nnkq5ubxcuo5s"; // the spine's sharpened map (tail ubxcuo5s)
const PARENT_CROP_ID = "cmw9ume610001suol895g4ttz"; // job 17, the first crop's importer
const POSTPROCESS_WORKDIR = "/home/z/my-project/data/relion/cmw2kvuyn0000nk9itbp8mx28/postprocess_ubxcuo5s";
const JOB17_WORKDIR = "/home/z/my-project/data/relion/cmw2kvuyn0000nk9itbp8mx28/mapimport_895g4ttz";

const LAYER1_TARGET = path.join(POSTPROCESS_WORKDIR, "SubVolumes", "postprocess_crop_0-64_0-64_0-64.mrc");
const LAYER2_TARGET = path.join(JOB17_WORKDIR, "SubVolumes", "postprocess_crop_0-64_0-64_0-64_crop_0-64_0-64_0-64.mrc");

function mrcHeader(bytes) {
  const i32 = (o) => bytes.readInt32LE(o);
  return { nx: i32(0), ny: i32(4), nz: i32(8), mode: i32(12), nsymbt: i32(92) };
}

async function getSubvolume(jobId, relPath, fr) {
  const q = new URLSearchParams({
    path: relPath,
    x0: String(fr.x0), x1: String(fr.x1),
    y0: String(fr.y0), y1: String(fr.y1),
    z0: String(fr.z0), z1: String(fr.z1),
  });
  const res = await fetch(`${BASE}/api/jobs/${jobId}/outputs/subvolume?${q}`, { headers: ORIGIN });
  if (!res.ok) {
    throw new Error(`subvolume GET ${jobId} ${relPath} → ${res.status}: ${(await res.text()).slice(0, 160)}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const h = mrcHeader(buf);
  if (h.mode !== 2) throw new Error(`unexpected MRC mode ${h.mode} (want 2 = float32)`);
  return buf;
}

async function main() {
  // ---- layer 1: the postprocess map's full-front 64³ crop --------------
  // the map lives in the postprocess workdir; its file name is discovered
  // from the workdir's own layout — the engine writes the sharpened map
  // as postprocess.mrc (the t898 crop was cut from it by name).
  const mapRel = "postprocess.mrc";
  // first probe the header to learn nx (the crop's x1 fraction = 64/nx;
  // a 64³ source takes the full box, x1=1)
  const probe = await getSubvolume(POSTPROCESS_ID, mapRel, { x0: 0, x1: 1, y0: 0, y1: 1, z0: 0, z1: 1 });
  const head = mrcHeader(probe);
  console.log(`postprocess map header: ${head.nx}×${head.ny}×${head.nz}`);
  if (head.nx < 64 || head.ny < 64 || head.nz < 64) {
    throw new Error(`map smaller than the crop box (${head.nx}×${head.ny}×${head.nz} < 64³)`);
  }
  const f1 = { x0: 0, x1: 64 / head.nx, y0: 0, y1: 64 / head.ny, z0: 0, z1: 64 / head.nz };
  const crop1 = (head.nx === 64 && head.ny === 64 && head.nz === 64) ? probe : await getSubvolume(POSTPROCESS_ID, mapRel, f1);
  const h1 = mrcHeader(crop1);
  if (h1.nx !== 64 || h1.ny !== 64 || h1.nz !== 64) throw new Error(`layer-1 crop is ${h1.nx}×${h1.ny}×${h1.nz}, want 64³`);
  mkdirSync(path.dirname(LAYER1_TARGET), { recursive: true });
  writeFileSync(LAYER1_TARGET, crop1);
  console.log(`layer 1 written: ${LAYER1_TARGET} (${crop1.length} bytes)`);

  // ---- layer 2: job 17's crop, full box (identity geometry) ------------
  // runMapImportNative LINKS the imported map at the workdir ROOT (the
  // Files tab serves it from there) — the crop source path is the bare
  // file name, not SubVolumes/.
  const crop2 = await getSubvolume(PARENT_CROP_ID, "postprocess_crop_0-64_0-64_0-64.mrc",
    { x0: 0, x1: 1, y0: 0, y1: 1, z0: 0, z1: 1 });
  const h2 = mrcHeader(crop2);
  if (h2.nx !== 64 || h2.ny !== 64 || h2.nz !== 64) throw new Error(`layer-2 crop is ${h2.nx}×${h2.ny}×${h2.nz}, want 64³`);
  mkdirSync(path.dirname(LAYER2_TARGET), { recursive: true });
  writeFileSync(LAYER2_TARGET, crop2);
  console.log(`layer 2 written: ${LAYER2_TARGET} (${crop2.length} bytes)`);

  console.log("t901-crop-recut: both layers materialized at the params' expected paths");
}

main().catch((e) => { console.error("t901-crop-recut FAILED:", e.message); process.exit(1); });
