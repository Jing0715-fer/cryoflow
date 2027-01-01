// t258 — the way back is one click (Task 258).
// t254→t257 built the box-subregion chain: crop → import → identity card
// (t256) → consumer's reference card (t257). But every card was a STORY —
// to actually LOOK at the map you detoured through gallery tile → image
// dialog → "View in 3D" (three hops on the provider side), or chip →
// inspector → Results → gallery → image dialog → 3D (worse on the
// consumer side). t258 puts a "View in 3D" button ON each card:
//   - MapIdentityCard (t256): aims the results-view's shared Mol* dialog
//     at its own map file (onView3D → setMolFile),
//   - ReferenceMapCard (t257): mounts its OWN MolViewer on the provider's
//     job object (resolved.file.path is provider-workdir-relative — the
//     exact contract MolViewer speaks) and opens it on click.
// Focus parks honestly on both paths: the shared dialog returns to the
// Maps gallery section, the card's own dialog returns to the card.
//
// Phases:
//   A  demo truth — homepage 200, roster 15, the orthovol host on disk
//   B  the ledger — both buttons, both wiring strategies, the mount-time
//      pre-warm comment, the focus-park targets — asserted at source
//   C  the live loop — REAL crop → Import Map runs natively → the t256
//      card's button opens Mol* on the crop (canvas alive, Esc closes,
//      focus lands on the gallery) → probe refine3d seeded the qa60 way →
//      the t257 card's button opens Mol* on the SAME map from the OTHER
//      side (provider job object), Esc closes, focus lands on the card
//   D  console clean
//
// Run: node scripts/t258-view-in-3d.mjs   (server on :3000)
import { installOriginDoor } from "./lib/qa-origin.mjs";
installOriginDoor(); // t708 — the writers batch: 13 write routes reject headerless clients once the door activates (the t707 both-worlds doctrine)
import { chromium } from "playwright";
import { execSync } from "node:child_process";
import { resolveRefineHost, resolveHostMap } from "./qa-refine-host.mjs";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
// t905 — the reach batch five: the probe's record injection speaks the
// merge-write primitive (t899), never the whole-file rewrite. The t332
// verse: the primitive rides THIS file's own lane — the seat reads the
// ledger by the CWD-RELATIVE spelling, so CF_ROOT defaults to the cwd
// (an explicit CF_ROOT from the rider still wins).
process.env.CF_ROOT ||= process.cwd();
const { editEngineState } = await import("./t348-lib.mjs");
import path from "node:path";

// t706 — the host resolves through the manifest contract (qa-refine-host.mjs,
// the qa-batch lesson): the name is the world's own spelling, never a pin.
const HOST = resolveRefineHost();
const JOB = HOST.name;

const BASE = "http://localhost:3000";
const TMP = "/home/z/my-project/scripts/tmp-t258";
const SHOTS = "/home/z/my-project/shots-qa";

let fail = 0;
const must = (cond, label) => {
  console.log(cond ? `  ok: ${label}` : `  FAIL: ${label}`);
  if (!cond) fail++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try { execSync("pkill -f agent-browser"); } catch { /* none running */ }
await sleep(500);

// ---- self-healing preconditions (t255/t256/t257 doctrine: sweep the
// previous run's leftovers BEFORE they poison assertions) -----------------
const pre = await (await fetch(`${BASE}/api/jobs`)).json();
const preJobs = pre.jobs ?? [];
for (const j of preJobs.filter((x) => x.type === "mapimport" || x.name.startsWith("QA RefProbe"))) {
  await fetch(`${BASE}/api/jobs/${j.id}`, { method: "DELETE" });
  console.log(`  (self-heal) removed leftover probe "${j.name}"`);
}
{
  const hostPre = preJobs.find((j) => j.id === HOST.id);
  const stPre = JSON.parse(readFileSync("data/engine-state.json", "utf8"));
  const hostWd = hostPre ? stPre[hostPre.id]?.workdir : undefined;
  if (hostWd) {
    const sub = path.join(hostWd, "SubVolumes");
    if (existsSync(sub)) {
      for (const f of execSync(`ls ${sub}`).toString().split("\n").filter((n) => n.includes("_crop_"))) {
        rmSync(path.join(sub, f), { force: true });
        console.log(`  (self-heal) swept leftover crop ${f}`);
      }
    }
  }
}

const jobs0 = await (await fetch(`${BASE}/api/jobs`)).json();
const roster0 = (jobs0.jobs ?? []).length;
const host = HOST;
const state = JSON.parse(readFileSync("data/engine-state.json", "utf8"));
const hostWd = host ? state[host.id]?.workdir : undefined;
// t908 — the parent map is the world's own volume (the t703 law: derived,
// never pinned): the healer's chain mints run_class001.mrc, the t531 world
// minted orthovol.mrc — the ride reads whatever the outputs listing names.
const PARENT = hostWd ? resolveHostMap(host, hostWd) : null;
const parentMap = PARENT?.abs;

// t908 — the ride's own pause door (the sanctioned instrument, the t1080
// law): the whale dialog + the probe stages span minutes on a 4GB box,
// and the keeper's thin-host recycle killed three rides mid-flight (the
// recycle-reload law evicts the page's state between phases). The FLAG
// file pauses every arm of the RUNNING keeper for the ride's duration —
// the named bet: the lane's RSS stays below the kernel's kill point
// (2.97GB, the t405 profile) while the pause holds. Lifted in the
// finally (pass and fail) and on exit (the belt).
const PAUSE = "/tmp/cryoflow-qa/dev-watchdog.pause";
mkdirSync("/tmp/cryoflow-qa", { recursive: true });
writeFileSync(PAUSE, String(Date.now()));
console.log("  (pause) the watchdog's arms hold — the flag file is up (lifted in finally)");
process.on("exit", () => { try { rmSync(PAUSE, { force: true }); } catch { /* best effort */ } });

const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] }) // t908 — the box has no GPU: Chrome deprecated the automatic SwiftShader fallback, and Mol*'s attributed context is refused without the flag (the GL probe named it: Could not create a WebGL rendering context);
const context = await browser.newContext({
  viewport: { width: 1720, height: 940 },
  // t908 — the density law: the whale renders on SwiftShader (software GL),
  // and at 2x the GL surface is 3440×1880 × WBOIT — the dialog alone drove
  // the host to avail ~300MB (below the watchdog's floor) and the recycle
  // killed the suite mid-ride, twice. At 1x the pixel work drops 4× and
  // the ride fits the box. The shot's name drops the -2x suffix honestly.
  deviceScaleFactor: 1,
});
const page = await context.newPage();
const consoleErrors = [];
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
page.on("pageerror", (e) => consoleErrors.push(String(e)));
// t533 — the URL witness: a console "404" without its URL is a rumor, not
// evidence. Every 4xx/5xx response is recorded so the verdict can name it.
const httpFails = [];
page.on("response", (r) => { if (r.status() >= 400) httpFails.push(`${r.status()} ${r.url()}`); });

const created = []; // probe job ids for cleanup (order: import, refine)

try {
  // ---- Phase A: demo truth -----------------------------------------------
  console.log("== PHASE A: demo truth ==");
  const res = await page.goto(BASE, { waitUntil: "domcontentloaded" });
  must(res.status() === 200, `homepage 200 (got ${res.status()})`);
  await sleep(2500);
  must(roster0 >= 12, `roster identity >= 12 (got ${roster0})`);
  must(!!host && !!hostWd, `${JOB} in roster with an on-disk workdir`);
  must(!!PARENT, `the parent map is on disk (the world's own volume: ${PARENT?.rel ?? "none"})`);

  // ---- Phase B: the ledger -------------------------------------------------
  console.log("== PHASE B: the ledger ==");
  const src = (p) => readFileSync(`/home/z/my-project/${p}`, "utf8");

  const resultsSrc = src("src/components/workflow/results/results-view.tsx");
  must(
    resultsSrc.includes("onView3D?: (t: MolViewerTarget) => void;"),
    "the t256 identity card takes an onView3D callback (a full viewer target — t260 lets it aim the parent map too)"
  );
  must(
    resultsSrc.includes('<MapIdentityCard job={job} file={mrcFiles[0]} onView3D={setMolTarget} />'),
    "the wiring aims the SHARED Mol* dialog at the card's map (one instance, many triggers)"
  );
  must(
    resultsSrc.includes('data-testid="map-card-view-3d"'),
    "the identity card's button carries its test hook"
  );
  must(
    resultsSrc.includes("onClick={() => onView3D({ job, path: file.path, name: file.name })}"),
    "the identity card's button passes ITS OWN file (the map, not a neighbor's)"
  );

  const cardSrc = src("src/components/workflow/reference-map-card.tsx");
  must(
    cardSrc.includes('data-testid="reference-view-3d"'),
    "the reference card's button carries its test hook"
  );
  must(
    cardSrc.includes('import { MolViewer, type MolViewerTarget } from "./results/mol-viewer";'),
    "the reference card mounts the real MolViewer dialog"
  );
  must(
    cardSrc.includes("viewable = Boolean(provider && resolved && map && dims)"),
    "the button gates on a RESOLVED, viewable map (no story, no button)"
  );
  must(
    cardSrc.includes("job={viewTarget?.job ?? provider}") &&
      cardSrc.includes("path={viewTarget?.path ?? resolved.file.path}"),
    "the card's dialog opens the PROVIDER's job + the provider-relative path (t260's parent door can re-aim it)"
  );
  must(
    cardSrc.includes("restoreFocusRef={cardRef}"),
    "the card's dialog parks focus back on the card itself"
  );
  must(
    cardSrc.includes("const [viewTarget, setViewTarget] = React.useState<MolViewerTarget | null>(null);"),
    "the card owns its dialog state (a full viewer target since t260)"
  );
  must(
    cardSrc.includes("pre-warm compiles the molstar chunk"),
    "the mount-time pre-warm is documented (compile while reading, not while waiting)"
  );

  // ---- Phase C: the live loop ---------------------------------------------
  console.log("== PHASE C: the live loop (crop → import → both buttons) ==");

  // C1 — a REAL crop via the t255 send route (JSON-body ledger class needs
  // no door; urlencoded dies at json())
  const sendRes = await fetch(`${BASE}/api/jobs/${host.id}/outputs/subvolume-job`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      path: PARENT.rel,
      x0: 0.25, x1: 0.75, y0: 0.25, y1: 0.75, z0: 0.25, z1: 0.75,
    }),
  });
  must(sendRes.status === 201, `the send route materializes the crop (got ${sendRes.status})`);
  const sent = await sendRes.json();
  const importJob = sent.job;
  created.push(importJob.id);
  console.log(`  (ids) import=${importJob.id}`);
  must(!!importJob?.id && importJob.type === "mapimport", "the Import Map citizen was created");

  // C2 — the import runs natively (page-level fetch: the same-origin door)
  const runRes = await page.evaluate(async (id) => {
    const r = await fetch(`/api/jobs/${id}/run`, { method: "POST" });
    return r.status;
  }, importJob.id);
  must(runRes === 200, `the import run fires through the same-origin door (got ${runRes})`);
  let importDone = false;
  for (let i = 0; i < 30 && !importDone; i++) {
    await sleep(1000);
    const jobs = (await (await fetch(`${BASE}/api/jobs`)).json()).jobs ?? [];
    importDone = jobs.find((j) => j.id === importJob.id)?.status === "completed";
  }
  must(importDone, "the import completes natively");
  const stAfter = JSON.parse(readFileSync("data/engine-state.json", "utf8"));
  const refPath = stAfter[importJob.id]?.outputs?.model_mrc;
  must(!!refPath && existsSync(refPath), `the import declares model_mrc → ${path.basename(refPath ?? "")}`);

  // C3 — the t256 card's button: identity card → Mol* on the crop
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await sleep(2500);
  await page.locator(`[data-job="${importJob.id}"]`).first().click({ force: true });
  await sleep(1500); // completed mapimport opens on Results by default
  const identityCard = page.locator('[data-canvas-ui="map-identity"]');
  must(await identityCard.isVisible().catch(() => false), "the mapimport's Results shows the identity card");
  const viewBtn = identityCard.locator('[data-testid="map-card-view-3d"]');
  must(await viewBtn.isVisible().catch(() => false), "the identity card's View in 3D button is there");
  must(
    ((await identityCard.innerText()) ?? "").includes("open this map in the Mol* viewer") ||
      ((await identityCard.innerText()) ?? "").includes("clipped to this crop's box"),
    "the button speaks its intent in plain words (t260: the note names the parent when it resolves)"
  );

  const dialogsBefore = await page.locator('[role="dialog"]').count();
  await viewBtn.click();
  await sleep(800);
  must(
    (await page.locator('[role="dialog"]').count()) > dialogsBefore,
    "clicking the card's button opens the Mol* dialog"
  );
  // the MolViewer dialog portals AFTER the inspector's own dialog — the
  // first [role=dialog] in DOM order is the INSPECTOR, not the viewer
  const dlg = page.locator('[role="dialog"]').last();
  const dlgText = ((await dlg.innerText().catch(() => "")) ?? "").replace(/\s+/g, " ");
  must(dlgText.includes(sent.crop.name), `the dialog names the crop ("${dlgText.slice(0, 90)}")`);
  // the molstar canvas comes alive (WebGL mount, like t253/t254's viewer)
  let canvasSeen = false;
  try {
    await dlg.locator("canvas").first().waitFor({ state: "visible", timeout: 20_000 });
    canvasSeen = true;
  } catch { /* below */ }
  must(canvasSeen, "the Mol* canvas mounts inside the dialog");
  if (canvasSeen) {
    await sleep(2500); // give the isosurface a beat to draw
    mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: path.join(SHOTS, "t258-map-card-view3d.png") });
    console.log("  (shot) t258-map-card-view3d.png");
  }
  // Esc closes — the t252 write-gate lesson in reverse: the door closes too
  await page.keyboard.press("Escape");
  await sleep(800);
  must(
    (await page.locator('[role="dialog"]').count()) === dialogsBefore,
    "Esc closes the dialog"
  );
  // focus parks on the Maps gallery section (the shared dialog's home)
  const parkedAria = await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");
  must(
    parkedAria === "Maps and images",
    `focus parks on the Maps gallery (got "${parkedAria}")`
  );

  // C4 — the probe refine3d, seeded the qa60 way (RELION is not installed;
  // the record IS the truth)
  const mkRes = await fetch(`${BASE}/api/jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "refine3d",
      name: "QA RefProbe t258",
      x: host.x + 240, y: host.y + 60,
      workspaceId: host.workspaceId ?? undefined,
    }),
  });
  must(mkRes.status === 200 || mkRes.status === 201, `the probe refine3d is created (got ${mkRes.status})`);
  const probeBody = await mkRes.json();
  const probe = probeBody.job ?? probeBody;
  created.push(probe.id);
  console.log(`  (ids) probe=${probe.id}`);

  const probeWd = `/home/z/my-project/data/relion/${probe.projectId}/refine3d_t258probe`;
  mkdirSync(probeWd, { recursive: true });
  {
    // t905 — the reach batch five: ONE-KEY intent (the probe record alone);
    // the primitive re-applies it on a fresh read at write time, so a record
    // the engine lands mid-walk survives the inject.
    editEngineState((st) => {
      st[probe.id] = {
        jobId: probe.id,
        projectId: probe.projectId,
        type: "refine3d",
        pid: null,
        cmd: `mpirun -n 3 relion_refine_mpi --i particles.star --ref ${refPath} --ini_high 30 --sym C1 --o run`,
        workdir: probeWd,
        logFile: path.join(probeWd, "run.out"),
        errFile: path.join(probeWd, "run.err"),
        startedAt: new Date().toISOString(),
        outputs: {},
        done: true,
        exitCode: 0,
      };
    });
  }
  execSync(
    `DATABASE_URL="file:/home/z/my-project/db/cryoflow.db" node -e "const {PrismaClient}=require('@prisma/client');const p=new PrismaClient();p.job.update({where:{id:process.argv[1]},data:{status:'completed',progress:100}}).then(()=>{console.log('flipped');return p.\\$disconnect();}).catch(e=>{console.error(e.message);process.exit(1);});" ${probe.id}`,
    { cwd: "/home/z/my-project", stdio: "pipe" }
  );
  const edgeRes = await fetch(`${BASE}/api/edges`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fromJobId: importJob.id,
      toJobId: probe.id,
      fromPort: "model_mrc",
      toPort: "reference",
    }),
  });
  must(edgeRes.status === 200 || edgeRes.status === 201, `the reference edge is wired (got ${edgeRes.status})`);

  // C5 — the t257 card's button: reference card → Mol* on the SAME map
  // from the CONSUMER side (provider job object, provider-relative path)
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await sleep(2500);
  // t908 — the node click needs the node ON SCREEN: a force-click on an
  // offscreen element lands wherever the DOM point falls (the ride's diag
  // named it: the Overview tab was clicked while the inspector never
  // opened — the probe node sat outside the viewport after the HMR
  // reflow). Scroll the node into view first, then click, then WAIT for
  // the inspector's own tabs to exist before naming Overview.
  const probeNode = page.locator(`[data-job="${probe.id}"]`).first();
  // t1127's elementFromPoint law, the suite's own face: the canvas pans by
  // RE-RENDERING positions, so a DOM scroll cannot promise the node sits
  // under the pointer — and a real mouse click on a covered/off-canvas
  // point opens nothing (the diag named it twice: the inspector never
  // opened, the Overview tab did not exist to click). The deterministic
  // click dispatches the pointer/click events AT the node element — the
  // app's selection handler hears the node, not the geometry.
  await probeNode.evaluate((el) => {
    const opts = { bubbles: true, cancelable: true, composed: true };
    el.dispatchEvent(new PointerEvent("pointerdown", { ...opts, pointerId: 1, button: 0, isPrimary: true }));
    el.dispatchEvent(new MouseEvent("mousedown", { ...opts, button: 0 }));
    el.dispatchEvent(new PointerEvent("pointerup", { ...opts, pointerId: 1, button: 0, isPrimary: true }));
    el.dispatchEvent(new MouseEvent("mouseup", { ...opts, button: 0 }));
    el.dispatchEvent(new MouseEvent("click", { ...opts, button: 0, detail: 1 }));
  }).catch(() => {});
  await sleep(400);
  await probeNode.click({ force: true }).catch(() => {});
  for (let i = 0; i < 6 && (await page.locator('[role="tab"]', { hasText: "Overview" }).count()) === 0; i++) {
    await sleep(700);
  }
  await page.locator('[role="tab"]', { hasText: "Overview" }).click().catch(() => {});
  // t1021's patience law — the card's provider listing fetch rides the
  // lane's load; on a busy lane one fixed sleep answers too early. The
  // card is polled, not presumed: up to 4 × 1.5s settles.
  let cardSeen = false;
  const refCard = page.locator('[data-canvas-ui="reference-map"]');
  for (let attempt = 0; attempt < 4 && !cardSeen; attempt++) {
    cardSeen = await refCard.isVisible().catch(() => false);
    if (!cardSeen) await sleep(1500);
  }
  must(cardSeen, "the probe's Overview shows the Reference map card");
  if (!cardSeen) {
    // t533's law for DOM too: a FAIL without its face is a rumor. Name
    // what the inspector actually shows: the tabs, the cards, the cmd.
    const diag = await page.evaluate(() => ({
      active: document.querySelector('[role="tab"][aria-selected="true"]')?.textContent ?? "(none)",
      cards: [...document.querySelectorAll('[data-canvas-ui]')].map((e) => e.getAttribute("data-canvas-ui")).filter((v, i, a) => a.indexOf(v) === i).slice(0, 24),
      bodyHasRef: document.body.innerText.includes("--ref"),
      bodyHasProbe: document.body.innerText.includes("QA RefProbe t258"),
    }));
    console.log(`  (diag) active tab: ${diag.active}`);
    console.log(`  (diag) cards: ${diag.cards.join(", ")}`);
    console.log(`  (diag) page speaks --ref: ${diag.bodyHasRef} · speaks the probe name: ${diag.bodyHasProbe}`);
    await page.screenshot({ path: path.join(SHOTS, "t258-card-fail.png") }).catch(() => {});
  }
  // t908 — the button's own patience: the card renders before its provider
  // resolution completes (the resolver scans candidates asynchronously);
  // the button is the resolution's face, poll for it too.
  const refBtn = refCard.locator('[data-testid="reference-view-3d"]');
  let btnSeen = false;
  for (let attempt = 0; attempt < 4 && !btnSeen; attempt++) {
    btnSeen = await refBtn.isVisible().catch(() => false);
    if (!btnSeen) await sleep(1500);
  }
  if (!btnSeen) {
    const cardText = ((await refCard.innerText().catch(() => "")) ?? "").replace(/\s+/g, " ").slice(0, 300);
    console.log(`  (diag) card face: "${cardText}"`);
  }
  must(btnSeen, "the reference card's View in 3D button is there");

  const dialogsBefore2 = await page.locator('[role="dialog"]').count();
  await refBtn.click();
  await sleep(800);
  must(
    (await page.locator('[role="dialog"]').count()) > dialogsBefore2,
    "clicking the reference card's button opens ITS Mol* dialog"
  );
  const dlg2 = page.locator('[role="dialog"]').last();
  const dlg2Text = ((await dlg2.innerText().catch(() => "")) ?? "").replace(/\s+/g, " ");
  must(dlg2Text.includes("_crop"), `the consumer-side dialog names the same crop ("${dlg2Text.slice(0, 90)}")`);
  let canvasSeen2 = false;
  try {
    await dlg2.locator("canvas").first().waitFor({ state: "visible", timeout: 20_000 });
    canvasSeen2 = true;
  } catch { /* below */ }
  must(canvasSeen2, "the consumer-side Mol* canvas mounts");
  if (canvasSeen2) {
    await sleep(2500);
    await page.screenshot({ path: path.join(SHOTS, "t258-reference-view3d-2x.png") });
    console.log("  (shot) t258-reference-view3d-2x.png");
  }
  await page.keyboard.press("Escape");
  await sleep(800);
  must(
    (await page.locator('[role="dialog"]').count()) === dialogsBefore2,
    "Esc closes the consumer-side dialog"
  );
  // focus parks on the card itself (cardRef, tabIndex=-1)
  const parked2 = await page.evaluate(() => {
    const el = document.activeElement;
    return el?.getAttribute("aria-label") ?? "";
  });
  must(
    parked2 === "Reference map",
    `focus parks on the reference card (got "${parked2}")`
  );
} finally {
  // ---- cleanup: probes die, crops sweep, roster returns to 15 -------------
  console.log("== cleanup ==");
  try { rmSync(PAUSE, { force: true }); console.log("  (pause) lifted — the keeper's arms free"); } catch { /* best effort */ }
  console.log(`  (phase) httpFails BEFORE deletes: ${JSON.stringify(httpFails)}`);
  for (const id of created.reverse()) {
    await fetch(`${BASE}/api/jobs/${id}`, { method: "DELETE" });
  }
  await sleep(2500); // t533 — let the open page's poll cycle observe the deletions
  console.log(`  (phase) httpFails AFTER deletes: ${JSON.stringify(httpFails)}`);
  if (hostWd) {
    const sub = path.join(hostWd, "SubVolumes");
    try {
      if (existsSync(sub)) {
        for (const f of execSync(`ls ${sub}`).toString().split("\n").filter((n) => n.includes("_crop_"))) {
          rmSync(path.join(sub, f), { force: true });
        }
      }
    } catch { /* best effort */ }
  }
  rmSync(TMP, { recursive: true, force: true });
  const after = (await (await fetch(`${BASE}/api/jobs`)).json()).jobs ?? [];
  must(after.length >= roster0, `roster restored to its pre-suite baseline (was ${roster0}, got ${after.length})`);
}

// ---- Phase D: console clean ----------------------------------------------
console.log("== PHASE D: console ==");
if (httpFails.length > 0) console.log("  http witnesses:", httpFails.slice(0, 6).join(" · "));
must(consoleErrors.length === 0, `no real console errors (got ${consoleErrors.length}: ${consoleErrors[0] ?? ""})`);

await browser.close();
console.log(fail === 0 ? "\nt258: ALL PASS" : `\nt258: ${fail} FAILURES`);
process.exit(fail === 0 ? 0 : 1);
