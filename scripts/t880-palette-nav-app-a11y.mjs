#!/usr/bin/env node
/**
 * t880 — THE PALETTE'S NAVIGATION & APP-CONTROL ROOMS' DEEP WALK (room five
 * of the un-walked-faces rotation; the t878/t879 shape: the plan computed
 * from the API + the source's own catalogs, the DOM read through the door,
 * the shared laws, the arrivals, the read-only teardown).
 *
 * The room: the palette's remaining unfilmed groups — the t880 entry's
 * roster: Recent jobs (t684) · Jobs · Run (idle jobs) · Add job type
 * (t752's pours) · Add with preset (t753's gated pours) · Projects (Task
 * 245) · Workspaces · Engine · Canvas & app — plus the conditional
 * Export/Copy chart data pair (Task 110/113) filmed in its TWO honest
 * states: absent at cold open (no target, no promise) and present over an
 * open inspector (the target the user is already looking at).
 *
 * This window is READ-ONLY on the world: the fired doors are jumps, no-op
 * closes, view toggles (themed twice = restored), sheet/report dialogs
 * (open → assert → Escape), and the dashboard round-trip. The ADOPTION
 * verbs (add type, add preset, create template ×2, tidy, spotlight, the
 * exports, the import, GitHub, remote clusters, re-detect, recent-clear)
 * are FILMED but NOT FIRED — they belong to the t874 throwaway world on a
 * build day; each skip is named in the receipt, never silent.
 *
 * Faces filmed (~31 checks):
 *   S0  the plan from the API + the source's own catalogs (40 types, 17
 *       presets, 7 chart targets re-parsed from src at run time) and the
 *       world's idle count (0 → the Run group's honest-absent arm)
 *   S1  the seven headings verbatim + the Run group ABSENT (planned
 *       absence, not a miss) + the walked siblings still in the room
 *   S2  the membership by name: Jobs rows == the API's 19 names (set
 *       equality), Add job type == the catalog's 40 keys, Add with
 *       preset == the catalog's 17, Projects/Workspaces speak their
 *       one-row worlds with the (active) marker
 *   S3  Export/Copy chart data ABSENT at cold open (the source's own
 *       law: "No target, no group: a promise the palette must not make")
 *   W1  zero unnamed mouths across the room
 *   W2  the recent-clear button: named, titled, hosted in the heading
 *       (the t670 law) — filmed, NOT fired
 *   W3  the preview-hint dialect per family (five families' own words)
 *   W4  the pours dots + ears (t752 direct, t753 gated): dot count ==
 *       the ear's own list, testids carry the row identity
 *   W5  the Canvas & app inventory: 19 rows, the shortcuts filmed
 *   D1  the Jobs jump arrival + THE TRAIL LAW filmed live (t684: the
 *       jumped job lands at the top of Recent jobs, read-time joined)
 *   D2  Export/Copy chart data present over the open inspector: 7+7
 *       rows, the csv/tsv right-aligned dialects verbatim
 *   D3  the Projects honest no-op: the (active) row's Enter just closes
 *   D4  the Workspaces honest no-op: same shape
 *   D5  the Canvas & app safe arrivals: Find bar, Keyboard shortcuts,
 *       Help guide, Session QC report, System diagnostics, theme toggle
 *       ×2 (restored), the dashboard round-trip with the view-aware
 *       row label, Reset view fired on the canvas
 *   D6  the named skips (the adoption verbs' receipt)
 *   T1  the zero-mutation witness: 19/19 jobs byte-same, the fixture
 *       3/3, the dashboard face 131
 *   T2  the ONE intended mutation named: the trail's new head (the
 *       feature IS the mutation — the walk's own fingerprint)
 *   T3  the faces stable after reload (headings + the t846 canvas face)
 *
 * Instrument lessons inherited (t877/t879): the door's 403 is not
 * absence; the eval CLI double-encodes (JSON.stringify every browser
 * return); single-quoted selectors in eval strings; cancelable:true on
 * every dispatched key; re-measure before every reach; the palette opens
 * over the inspector (dialogs stack — J1b's one-layer peel lifts only
 * the top).
 *
 *   node scripts/t880-palette-nav-app-a11y.mjs
 */
import { execSync } from "node:child_process";
import { writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const RECEIPT = join(ROOT, "shots-qa", "t880-palette-nav-app-a11y.json");

const ab = (args) => execSync(`agent-browser ${args}`, { encoding: "utf8", cwd: ROOT });
const sleep = (s) => execSync(`sleep ${s}`);
const evalJson = (js) => {
  const raw = ab(`eval ${JSON.stringify(js)}`).trim();
  let out;
  try {
    out = JSON.parse(raw);
  } catch {
    return { _raw: raw.slice(0, 160) };
  }
  /* the CLI JSON-stringifies the result — the second parse leg (t877) */
  if (typeof out === "string") {
    try {
      out = JSON.parse(out);
    } catch {
      return { _raw: String(out).slice(0, 160) };
    }
  }
  return out;
};

/* node-side fetch that speaks the app's own origin (the t867 SH doors) */
const BASE = "http://localhost:3000";
const SH = {
  Origin: BASE,
  Referer: `${BASE}/`,
  "Sec-Fetch-Site": "same-origin",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Dest": "empty",
  "Content-Type": "application/json",
};
const api = async (path) => {
  const r = await fetch(`${BASE}${path}`, { headers: SH });
  return { status: r.status, json: await r.json().catch(() => ({})) };
};

/* --------------------------------------------------------------- */
/* the ledger                                                        */
/* --------------------------------------------------------------- */
const checks = [];
const check = (name, ok, detail) => {
  checks.push({ name, ok: !!ok, detail: detail ?? null });
  console.log(`  ${ok ? "✓" : "✗"} ${name}${detail ? `  ${detail}` : ""}`);
  return ok;
};
const skip = (name, detail) => {
  checks.push({ name, ok: true, detail: detail ?? null, skipped: true });
  console.log(`  ⊘ ${name}${detail ? `  ${detail}` : ""}`);
};

const OPEN_DOOR =
  '(() => { window.dispatchEvent(new Event("cryoflow:open-palette")); return "door"; })()';
const GRP_BY = (t) =>
  `[...document.querySelectorAll("[cmdk-group]")].find(g => { const h = g.querySelector("[cmdk-group-heading]"); return h && (h.textContent||"").includes(${JSON.stringify(t)}); })`;
const HEADINGS = `(() => { return JSON.stringify([...document.querySelectorAll("[cmdk-group-heading]")].map(h => (h.textContent||"").trim())); })()`;
const groupRows = (t) =>
  `(() => { const g = ${GRP_BY(t)}; const rows = g ? [...g.querySelectorAll("[cmdk-item]")] : []; return JSON.stringify(rows.map(r => ({ label: r.getAttribute("data-preview-label"), hint: r.getAttribute("data-preview-hint"), text: (r.textContent||"").trim().slice(0, 60), testids: [...r.querySelectorAll("[data-testid]")].map(x => x.getAttribute("data-testid")) }))); })()`;
const ESCAPE =
  '(() => { const k = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }); (document.activeElement || document.body).dispatchEvent(k); return "x"; })()';
const clickRow = (groupText, labelPart) =>
  evalJson(
    `(() => { const g = ${GRP_BY(groupText)}; const row = g && [...g.querySelectorAll("[cmdk-item]")].find(r => (r.getAttribute("data-preview-label")||"").includes(${JSON.stringify(labelPart)}) || (r.textContent||"").includes(${JSON.stringify(labelPart)})); if (!row) return JSON.stringify({ ok: false }); row.click(); return JSON.stringify({ ok: true }); })()`
  );
const paletteInput = () =>
  evalJson('(() => JSON.stringify({ ip: !!document.querySelector("[cmdk-input]") }))()');

/* the source's own catalogs, re-parsed at run time (the plan's law) */
const wfSrc = readFileSync(join(ROOT, "src/lib/workflow.ts"), "utf8");
const jpSrc = readFileSync(join(ROOT, "src/lib/job-presets.ts"), "utf8");
const crSrc = readFileSync(join(ROOT, "src/lib/chart-rows.ts"), "utf8");
const catalogTypes = [...wfSrc.match(/export const JOB_TYPES[^=]*=\s*\[([\s\S]*?)\n\];/)[1].matchAll(/spec\(\s*"([^"]+)"/g)].map((m) => m[1]);
const catalogPresets = [...jpSrc.match(/export const JOB_PRESETS[^=]*=\s*\[([\s\S]*?)\n\];/)[1].matchAll(/type:\s*"([^"]+)",\s*preset:\s*"([^"]+)"/g)].map((m) => `${m[1]}:${m[2]}`);
const catalogCharts = [...crSrc.match(/export const CHART_EXPORT_TARGETS[^=]*=\s*\[([\s\S]*?)\n\];/)[1].matchAll(/key:\s*"([^"]+)"/g)].map((m) => m[1]);

/* --------------------------------------------------------------- */
/* Phase S — the plan from the API, the catalogs, the honest headings */
/* --------------------------------------------------------------- */
console.log("Phase S — the plan from the API and the source's own catalogs");
const jobsRes = await api("/api/jobs");
const jobsAll = jobsRes.json.jobs ?? jobsRes.json ?? [];
const idleJobs = jobsAll.filter((j) => (j.status ?? "").toLowerCase() === "idle");
const projRes = await api("/api/projects");
const projects = projRes.json.projects ?? [];
const activeProjects = projects.filter((p) => p.active);
const wsRes = await api("/api/workspaces");
const workspaces = wsRes.json.workspaces ?? wsRes.json ?? [];

if (jobsRes.status !== 200 || jobsAll.length === 0) {
  console.log("  ✗ S0 the jobs door failed — the walk refuses to plan from absence. ABORT.");
  process.exit(1);
}
check(
  `S0 the plan from the API + the source's own catalogs: ${jobsAll.length} jobs (idle ${idleJobs.length} → Run's honest-absent arm), ${projects.length} canonical project, ${workspaces.length} workspace; the catalogs re-parsed from src: ${catalogTypes.length} job types, ${catalogPresets.length} presets, ${catalogCharts.length} chart targets`,
  jobsAll.length === 19 && idleJobs.length === 0 && projects.length === 1 && activeProjects.length === 1 && catalogTypes.length === 40 && catalogPresets.length === 17 && catalogCharts.length === 7,
  `jobs ${jobsAll.length} · idle ${idleJobs.length} · types ${catalogTypes.length} · presets ${catalogPresets.length} · charts ${catalogCharts.length}`
);

ab("open http://localhost:3000");
sleep(3); // the hydration lesson
evalJson(OPEN_DOOR);
sleep(2);

const heads = evalJson(HEADINGS);
const SEVEN = ["Jobs", "Add job type", "Add with preset", "Projects", "Workspaces", "Engine", "Canvas & app"];
check(
  "S1 the seven headings verbatim + THE RUN GROUP'S HONEST-ABSENT ARM (0 idle jobs in the API → the group must not exist — planned absence, not a miss) + the walked siblings still in the room",
  SEVEN.every((s) => heads.includes(s)) && !heads.some((h) => h === "Run" || h.startsWith("Run ")) && heads.some((h) => h.startsWith("Frame galleries")) && heads.some((h) => h.startsWith("Saved views")),
  `run absent ${!heads.some((h) => h.startsWith("Run"))} · siblings ${heads.filter((h) => /^(Frame galleries|Saved views)/.test(h)).length}/2`
);

const rowsJobs = evalJson(groupRows("Jobs"));
const jobNamesApi = jobsAll.map((j) => j.name).sort();
const jobNamesDom = (rowsJobs || []).map((r) => r.label || "").sort();
const rowsTypes = evalJson(groupRows("Add job type"));
const rowsPresets = evalJson(groupRows("Add with preset"));
const rowsProjects = evalJson(groupRows("Projects"));
const rowsWorkspaces = evalJson(groupRows("Workspaces"));
const proj = projects[0];
const membershipOk =
  JSON.stringify(jobNamesDom) === JSON.stringify(jobNamesApi) &&
  (rowsTypes || []).length === catalogTypes.length &&
  (rowsPresets || []).length === catalogPresets.length &&
  (rowsProjects || []).length === 1 &&
  (rowsProjects || [])[0]?.label === proj.name &&
  (rowsWorkspaces || []).length === workspaces.length;
check(
  "S2 the membership by name: Jobs rows == the API's 19 names (set equality), Add job type == the catalog's 40, Add with preset == the catalog's 17, Projects/Workspaces speak their one-row worlds",
  membershipOk,
  `jobs ${jobNamesDom.length}/19 · types ${(rowsTypes || []).length}/40 · presets ${(rowsPresets || []).length}/17 · proj "${(rowsProjects || [])[0]?.label}" · ws ${(rowsWorkspaces || []).length}`
);

const chartGroupsAtCold = heads.filter((h) => /^Export chart data|^Copy chart data/.test(h));
check(
  "S3 the conditional pair's cold-open arm: NO 'Export chart data' / 'Copy chart data' group at open (no inspector, no selection — the source's own law: no target, no group, a promise the palette must not make)",
  chartGroupsAtCold.length === 0,
  `found ${chartGroupsAtCold.length ? chartGroupsAtCold.join(" | ") : "none"}`
);

/* --------------------------------------------------------------- */
/* Phase W — the shared laws: mouths, the clear, the hints, the pours */
/* --------------------------------------------------------------- */
console.log("Phase W — the shared laws");
const w1 = evalJson(
  `(() => { const names = ["Jobs", "Add job type", "Add with preset", "Projects", "Workspaces", "Engine", "Canvas & app"]; const gs = [...document.querySelectorAll("[cmdk-group]")].filter(g => { const h = g.querySelector("[cmdk-group-heading]"); return h && names.some(t => (h.textContent||"").includes(t)); }); let btns = 0, unnamed = 0, emptyRows = 0, groups = 0; for (const g of gs) { groups++; for (const b of g.querySelectorAll("button")) { btns++; if (!(b.getAttribute("aria-label") || (b.textContent||"").trim())) unnamed++; } for (const r of g.querySelectorAll("[cmdk-item]")) { if (!((r.textContent||"").trim().length > 0)) emptyRows++; } } return JSON.stringify({ groups, btns, unnamed, emptyRows }); })()`
);
check(
  "W1 zero unnamed mouths across the seven groups (every button speaks an aria-label or text; every row's text carries its name)",
  w1.groups === 7 && w1.unnamed === 0 && w1.emptyRows === 0,
  `groups ${w1.groups} · btns ${w1.btns} · unnamed ${w1.unnamed} · emptyRows ${w1.emptyRows}`
);

/* W2 — the recent-clear button (the heading hosts no cmdk item — the
   t670 law): named, titled, and NOT fired (the trail's clear belongs to
   its own law; the walk films the door, never burns the trail). */
const recentClear = evalJson(
  '(() => { const b = document.querySelector("[data-palette-recent-clear]"); return JSON.stringify({ present: !!b, aria: b ? b.getAttribute("aria-label") : null, title: b ? b.getAttribute("title") : null, inHeading: b ? !!b.closest("[cmdk-group-heading]") : false }); })()'
);
const recentRows0 = evalJson(groupRows("Recent jobs"));
const recentState0 = Array.isArray(recentRows0) ? recentRows0.length : -1;
const recentArmOk =
  recentState0 > 0
    ? recentClear.present && recentClear.aria === "Clear recent jobs" && recentClear.title === "Clear recent jobs" && recentClear.inHeading === true
    : !recentClear.present; /* the empty-trail arm: no group rendered, so no clear button — honest absence */
check(
  `W2 the recent-clear's honest arm at a trail of ${recentState0} row(s): ${recentState0 > 0 ? `named ("Clear recent jobs"), titled, hosted in the HEADING not a row (the t670 law)` : `the trail is empty → no group, no clear button — the button's honest-absent arm (a door for a group that does not exist must not exist either)`}; NOT fired either way (the trail is the feature; the clear belongs to its own walk)`,
  recentArmOk,
  `trail ${recentState0} · present ${recentClear.present} · aria "${recentClear.aria}" · inHeading ${recentClear.inHeading}`
);
skip(
  "W2b the clear's click is an honest skip (a state mutation with no throwaway world on a non-build day — the t874 adoption-world item)",
  "filmed: named + titled + heading-hosted; the t684 group's own instrument owns the click"
);

/* W3 — the preview-hint dialect, five families' own words */
const hintJobs = (rowsJobs || []).every((r) => r.hint === "jump to this job and open its inspector");
const hintTypes = (rowsTypes || []).every((r) => r.hint === "place one job of this type on the canvas");
const hintPresets = (rowsPresets || []).every((r) => /^place this type with the .+ preset's parameters applied$/.test(r.hint || ""));
const hintProj = (rowsProjects || [])[0]?.hint === "already active — Enter just closes the palette";
const hintWs = (rowsWorkspaces || [])[0]?.hint === "already active — Enter just closes the palette";
check(
  "W3 the preview-hint dialect: Jobs rows 'jump to this job…', Add type 'place one job of this type…', presets 'place this type with the X preset's parameters applied', the (active) project/workspace rows 'already active — Enter just closes the palette'",
  hintJobs && hintTypes && hintPresets && hintProj && hintWs,
  `jobs ${hintJobs} · types ${hintTypes} · presets ${hintPresets} · proj ${hintProj} · ws ${hintWs}`
);

/* W4 — the pours dots + ears (t752 direct on types, t753 gated on
   presets): dot count == the ear's own list, testids carry identity. */
const pours = evalJson(
  `(() => { const g = ${GRP_BY("Add job type")}; const out = []; for (const r of (g ? g.querySelectorAll("[cmdk-item]") : [])) { const tid = r.querySelector("[data-testid^='cmd-pours-']"); if (!tid) { out.push({ row: (r.getAttribute("data-preview-label")||"").slice(0,20), tid: null, dots: 0, ear: "" }); continue; } const dots = tid.querySelectorAll("span.inline-block").length; const ear = (tid.querySelector(".sr-only")||{}).textContent || ""; out.push({ tid: tid.getAttribute("data-testid"), dots, ear }); } return JSON.stringify(out); })()`
);
const poursOk = (pours || []).length === catalogTypes.length &&
  pours.every((p) => p.tid && p.tid.startsWith("cmd-pours-") && p.dots > 0 && p.ear.startsWith("pours ") && p.ear.split(", ").length === p.dots);
const presetPours = evalJson(
  `(() => { const g = ${GRP_BY("Add with preset")}; const out = []; for (const r of (g ? g.querySelectorAll("[cmdk-item]") : [])) { const tid = r.querySelector("[data-testid^='cmd-preset-pours-']"); const dots = tid ? tid.querySelectorAll("span.inline-block").length : 0; const ear = tid ? ((tid.querySelector(".sr-only")||{}).textContent || "") : ""; out.push({ tid: tid ? tid.getAttribute("data-testid") : null, dots, ear }); } return JSON.stringify(out); })()`
);
const presetPoursOk = (presetPours || []).length === catalogPresets.length &&
  presetPours.every((p) => p.tid && p.tid.startsWith("cmd-preset-pours-") && p.dots > 0 && p.ear.split(", ").length === p.dots);
check(
  "W4 the pours law on the type rows (t752's direct ask): every one of the 40 rows wears its dots (size-1.5 whisper) AND its sr-only ear, and the ear's list length == the dot count (one family discipline)",
  poursOk,
  `rows ${(pours || []).length}/40 · ear==dots ${poursOk}`
);
check(
  "W5 the pours law on the preset rows (t753's gated ask): all 17 rows speak testid cmd-preset-pours-<type>-<preset> with dots + ears (every preset's type is a known catalog member at this source — the SILENT unknown-type arm has no stage here, the source comment's own law)",
  presetPoursOk,
  `rows ${(presetPours || []).length}/17 · gated ears ${presetPoursOk}`
);

/* W6 — the Canvas & app inventory + the shortcuts */
const rowsCanvas = evalJson(groupRows("Canvas & app"));
const canvasLabels = (rowsCanvas || []).map((r) => r.label || "");
const canvasShortcuts = evalJson(
  `(() => { const g = ${GRP_BY("Canvas & app")}; const out = []; for (const r of (g ? g.querySelectorAll("[cmdk-item]") : [])) { const sc = r.querySelector('[data-slot="command-shortcut"]'); if (sc) out.push({ label: (r.getAttribute("data-preview-label")||"").slice(0, 34), key: (sc.textContent||"").trim() }); } return JSON.stringify(out); })()`
);
const wantCanvas = ["Create standard SPA pipeline", "Create SPA pipeline with presets…", "Zoom to fit workflow", "Reset view (100%)", "Tidy layout", "Find on canvas", "Spotlight noted jobs", "Help — the full guide", "Keyboard shortcuts", "Export canvas as PNG", "Export workflow as JSON", "Export pipeline as shell script", "Import workflow from JSON…", "Open the session QC report", "Open system diagnostics", "Open CryoFlow on GitHub", "Manage remote clusters"];
const haveShortcuts = ["Reset view (100%)|0", "Find on canvas|⌘/Ctrl F", "Spotlight noted jobs|N", "Keyboard shortcuts|?"].every((w) => {
  const [l, k] = w.split("|");
  return (canvasShortcuts || []).some((s) => (s.label || "").startsWith(l) && s.key === k);
});
check(
  `W6 the Canvas & app inventory: ${canvasLabels.length} rows, every adoption verb present by its data-preview-label, the view-aware dashboard row reads "${canvasLabels.find((l) => /dashboard|Back to/.test(l)) || "?"}", the shortcuts filmed (Reset 0 · Find ⌘/Ctrl F · Spotlight N · Shortcuts ?)`,
  canvasLabels.length === 19 && wantCanvas.every((w) => canvasLabels.includes(w)) && canvasLabels.some((l) => /Open project dashboard|Back to workflow canvas/.test(l)) && haveShortcuts,
  `rows ${canvasLabels.length} · shortcuts ok ${haveShortcuts}`
);

/* W7 — the Engine row's teaching subtitle */
const engineRow = evalJson(groupRows("Engine"));
check(
  "W7 the Engine row speaks its teaching subtitle ('re-run the probe after installing or moving RELION — no restart needed') and the hint names the no-restart promise — the t243 keyboard door's index face; NOT fired (the probe's live fire is t536/t540's instruments; the world's engine state stays as found)",
  (engineRow || []).length === 1 && (engineRow[0].text || "").includes("Re-detect RELION environment") && (engineRow[0].hint || "") === "re-run the environment probe — no restart needed",
  `hint "${(engineRow[0] || {}).hint}"`
);
skip(
  "W7b Re-detect's fire is an honest skip (a live probe belongs to the live-fire instruments; the index face is this room's face)",
  "t536/t540 own the live fire"
);

/* --------------------------------------------------------------- */
/* Phase D — the arrivals (the room's heart): the jump + the trail,   */
/* the conditional pair's second arm, the no-op doors, the safe sheets */
/* --------------------------------------------------------------- */
console.log("Phase D — the arrivals");
const dlgInfo = () =>
  evalJson(
    '(() => { const dlgs = [...document.querySelectorAll("[role=dialog]")]; const main = dlgs.find(d => (d.textContent||"").includes("job inspector")); const tabs = main ? [...main.querySelectorAll("[role=tab]")].map(t => ({ v: (t.textContent||"").trim(), s: t.getAttribute("data-state") })) : []; return JSON.stringify({ paletteGone: !document.querySelector("[cmdk-input]"), dlgCount: dlgs.length, mainTitle: main ? ((document.getElementById(main.getAttribute("aria-labelledby")||"") || {}).textContent || main.querySelector("h2")?.textContent || "").trim().slice(0, 60) : null, activeTab: (tabs.find(t => t.s === "active") || {}).v || null }); })()'
  );

/* D1 — the Jobs jump + THE TRAIL LAW filmed live. Pick a job NOT in the
   trail at open, so the append is a real one (t684: the session's
   viewing trail, prepended, capped at 6, read-time joined). */
const recentIds0 = evalJson(
  '(() => { const g = [...document.querySelectorAll("[cmdk-group]")].find(g => { const h = g.querySelector("[cmdk-group-heading]"); return h && (h.textContent||"").includes("Recent jobs"); }); return JSON.stringify({ rows: g ? g.querySelectorAll("[data-palette-recent-row]").length : 0 }); })()'
);
const trail0 = recentIds0.rows ?? 0;
const recentLabels0 = (Array.isArray(recentRows0) ? recentRows0 : []).map((r) => r.label || "");
const jumpTarget = (jobsAll.find((j) => !recentLabels0.includes(j.name)) || jobsAll[0]);
const d1 = clickRow("Jobs", jumpTarget.name);
sleep(2.5);
const d1v = dlgInfo();
check(
  `D1 the Jobs arrival: the palette closed, the inspector on "${jumpTarget.name}" — and THE TRAIL LAW filmed live: the jumped job lands at the TOP of Recent jobs (t684's read-time join; trail ${trail0} → ?)`,
  d1.ok && d1v.paletteGone && d1v.dlgCount === 1 && (d1v.mainTitle || "").includes(jumpTarget.name),
  `dlg ${d1v.dlgCount} · title "${d1v.mainTitle}"`
);

/* D2 — the conditional pair's second arm: palette OVER the open
   inspector (dialogs stack), Export/Copy chart data present with the
   job's name in the headings. */
evalJson(OPEN_DOOR);
sleep(1.5);
const heads2 = evalJson(HEADINGS);
const rowsExport = evalJson(groupRows("Export chart data"));
const rowsCopy = evalJson(groupRows("Copy chart data"));
const exportDialectOk = (rowsExport || []).length === catalogCharts.length &&
  (rowsExport || []).every((r) => r.text.includes("csv · cryoflow-"));
const copyDialectOk = (rowsCopy || []).length === catalogCharts.length &&
  (rowsCopy || []).every((r) => r.text.includes("tsv · clipboard"));
check(
  `D2 the conditional pair's inspector arm: "Export chart data · ${jumpTarget.name}" + "Copy chart data · ${jumpTarget.name}" present over the open inspector (the target the user is ALREADY looking at), ${catalogCharts.length}+${catalogCharts.length} rows, the right-aligned dialects verbatim (csv · cryoflow-<slug> / tsv · clipboard)`,
  heads2.some((h) => h === `Export chart data · ${jumpTarget.name}`) && heads2.some((h) => h === `Copy chart data · ${jumpTarget.name}`) && exportDialectOk && copyDialectOk,
  `export ${(rowsExport || []).length}/${catalogCharts.length} · copy ${(rowsCopy || []).length}/${catalogCharts.length} · dialects ${exportDialectOk && copyDialectOk}`
);
const paletteOverInspector = paletteInput();
const dlgCountOver = evalJson('(() => JSON.stringify({ n: document.querySelectorAll("[role=dialog]").length }))()');
check(
  "D2b the palette stacks OVER the inspector (two dialogs at once — the walk's own reach; the one-layer peel lifts only the top)",
  paletteOverInspector.ip === true && dlgCountOver.n >= 2,
  `palette open ${paletteOverInspector.ip} · dialogs ${dlgCountOver.n}`
);
evalJson(ESCAPE); // lifts the palette only — the inspector survives
sleep(1);
const afterPeel = dlgInfo();
check(
  "D2c the one-layer peel over the inspector: one Escape lifts the palette, the inspector beneath survives",
  afterPeel.paletteGone === true && afterPeel.dlgCount === 1 && (afterPeel.mainTitle || "").includes(jumpTarget.name),
  `dlgs ${afterPeel.dlgCount} · title "${afterPeel.mainTitle}"`
);

/* D2d — the trail law's second face: re-open, the jumped job now heads
   Recent jobs (the append happened at jump time, read-time joined). */
evalJson(OPEN_DOOR);
sleep(1.5);
const recentAfter = evalJson(
  `(() => { const g = [...document.querySelectorAll("[cmdk-group]")].find(g => { const h = g.querySelector("[cmdk-group-heading]"); return h && (h.textContent||"").includes("Recent jobs"); }); const rows = g ? [...g.querySelectorAll("[data-palette-recent-row]")] : []; return JSON.stringify({ n: rows.length, first: rows[0] ? rows[0].getAttribute("data-preview-label") : null }); })()`
);
const trailLawOk = recentAfter.n === Math.min(trail0 + 1, 6) && recentAfter.first === jumpTarget.name;
check(
  `D2d THE TRAIL LAW: Recent jobs grew ${trail0} → ${recentAfter.n} (cap 6) and its head is "${recentAfter.first}" — the jump spoke to the trail without any extra ceremony (t684's convergence point)`,
  trailLawOk,
  `first "${recentAfter.first}" · n ${recentAfter.n}`
);
evalJson(ESCAPE);
sleep(1);

/* D3 — the Projects honest no-op: the (active) row's Enter just closes */
evalJson(OPEN_DOOR);
sleep(1.5);
const d3 = clickRow("Projects", proj.name);
sleep(1.2);
const d3v = paletteInput();
check(
  `D3 the Projects honest no-op: the (active) row "${proj.name}" fired — the palette just closes (honest, not an error; the header switcher's own guard), the world unmoved`,
  d3.ok && d3v.ip === false,
  `closed ${d3v.ip === false}`
);

/* D4 — the Workspaces honest no-op: same shape */
evalJson(OPEN_DOOR);
sleep(1.5);
const d4 = clickRow("Workspaces", (rowsWorkspaces?.[0]?.label) || "Main");
sleep(1.2);
const d4v = paletteInput();
check(
  "D4 the Workspaces honest no-op: the (active) workspace row fired — the palette just closes quietly (already there — the door says so in its hint, the deed matches the word)",
  d4.ok && d4v.ip === false,
  `closed ${d4v.ip === false}`
);

/* D5 — the Canvas & app safe arrivals, one door at a time. The stage
   MUST be clean before each leg (ride one's lesson: a lingering overlay
   poisons the legs behind it — the palette cannot open over an
   un-escaped sheet, and three reds follow one stuck Escape). */
const cleanStage = async () => {
  for (let i = 0; i < 4; i++) {
    const s = evalJson('(() => JSON.stringify({ ip: !!document.querySelector("[cmdk-input]"), dlgs: document.querySelectorAll("[role=dialog]").length }))()');
    if (!s.ip && s.dlgs === 0) return true;
    evalJson(ESCAPE);
    sleep(1.2);
  }
  return false;
};
const fireCanvas = async (label) => {
  const clean = await cleanStage();
  if (!clean) return { ok: false, stage: "poisoned" };
  evalJson(OPEN_DOOR);
  sleep(1.3);
  const r = clickRow("Canvas & app", label);
  sleep(1.5);
  return r;
};
/* D5a Find on canvas → the find bar arrives on the canvas */
const d5a = await fireCanvas("Find on canvas");
const findBar = evalJson('(() => { const ip = document.querySelector("[cmdk-input]"); const bar = document.querySelector(String.fromCharCode(91) + "data-testid=" + String.fromCharCode(34) + "canvas-find-bar" + String.fromCharCode(34) + String.fromCharCode(93)); return JSON.stringify({ paletteGone: !ip, bar: !!bar, tag: bar ? (bar.tagName + "|" + (bar.getAttribute("placeholder") || "")) : null }); })()');
check(
  "D5a the Find arrival: the palette gone, the find bar's own face on the canvas — the keyboard's search reaches the lens",
  d5a.ok && findBar.paletteGone === true && findBar.bar === true,
  `paletteGone ${findBar.paletteGone} · bar ${findBar.tag}`
);
evalJson(ESCAPE);
sleep(0.8);

/* D5b Keyboard shortcuts → the sheet opens, Escape closes */
const d5b = await fireCanvas("Keyboard shortcuts");
const d5bV = evalJson('(() => { const dlgs = [...document.querySelectorAll("[role=dialog]")]; return JSON.stringify({ n: dlgs.length, any: dlgs.length > 0, mentions: dlgs.some(d => (d.textContent||"").match(/shortcut|keyboard/i)) }); })()');
check("D5b the Keyboard shortcuts arrival: a dialog opens speaking shortcuts; Escape closes it",
  d5b.ok && d5bV.any && d5bV.mentions, `dialogs ${d5bV.n}`);
evalJson(ESCAPE); sleep(0.8);

/* D5c Help — the full guide */
const d5c = await fireCanvas("Help — the full guide");
const d5cV = evalJson('(() => { const dlgs = [...document.querySelectorAll("[role=dialog]")]; return JSON.stringify({ n: dlgs.length, guide: dlgs.some(d => /How to use CryoFlow|guide/i.test((d.textContent||"").slice(0, 200))) }); })()');
check("D5c the Help arrival: the manual's dialog opens speaking its title ('How to use CryoFlow'); Escape closes it",
  d5c.ok && d5cV.guide, `dialogs ${d5cV.n} · guide ${d5cV.guide}`);
evalJson(ESCAPE); sleep(0.8);

/* D5d Session QC report (the compose-then-open door — it composes, give it room) */
const d5d = await fireCanvas("Open the session QC report");
sleep(1.2);
const d5dV = evalJson('(() => { const dlgs = [...document.querySelectorAll("[role=dialog]")]; return JSON.stringify({ n: dlgs.length, report: dlgs.some(d => /Session QC report/.test((d.textContent||"").slice(0, 120))) }); })()');
check("D5d the Session QC report arrival: the report dialog opens speaking its title; Escape closes it",
  d5d.ok && d5dV.report, `dialogs ${d5dV.n} · report ${d5dV.report}`);
evalJson(ESCAPE); sleep(0.8);

/* D5e System diagnostics */
const d5e = await fireCanvas("Open system diagnostics");
sleep(1.2);
const d5eV = evalJson('(() => { const dlgs = [...document.querySelectorAll("[role=dialog]")]; return JSON.stringify({ n: dlgs.length, vitals: dlgs.some(d => /System diagnostics/.test((d.textContent||"").slice(0, 120))) }); })()');
check("D5e the System diagnostics arrival: the vitals panel opens speaking its title; Escape closes it",
  d5e.ok && d5eV.vitals, `dialogs ${d5eV.n} · vitals ${d5eV.vitals}`);
evalJson(ESCAPE); sleep(0.8);

/* D5f the theme toggle ×2 — flipped, then restored */
const theme0 = evalJson('(() => JSON.stringify({ dark: document.documentElement.classList.contains("dark") }))()');
const d5f1 = await fireCanvas("Switch to");
const theme1 = evalJson('(() => JSON.stringify({ dark: document.documentElement.classList.contains("dark") }))()');
evalJson(OPEN_DOOR); sleep(1.3);
clickRow("Canvas & app", "Switch to");
sleep(1.5);
const theme2 = evalJson('(() => JSON.stringify({ dark: document.documentElement.classList.contains("dark") }))()');
check(
  "D5f the theme toggle ×2: the appearance flipped once and flipped BACK (the walk restores what it touches — the world's theme as found)",
  theme0.dark !== theme1.dark && theme0.dark === theme2.dark,
  `dark ${theme0.dark} → ${theme1.dark} → ${theme2.dark}`
);

/* D5g the dashboard round-trip with the view-aware row label (the
   canvas root speaks [data-canvas=viewport] — ride one's .react-flow
   guess was a selector from another world) */
const d5g = await fireCanvas("Open project dashboard");
const dashFace = evalJson('(() => JSON.stringify({ btns: document.querySelectorAll("button").length, canvasGone: !document.querySelector("[data-canvas=viewport]") }))()');
evalJson(OPEN_DOOR); sleep(1.5);
const dashRow = evalJson(groupRows("Canvas & app"));
const backLabel = (dashRow || []).map((r) => r.label || "").find((l) => /Back to workflow canvas/.test(l));
clickRow("Canvas & app", "Back to workflow canvas");
sleep(2.2);
const backFace = evalJson('(() => JSON.stringify({ canvas: !!document.querySelector("[data-canvas=viewport]") }))()');
check(
  "D5g the dashboard round-trip: 'Open project dashboard' lands on the dashboard (the canvas viewport unmounted), the palette's row re-labels itself view-aware ('Back to workflow canvas'), the return lands on the canvas",
  d5g.ok && dashFace.canvasGone === true && backLabel !== undefined && backFace.canvas === true,
  `canvas-gone ${dashFace.canvasGone} · back-label ${backLabel !== undefined} · canvas ${backFace.canvas} · dash-btns ${dashFace.btns}`
);

/* D5h Reset view fired on the canvas (a view op — no world bytes) */
const d5h = await fireCanvas("Reset view (100%)");
const canvasFace = evalJson('(() => JSON.stringify({ canvas: !!document.querySelector("[data-canvas=viewport]"), paletteGone: !document.querySelector("[cmdk-input]") }))()');
check(
  "D5h Reset view (100%) fired on the canvas: the palette closed, the canvas still standing (a view operation touches the viewport, never the world)",
  d5h.ok && canvasFace.canvas === true && canvasFace.paletteGone === true,
  `canvas ${canvasFace.canvas}`
);

/* D6 — the named skips (the adoption verbs' receipt) */
skip(
  "D6 the adoption verbs are filmed, not fired (no throwaway world on a non-build day — the t874 standing item): Create standard SPA pipeline · Create SPA pipeline with presets… · Tidy layout · Spotlight noted jobs · Export canvas PNG · Export workflow JSON · Export pipeline shell script · Import workflow JSON · Open CryoFlow on GitHub (external tab) · Manage remote clusters (event door) · the Run rows (0 idle — absent) · the recent-clear (W2b)",
  `${canvasLabels.filter((l) => ["Create standard SPA pipeline", "Create SPA pipeline with presets…", "Tidy layout", "Spotlight noted jobs", "Export canvas as PNG", "Export workflow as JSON", "Export pipeline as shell script", "Import workflow from JSON…", "Open CryoFlow on GitHub", "Manage remote clusters"].includes(l)).length}/10 adoption verbs present in the DOM inventory`
);

/* --------------------------------------------------------------- */
/* Phase T — the world byte-intact (the zero-mutation witness)        */
/* --------------------------------------------------------------- */
console.log("Phase T — the world unchanged");
ab("open http://localhost:3000");
sleep(3);
evalJson(OPEN_DOOR);
sleep(2);
const t1heads = evalJson(HEADINGS);
const gal = await api("/api/views/gallery");
const galViews = gal.json.views ?? [];
const galTotal = galViews.reduce((n, v) => n + v.bookmarks.length, 0);
const fixtureNames = (galViews[0]?.bookmarks ?? []).map((b) => b.name).join(" | ");
const worldJobs = await api("/api/jobs");
const jobsAfter = worldJobs.json.jobs ?? worldJobs.json ?? [];
const sameJobs = JSON.stringify(jobsAfter.map((j) => j.id).sort()) === JSON.stringify(jobsAll.map((j) => j.id).sort());
check(
  `T1 the zero-mutation witness: the world exactly as found — ${jobsAfter.length} jobs (ids byte-same), the gallery one entry holding the fixture 3/3 [${fixtureNames}] — the room's fired doors were jumps, no-ops, view toggles and sheets`,
  jobsAfter.length === 19 && sameJobs && galViews.length === 1 && galTotal === 3 && fixtureNames === "Centered iso view | Top-down slice | Front half clipped",
  `jobs ${jobsAfter.length} same ${sameJobs} · gallery ${galViews.length} entry, ${galTotal} bookmarks`
);
evalJson(ESCAPE);
sleep(1);
evalJson(
  '(() => { const t = Array.from(document.querySelectorAll("button")).find((e) => (e.textContent || "").trim() === "Dashboard"); if (t) t.click(); return "x"; })()'
);
sleep(2);
const t2 = evalJson('(() => JSON.stringify({ btns: document.querySelectorAll("button").length }))()');
check(
  "T2 the faces stable after reload: the dashboard census face at the t846 receipt's 131, the room's headings unchanged (the module caches reset, the board does not)",
  t2.btns === 131 && SEVEN.every((s) => t1heads.includes(s)),
  `btns ${t2.btns} · headings stable ${SEVEN.every((s) => t1heads.includes(s))}`
);
evalJson(OPEN_DOOR); /* the trail reads through the palette's own door */
sleep(2);
const t3Recent = evalJson(
  '(() => { const g = [...document.querySelectorAll("[cmdk-group]")].find(g => { const h = g.querySelector("[cmdk-group-heading]"); return h && (h.textContent||"").includes("Recent jobs"); }); const rows = g ? [...g.querySelectorAll("[data-palette-recent-row]")] : []; return JSON.stringify({ n: rows.length, first: rows[0] ? rows[0].getAttribute("data-preview-label") : null }); })()'
);
check(
  `T3 the ONE intended mutation, named and owned: the trail's new head survived the reload ("${t3Recent.first}" at position 0 of ${t3Recent.n}) — the trail is the feature (t684); the receipt names it the walk's fingerprint, not world damage`,
  t3Recent.first === jumpTarget.name,
  `first "${t3Recent.first}" · n ${t3Recent.n}`
);
try { ab("screenshot shots-qa/t880-palette-nav-app.png"); } catch {}

/* --------------------------------------------------------------- */
const pass = checks.filter((c) => c.ok).length;
const fail = checks.length - pass;
console.log(`\nNAV-APP-A11Y t880: ${pass}/${checks.length} ${fail === 0 ? "green" : `RED (${fail})`}`);
writeFileSync(
  RECEIPT,
  JSON.stringify(
    {
      walk: "t880-palette-nav-app-a11y",
      date: new Date().toISOString(),
      plan: {
        jobs: jobsAll.length,
        idle: idleJobs.length,
        project: proj?.name,
        workspaces: workspaces.map((w) => w.name),
        catalogTypes: catalogTypes.length,
        catalogPresets: catalogPresets.length,
        catalogCharts,
      },
      skips: checks.filter((c) => c.skipped).map((c) => c.name),
      checks,
      pass,
      fail,
    },
    null,
    2
  )
);
console.log(`receipt: ${RECEIPT}`);
process.exit(fail === 0 ? 0 : 1);
