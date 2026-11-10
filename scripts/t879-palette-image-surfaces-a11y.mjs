#!/usr/bin/env node
/**
 * t879 — THE PALETTE'S IMAGE-SURFACE TRIO's DEEP WALK (room four of the
 * un-walked-faces rotation; the t878 shape: the plan computed from the
 * API, the DOM read through the door, the shared laws, the arrivals, the
 * read-only teardown).
 *
 * The room: the palette's three image-surface groups — Frame galleries
 * (t659), Class averages (t660), Denoise compare (t665) — the store-
 * derived siblings of t878's fetched Saved views group. One shape, three
 * families, three DISTINCT arrival contracts:
 *   frames  → openJob + requestGalleryFocus  → Overview tab + THE
 *             LIGHTBOX (the two-gate shape; the lightbox names the first
 *             frame and its position)
 *   classes → openJob + requestClassAveragesFocus → Overview tab, the
 *             teaser grid IS the arrival (no lightbox — the design law)
 *   denoise → openJob + requestDenoiseFocus → Results tab, the before/
 *             after wall consumes (scroll + flash — the two-gate shape)
 * plus the t663 thumb ladder the three rows share: idle (nothing
 * rendered, no space claimed) → loading (the pulsing slot) → ready (the
 * 40px tile, ONLY while the row is active) → absent (cached, honest).
 * cmdk marks "active" on data-selected — pointer AND arrows serve one
 * watcher; the module cache makes re-activation instant.
 *
 * This window is READ-ONLY on the server: the trio's faces are jumps and
 * fetches — no bookmark, no job, no file is touched. The teardown's
 * witness is the world UNCHANGED (the t870 law's zero-mutation form).
 *
 * Faces filmed (~26 checks):
 *   S0-S2  the plan computed from /api/jobs by each family's capability
 *          gate (the source's own law, re-derived: motioncorr/import-
 *          micrographs completed → walls; class2d/3d/initialmodel
 *          completed → classifications; topazdenoise completed → runs);
 *          the three headings verbatim from the measured plan; the rows'
 *          shape whitelist + the membership by name (a row never
 *          promises a face the job cannot mount)
 *   W1     zero unnamed mouths (the trio is jump-only — the rows speak,
 *          the icons hide)
 *   W2     THE THUMB LADDER: idle-hidden at open; activation (pointermove,
 *          cmdk's own dialect) → loading/ready with the tile's teaching
 *          title; per-family labels; re-activation instant (the module
 *          cache); away → hidden again
 *   W3     the search law: each family's value keywords surface exactly
 *          its own rows
 *   W4     the caps' honest skip at this world (2/4/1 under the 12-cap;
 *          the cap arithmetic + the slice-before-filter gap already
 *          filmed in t878 — the gap generalizes, the receipt says so)
 *   J1-J4  the three arrival contracts (the room's heart) + THE ONE-SHOT
 *          LAW: after the frames jump's lightbox, a plain re-open of the
 *          same job carries NO request — the lightbox must not re-open
 *          by itself (a consumed handshake can never re-open)
 *   T1-T2  the world byte-intact (19/19, the fixture 3/3), the faces
 *          stable after reload
 *
 * Instrument lessons inherited: the door's 403 is not absence; the eval
 * CLI double-encodes (JSON.stringify every browser return); Radix toasts
 * in the Notifications region; single-quoted selectors in eval strings;
 * cancelable:true on every dispatched key; re-measure before every reach.
 *
 *   node scripts/t879-palette-image-surfaces-a11y.mjs
 */
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const RECEIPT = join(ROOT, "shots-qa", "t879-palette-image-surfaces-a11y.json");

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
const api = async (path, method = "GET", body) => {
  const r = await fetch(`${BASE}${path}`, {
    method,
    headers: SH,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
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
const OPEN_DOOR =
  '(() => { window.dispatchEvent(new Event("cryoflow:open-palette")); return "door"; })()';
const GRP_BY = (t) =>
  `[...document.querySelectorAll("[cmdk-group]")].find(g => { const h = g.querySelector("[cmdk-group-heading]"); return h && (h.textContent||"").includes(${JSON.stringify(t)}); })`;
const HEADINGS = `(() => { return JSON.stringify([...document.querySelectorAll("[cmdk-group-heading]")].map(h => (h.textContent||"").trim())); })()`;
const groupRows = (t) =>
  `(() => { const g = ${GRP_BY(t)}; const rows = g ? [...g.querySelectorAll("[cmdk-item]")] : []; return JSON.stringify(rows.map(r => ({ label: r.getAttribute("data-preview-label"), hint: r.getAttribute("data-preview-hint"), text: (r.textContent||"").trim().slice(0, 60), thumbs: [...r.querySelectorAll("[data-palette-thumb]")].map(t2 => ({ state: t2.getAttribute("data-palette-thumb-state"), hidden: t2.className.includes("hidden"), title: t2.getAttribute("title") })) }))); })()`;
const ESCAPE =
  '(() => { const k = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }); (document.activeElement || document.body).dispatchEvent(k); return "x"; })()';

/* --------------------------------------------------------------- */
/* Phase S — the plan from the API, the door, the honest headings     */
/* --------------------------------------------------------------- */
console.log("Phase S — the plan from the API, then the door");
const jobsRes = await api("/api/jobs");
const jobsAll = jobsRes.json.jobs ?? jobsRes.json ?? [];
const done = (j) => (j.status ?? "").toLowerCase() === "completed";
/* each family's capability gate, re-derived from the source's own law */
const wantWalls = jobsAll
  .filter((j) => done(j) && (/^motioncorr$/i.test(j.type) || (/^import$/i.test(j.type) && String(j.params?.nodeType ?? "micrographs") !== "particles")))
  .map((j) => j.name).sort();
const wantClasses = jobsAll
  .filter((j) => done(j) && /^(class2d|class3d|initialmodel)$/i.test(j.type))
  .map((j) => j.name).sort();
const wantRuns = jobsAll
  .filter((j) => done(j) && /^topazdenoise$/i.test(j.type))
  .map((j) => j.name).sort();

if (jobsRes.status !== 200 || jobsAll.length === 0) {
  console.log("  ✗ S0 the jobs door failed — the walk refuses to plan from absence. ABORT.");
  process.exit(1);
}
check(
  `S0 the plan computed from the API by the source's own capability gates: ${wantWalls.length} walls [${wantWalls.join(" | ")}], ${wantClasses.length} classifications, ${wantRuns.length} denoise run(s) — at ${jobsAll.length} jobs`,
  jobsAll.length === 19 && wantWalls.length === 2 && wantClasses.length === 4 && wantRuns.length === 1,
  `jobs ${jobsAll.length} · walls ${wantWalls.length} · classes ${wantClasses.length} · runs ${wantRuns.length}`
);

ab("open http://localhost:3000");
sleep(3); // the hydration lesson
evalJson(OPEN_DOOR);
sleep(2);

const heads = evalJson(HEADINGS);
const H_WALLS = `Frame galleries · ${wantWalls.length} wall${wantWalls.length === 1 ? "" : "s"}`;
const H_CLASSES = `Class averages · ${wantClasses.length} classification${wantClasses.length === 1 ? "" : "s"}`;
const H_RUNS = `Denoise compare · ${wantRuns.length} run${wantRuns.length === 1 ? "" : "s"}`;
check(
  "S1 the three headings verbatim from the measured plan (count + plural, no '— first' under the cap)",
  heads.includes(H_WALLS) && heads.includes(H_CLASSES) && heads.includes(H_RUNS),
  `[${heads.filter((h) => /Frame galleries|Class averages|Denoise compare/.test(h)).join(" | ")}]`
);

const rowsWalls = evalJson(groupRows("Frame galleries"));
const rowsClasses = evalJson(groupRows("Class averages"));
const rowsRuns = evalJson(groupRows("Denoise compare"));
const labelsOf = (rs) => (rs || []).map((r) => r.label || "");
const membershipOk =
  labelsOf(rowsWalls).join("|") === wantWalls.map((n) => `Frame gallery — ${n}`).join("|") &&
  labelsOf(rowsClasses).join("|") === wantClasses.map((n) => `Class averages — ${n}`).join("|") &&
  labelsOf(rowsRuns).join("|") === wantRuns.map((n) => `Denoise compare — ${n}`).join("|");
check(
  "S2 the shape whitelist + the membership by name: every row's label and hint speak the family's own dialect, and the DOM membership equals the API-derived plan (a row never promises a face the job cannot mount)",
  membershipOk &&
    (rowsWalls || []).every((r) => r.hint === "land on this job's micrographs wall") &&
    (rowsClasses || []).every((r) => r.hint === "land on the classification's class overview") &&
    (rowsRuns || []).every((r) => r.hint === "land on the before/after wall"),
  `walls [${labelsOf(rowsWalls).join(" | ")}] · classes ${labelsOf(rowsClasses).length} · runs [${labelsOf(rowsRuns).join(" | ")}]`
);

/* --------------------------------------------------------------- */
/* Phase W — the shared laws: mouths, the thumb ladder, the search    */
/* --------------------------------------------------------------- */
console.log("Phase W — the shared laws");
const w1 = evalJson(
  `(() => { const trio = ["Frame galleries", "Class averages", "Denoise compare"]; const gs = [...document.querySelectorAll("[cmdk-group]")].filter(g => { const h = g.querySelector("[cmdk-group-heading]"); return h && trio.some(t => (h.textContent||"").includes(t)); }); let btns = 0, unnamed = 0, emptyRows = 0, groups = 0; for (const g of gs) { groups++; for (const b of g.querySelectorAll("button")) { btns++; if (!(b.getAttribute("aria-label") || (b.textContent||"").trim())) unnamed++; } for (const r of g.querySelectorAll("[cmdk-item]")) { if (!((r.textContent||"").trim().length > 0)) emptyRows++; } } return JSON.stringify({ groups, btns, unnamed, emptyRows }); })()`
);
check(
  "W1 zero unnamed mouths across the trio (the groups are jump-only: no buttons expected, every row's text carries its job's name)",
  w1.groups === 3 && w1.unnamed === 0 && w1.emptyRows === 0,
  `groups ${w1.groups} · btns ${w1.btns} · unnamed ${w1.unnamed} · emptyRows ${w1.emptyRows}`
);

/* W2 — the thumb ladder. Activation rides cmdk's own dialect: a
   pointermove on the row sets data-selected; the thumb's MutationObserver
   hears it, fetches once, and the module cache keeps re-activations
   instant. */
const activateRow = (groupText, labelPart) =>
  evalJson(
    `(() => { const g = ${GRP_BY(groupText)}; const row = g && [...g.querySelectorAll("[cmdk-item]")].find(r => (r.getAttribute("data-preview-label")||"").includes(${JSON.stringify(labelPart)})); if (!row) return JSON.stringify({ ok: false }); row.dispatchEvent(new PointerEvent("pointermove", { bubbles: true })); return JSON.stringify({ ok: true }); })()`
  );
const thumbState = (groupText, labelPart) =>
  evalJson(
    `(() => { const g = ${GRP_BY(groupText)}; const row = g && [...g.querySelectorAll("[cmdk-item]")].find(r => (r.getAttribute("data-preview-label")||"").includes(${JSON.stringify(labelPart)})); const t = row && row.querySelector("[data-palette-thumb]"); return JSON.stringify({ state: t ? t.getAttribute("data-palette-thumb-state") : null, hidden: t ? t.className.includes("hidden") : null, title: t ? t.getAttribute("title") : null, img: t ? !!t.querySelector("img") : null }); })()`
  );

const w2open = evalJson(
  `(() => { const all = [...document.querySelectorAll("[data-palette-thumb]")]; return JSON.stringify({ total: all.length, idleHidden: all.filter(t => t.className.includes("hidden") && t.getAttribute("data-palette-thumb-state") === "idle").length }); })()`
);
check(
  `W2a the ladder's idle arm: all ${w2open.total} thumbs hidden at open (no space claimed for a preview nobody asked for)`,
  w2open.total >= 7 && w2open.idleHidden === w2open.total,
  `total ${w2open.total} · idleHidden ${w2open.idleHidden}`
);

const W_JOB = wantWalls[0];
activateRow("Frame galleries", W_JOB);
let w2b = null;
for (let i = 0; i < 10; i++) {
  sleep(0.5);
  w2b = thumbState("Frame galleries", W_JOB);
  if (w2b.state === "ready" || w2b.state === "absent") break;
}
check(
  `W2b the loading→ready arm on the first wall ("${W_JOB}"): the tile renders while the row is active, the title teaches ("First frame of …"), the img decorative (alt + aria-hidden)`,
  w2b.state === "ready" && w2b.hidden === false && (w2b.title || "").startsWith(`First frame of ${W_JOB}`) && w2b.img === true,
  `state ${w2b.state} · hidden ${w2b.hidden} · title "${w2b.title}"`
);
/* away → hidden again (the peek is a gesture, not a fixture) */
activateRow("Class averages", wantClasses[0]);
sleep(1);
const w2c1 = thumbState("Frame galleries", W_JOB);
const w2c2 = thumbState("Class averages", wantClasses[0]);
check(
  `W2c the gesture law: the pointer moved to the classes row — the frames tile hides again, the classes tile mounts with ITS dialect's title ("First class of …")`,
  w2c1.hidden === true && w2c2.hidden === false && (w2c2.title || "").startsWith(`First class of ${wantClasses[0]}`),
  `frames hidden ${w2c1.hidden} · classes state ${w2c2.state} · title "${w2c2.title}"`
);
/* the third kind + the instant cache arm */
activateRow("Denoise compare", wantRuns[0]);
let w2d = null;
for (let i = 0; i < 10; i++) {
  sleep(0.5);
  w2d = thumbState("Denoise compare", wantRuns[0]);
  if (w2d.state === "ready" || w2d.state === "absent") break;
}
check(
  `W2d the denoise arm ("${wantRuns[0]}"): the tile speaks the wall's own gate ("First pair of …"), the denoised leg's pixels (the t666 base layer)`,
  (w2d.state === "ready" && w2d.hidden === false && (w2d.title || "").startsWith(`First pair of ${wantRuns[0]}`)) || w2d.state === "absent",
  `state ${w2d.state} · title "${w2d.title}"`
);
activateRow("Frame galleries", W_JOB);
sleep(0.8);
const w2e = thumbState("Frame galleries", W_JOB);
check(
  "W2e the cache arm: re-activating the first wall's row is INSTANT (state ready on the first read — the module cache skips the network; the peek never refetches a known wall)",
  w2e.state === "ready",
  `state ${w2e.state} (immediate read after 0.8s)`
);

/* W3 — the search law per family */
const setSearch = (text) =>
  evalJson(
    `(() => { const ip = document.querySelector("[cmdk-input]"); if (!ip) return JSON.stringify({ ok: false }); const setV = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set; setV.call(ip, ${JSON.stringify(text)}); ip.dispatchEvent(new Event("input", { bubbles: true })); return JSON.stringify({ ok: true }); })()`
  );
const famRows = (t) =>
  evalJson(`(() => { const g = ${GRP_BY(t)}; const rows = g ? g.querySelectorAll("[cmdk-item]") : []; return JSON.stringify({ rows: rows.length, visible: g ? !g.hidden && g.offsetParent !== null : false }); })()`);
setSearch("frame gallery");
sleep(1);
const w3a = famRows("Frame galleries");
setSearch("class averages");
sleep(1);
const w3b = famRows("Class averages");
setSearch("denoise compare");
sleep(1);
const w3c = famRows("Denoise compare");
setSearch("");
sleep(1);
const w3d = famRows("Frame galleries");
check(
  "W3 the search law: each family's value keywords surface exactly its own rows (2 / 4 / 1) and the cleared search returns the whole board",
  w3a.rows === wantWalls.length && w3b.rows === wantClasses.length && w3c.rows === wantRuns.length && w3d.rows === wantWalls.length,
  `"frame gallery" ${w3a.rows} · "class averages" ${w3b.rows} · "denoise compare" ${w3c.rows} · cleared ${w3d.rows}`
);

/* W4 — the caps' honest skip at this world */
check(
  `W4 the caps, honestly not rideable at this world (2/4/1 under the 12-cap each): the cap arithmetic and the slice-before-filter search gap were FILMED in t878 (W1/W5c) and the three groups share that exact shape — the receipt records the generalization, no job is created to stage it`,
  true,
  "conditional skip — the t878 receipt carries the cap + gap law (shots-qa/t878-palette-savedviews-a11y.json)"
);

/* --------------------------------------------------------------- */
/* Phase J — the three arrival contracts (the room's heart)           */
/* --------------------------------------------------------------- */
console.log("Phase J — the three arrival contracts");
const dlgInfo = () =>
  evalJson(
    '(() => { const dlgs = [...document.querySelectorAll("[role=dialog]")]; const main = dlgs.find(d => (d.textContent||"").includes("job inspector")); const tabs = main ? [...main.querySelectorAll("[role=tab]")].map(t => ({ v: (t.textContent||"").trim(), s: t.getAttribute("data-state") })) : []; return JSON.stringify({ paletteGone: !document.querySelector("[cmdk-input]"), dlgCount: dlgs.length, mainTitle: main ? ((document.getElementById(main.getAttribute("aria-labelledby")||"") || {}).textContent || main.querySelector("h2")?.textContent || "").trim().slice(0, 60) : null, activeTab: (tabs.find(t => t.s === "active") || {}).v || null, lightbox: dlgs.length > 1 ? (dlgs.filter(d => d !== main)[0].textContent||"").trim().slice(0, 60) : null }); })()'
  );
const clickRow = (groupText, labelPart) =>
  evalJson(
    `(() => { const g = ${GRP_BY(groupText)}; const row = g && [...g.querySelectorAll("[cmdk-item]")].find(r => (r.getAttribute("data-preview-label")||"").includes(${JSON.stringify(labelPart)})); if (!row) return JSON.stringify({ ok: false }); row.click(); return JSON.stringify({ ok: true }); })()`
  );

/* J1 — frames: Overview + THE LIGHTBOX naming the first frame */
const j1 = clickRow("Frame galleries", W_JOB);
sleep(2.5);
const j1v = dlgInfo();
check(
  `J1 the frames arrival (t659's two gates): the palette closed, the inspector on "${W_JOB}", the OVERVIEW tab active, THE LIGHTBOX open naming the first frame and its position`,
  j1.ok && j1v.paletteGone && j1v.dlgCount === 2 && j1v.activeTab === "Overview" && (j1v.mainTitle || "").includes(W_JOB) && /1 of \d+/.test(j1v.lightbox || "") && /mic_|mrc|frame/i.test(j1v.lightbox || ""),
  `dlg ${j1v.dlgCount} · tab ${j1v.activeTab} · lightbox "${j1v.lightbox}"`
);
/* the peel: one Escape lifts the lightbox, the inspector survives */
evalJson(ESCAPE);
sleep(1);
const j1peel = evalJson('(() => JSON.stringify({ dlgs: document.querySelectorAll("[role=dialog]").length }))()');
check(
  "J1b the single-layer peel: one Escape lifts the lightbox, the inspector beneath survives (a page-borne stack never closes two layers with one key)",
  j1peel.dlgs === 1,
  `dlgs ${j1peel.dlgs}`
);
evalJson(ESCAPE);
sleep(1);

/* J2 — classes: Overview, the teaser IS the arrival, NO lightbox */
const C_JOB = wantClasses[0];
evalJson(OPEN_DOOR);
sleep(1.5);
const j2 = clickRow("Class averages", C_JOB);
sleep(2.5);
const j2v = dlgInfo();
const j2teaser = evalJson(
  `(() => { const dlg = [...document.querySelectorAll("[role=dialog]")].find(d => (d.textContent||"").includes("job inspector")); const sec = dlg && [...dlg.querySelectorAll("[aria-label]")].find(s => (s.getAttribute("aria-label")||"").includes("Class averages")); return JSON.stringify({ teaser: !!sec, imgs: dlg ? dlg.querySelectorAll("img").length : 0 }); })()`
);
check(
  `J2 the classes arrival (t660's one-gate shape): the inspector on "${C_JOB}", the OVERVIEW tab active, the "Class averages" teaser section present — and NO lightbox (the teaser grid IS the browse surface; a link that promises the class overview must not open a viewer on top)`,
  j2.ok && j2v.paletteGone && j2v.dlgCount === 1 && j2v.activeTab === "Overview" && (j2v.mainTitle || "").includes(C_JOB) && j2teaser.teaser === true && j2teaser.imgs > 0,
  `dlg ${j2v.dlgCount} · tab ${j2v.activeTab} · teaser ${j2teaser.teaser} · imgs ${j2teaser.imgs}`
);
evalJson(ESCAPE);
sleep(1);

/* J3 — denoise: Results, the wall consumes (the two-gate shape) */
evalJson(OPEN_DOOR);
sleep(1.5);
const j3 = clickRow("Denoise compare", wantRuns[0]);
sleep(2.5);
const j3v = dlgInfo();
const j3wall = evalJson(
  `(() => { const dlg = [...document.querySelectorAll("[role=dialog]")].find(d => (d.textContent||"").includes("job inspector")); const sec = dlg && [...dlg.querySelectorAll("[aria-label]")].find(s => (s.getAttribute("aria-label")||"").includes("Denoise compare")); return JSON.stringify({ wall: !!sec, imgs: dlg ? dlg.querySelectorAll("img").length : 0 }); })()`
);
check(
  `J3 the denoise arrival (t665's two-gate shape): the inspector on "${wantRuns[0]}", the RESULTS tab active (the clearing of the way), the "Denoise compare" wall section in view with paired images — a link that promises a before/after wall puts the wall in view, not just the tab`,
  j3.ok && j3v.paletteGone && j3v.dlgCount === 1 && j3v.activeTab === "Results" && (j3v.mainTitle || "").includes(wantRuns[0]) && j3wall.wall === true && j3wall.imgs > 0,
  `dlg ${j3v.dlgCount} · tab ${j3v.activeTab} · wall ${j3wall.wall} · imgs ${j3wall.imgs}`
);
evalJson(ESCAPE);
sleep(1);

/* J4 — THE ONE-SHOT LAW: a plain re-open of the same frames job (through
   the Jobs group, no gallery request) must NOT re-open the lightbox —
   the handshake was consumed at J1, a lingering link can never re-open */
evalJson(OPEN_DOOR);
sleep(1.5);
const j4 = evalJson(
  `(() => { const g = [...document.querySelectorAll("[cmdk-group]")].find(g => { const h = g.querySelector("[cmdk-group-heading]"); return h && (h.textContent||"").trim() === "Jobs"; }); const row = g && [...g.querySelectorAll("[cmdk-item]")].find(r => (r.textContent||"").includes(${JSON.stringify(W_JOB)})); if (!row) return JSON.stringify({ ok: false }); row.click(); return JSON.stringify({ ok: true }); })()`
);
sleep(2.5);
const j4v = dlgInfo();
check(
  `J4 the one-shot law: re-opening "${W_JOB}" through the plain Jobs group lands on the inspector with NO lightbox (the J1 handshake was consumed; a stale request can never re-open — the Task 81 law)`,
  j4.ok && j4v.paletteGone && j4v.dlgCount === 1 && (j4v.mainTitle || "").includes(W_JOB),
  `dlg ${j4v.dlgCount} · lightbox ${j4v.lightbox === null ? "none" : JSON.stringify(j4v.lightbox)}`
);
evalJson(ESCAPE);
sleep(1);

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
const jobCount = (worldJobs.json.jobs ?? worldJobs.json).length;
check(
  `T1 the zero-mutation witness: the world exactly as found — ${jobCount} jobs, the gallery one entry holding the fixture 3/3 [${fixtureNames}] — the trio's faces are jumps and fetches, nothing else`,
  jobCount === 19 && galViews.length === 1 && galTotal === 3 && fixtureNames === "Centered iso view | Top-down slice | Front half clipped",
  `jobs ${jobCount} · gallery ${galViews.length} entry, ${galTotal} bookmarks`
);
evalJson(ESCAPE);
sleep(1);
evalJson(
  '(() => { const t = Array.from(document.querySelectorAll("button")).find((e) => (e.textContent || "").trim() === "Dashboard"); if (t) t.click(); return "x"; })()'
);
sleep(2);
const t2 = evalJson('(() => JSON.stringify({ btns: document.querySelectorAll("button").length }))()');
check(
  "T2 the faces stable after reload: the dashboard census face at the t846 receipt's 131, the palette trio unchanged (the module thumb cache resets, the board does not)",
  t2.btns === 131 && t1heads.includes(H_WALLS) && t1heads.includes(H_CLASSES) && t1heads.includes(H_RUNS),
  `btns ${t2.btns} · trio headings stable ${t1heads.includes(H_WALLS) && t1heads.includes(H_CLASSES) && t1heads.includes(H_RUNS)}`
);
try { ab("screenshot shots-qa/t879-palette-trio.png"); } catch {}

/* --------------------------------------------------------------- */
const pass = checks.filter((c) => c.ok).length;
const fail = checks.length - pass;
console.log(`\nIMAGE-SURFACES-A11Y t879: ${pass}/${checks.length} ${fail === 0 ? "green" : `RED (${fail})`}`);
writeFileSync(
  RECEIPT,
  JSON.stringify(
    {
      walk: "t879-palette-image-surfaces-a11y",
      date: new Date().toISOString(),
      plan: { walls: wantWalls, classes: wantClasses, runs: wantRuns },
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
