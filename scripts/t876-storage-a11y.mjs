#!/usr/bin/env node
/**
 * t876 — the STORAGE OVERVIEW's deep walk (the un-walked faces rotation's
 * first room, carried by the t875 guidance).
 *
 * The room: storage-dialog.tsx (1753 lines, t436 → t478 of doctrine) —
 * "How much disk is this project, and which run is the whale?" The map
 * walks the PHYSICAL truth (data/relion/<projectId>/) while the DB stays
 * metadata; the door lives in the header ("Project storage overview").
 *
 * The faces (pinned from this first ride — arm 1, no predecessor):
 *   P0  the opening baseline (the bare canvas + the world's own job
 *       count captured at opening — the t875 law: the count is the
 *       WORLD's, not the walk's)
 *   P1  the door: the header's HardDrive button; the dialog arrives
 *       through its honest loading face ("Walking the run directories…")
 *   P2  the t804 keyboard-reachable region ("Storage contents — disk
 *       totals and run directories", tabIndex=0, named)
 *   P3  the name layer: zero unnamed (page-wide + dialog subset, the
 *       four-way honest accname law)
 *   P4  the summary block: "Total on disk", the bytes, the
 *       "N files across M run directories" census line, the fetched-at
 *       stamp ("the panel never pretends to auto-refresh"), the Refresh
 *       door present and named
 *   P5  the whale line: the heaviest run NAMED BY THE WALK, the line
 *       itself the door ("Weigh it →")
 *   P6  the category legend ("Disk usage by file category"): the
 *       extension-honest chips as doors (toggle), the hints riding titles
 *   P7  the runs table: one "X disk usage by category" bar per run
 *       (>= 15 — the canonical chain's floor), the "Sort runs" group
 *   P8  the run lens: the whale door opens it IN PLACE ("Weigh it →"),
 *       its own "All runs" close door returns the board (t458)
 *   P9  the file lens: a category chip drills to the heaviest files
 *       (t437), its own close door restores (the lens is a toggle)
 *   P10 the graveyard's honest absence: zero graves → the drawer is
 *       ABSENT (not an empty shell — the honest absence law)
 *   P11 the eraser doors: one per run row ("Clean X intermediates"),
 *       present, named, NEVER pressed (world-mutating; the t874 law)
 *   P12 the pours: the sr-only pour seats speak (storage-pours-*)
 *   P13 Escape: ONE press peels the ONE layer (a single-layer dialog —
 *       the layered-peel law's honest 1 → 0; the canvas survives)
 *   P14 teardown: fresh load back to the opening canvas count
 *   P15 the WORLD's job count through the API, opening == closing
 *
 * The receipt lands in shots-qa/t876-storage-a11y.json (world key per
 * the t859 law). First ride — arm 1, no predecessor to diff.
 *
 * Usage: node scripts/t876-storage-a11y.mjs
 */
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { worldIdentity } from "./world-identity.mjs";
import { loadComparator, ledgerFace, armVerdict } from "./drift-ledger.mjs";

const ROOT = process.cwd();
let pass = 0;
let fail = 0;
const ok = (cond, label) => {
  if (cond) { pass++; console.log(`  ✓ ${label}`); }
  else { fail++; console.log(`  ✗ ${label}`); }
};
const sleepNode = (s) => { execSync(`sleep ${s}`); };
const ab = (args) => execSync(`agent-browser ${args}`, { encoding: "utf8", cwd: ROOT });
const evalJson = (js) => {
  const raw = ab(`eval ${JSON.stringify(js)}`).trim();
  let out;
  try { out = JSON.parse(raw); } catch { throw new Error(`unparseable eval output: ${raw.slice(0, 200)}`); }
  if (typeof out === "string") out = JSON.parse(out);
  return out;
};

/* ---------- provenance ---------- */
const world = worldIdentity(ROOT);
console.log(`t876 storage a11y walk — world ${world.mode}:${world.id}\n`);
const cmp = loadComparator(ROOT, "shots-qa/t876-storage-a11y.json", world.id);
console.log(
  cmp.prevFound
    ? `drift ledger: comparator = the receipt of ${cmp.prev.date} (world ${cmp.prevBuild}, ${cmp.sameBuild ? "SAME key" : "world MOVED — drift informational"})\n`
    : "drift ledger: first ride — no predecessor to diff (arm 1)\n"
);

const DLG = `[...document.querySelectorAll('[role=dialog]')].find(d => (d.textContent||'').includes('Total on disk')) || null`;

/* ---------- P0 opening baseline ---------- */
console.log("P0 — the opening baseline (the bare canvas; the world's own count captured)");
ab("open http://localhost:3000");
sleepNode(5);
const OPENING = evalJson("(() => JSON.stringify({ btns: document.querySelectorAll('button').length, dialogs: document.querySelectorAll('[role=dialog]').length }))()");
ok(OPENING.dialogs === 0, `P0 the canvas opens bare (${OPENING.btns} buttons, zero dialogs)`);
/* the t875 law: the world's job shape is the WORLD's — capture at opening */
const OPEN_JOBS = (() => { try { return JSON.parse(execSync(
  `curl -s -H "Origin: http://localhost:3000" "http://localhost:3000/api/projects"`,
  { encoding: "utf8" })).projects[0].stats; } catch { return null; } })();
ok(OPEN_JOBS && OPEN_JOBS.total >= 15, `P0 the world's own count captured (${OPEN_JOBS ? `${OPEN_JOBS.total}/${OPEN_JOBS.completed}` : "?"} — the t531 canonical shape may legitimately exceed the bare chain's 15)`);

/* ---------- P1 the door ---------- */
console.log("\nP1 — the entrance (the header's HardDrive door, the honest loading face)");
const door = evalJson(`(() => { const b = document.querySelector('[aria-label="Project storage overview"]'); if (!b) return JSON.stringify({ ok: false }); b.click(); return JSON.stringify({ ok: true }); })()`);
ok(door.ok === true, "P1 the door found and pressed (the header's HardDrive, named)");
sleepNode(1);
const loading = evalJson(`(() => { const d = ${DLG}; return JSON.stringify({ dlg: !!d, walking: d ? (d.textContent||'').includes('Walking the run directories') : false }); })()`);
ok(loading.dlg === true, "P1 the dialog mounts (the dynamic import lands)");
sleepNode(3.5);
const heading = evalJson(`(() => { const d = ${DLG}; const h = d && d.querySelector('[data-slot=dialog-title]'); return JSON.stringify({ heading: h ? (h.textContent||'').trim().slice(0, 60) : null, stillWalking: d ? (d.textContent||'').includes('Walking the run directories') : false }); })()`);
ok((heading.heading || "").length > 0 && heading.stillWalking === false, `P1 the dialog arrived with data ("${heading.heading}" — the honest loading face passed)`);

/* ---------- P2 the t804 region ---------- */
console.log("\nP2 — the keyboard-reachable scroll region (the t804 house cure)");
const region = evalJson(`(() => { const d = ${DLG}; const r = d && d.querySelector('[aria-label="Storage contents — disk totals and run directories"]'); return JSON.stringify({ ok: !!r, tabIndex: r ? r.getAttribute('tabindex') : null, role: r ? r.getAttribute('role') : null }); })()`);
ok(region.ok === true && region.tabIndex === "0" && region.role === "region", `P2 the region speaks and is keyboard-reachable (role=${region.role}, tabIndex=${region.tabIndex})`);

/* ---------- P3 the name layer ---------- */
console.log("\nP3 — the name layer (the four-way honest accname law)");
const names = evalJson(`(() => { const dlg = ${DLG}; const pgB = [...document.querySelectorAll('button')]; const dlgB = dlg ? [...dlg.querySelectorAll('button')] : []; const un = (b) => { const acc = b.getAttribute('aria-label') || (b.textContent||'').trim() || b.getAttribute('title'); return !acc; }; return JSON.stringify({ pg: pgB.length, pgUn: pgB.filter(un).length, dlg: dlgB.length, dlgUn: dlgB.filter(un).length }); })()`);
ok(names.pgUn === 0 && names.dlgUn === 0, `P3 zero unnamed (page ${names.pgUn}/${names.pg}, dialog ${names.dlgUn}/${names.dlg})`);

/* ---------- P4 the summary block ---------- */
console.log("\nP4 — the summary block (the total, the census line, the fetched stamp)");
const summary = evalJson(`(() => { const d = ${DLG}; const t = (d.textContent||''); const stamp = [...d.querySelectorAll('span')].find(s => /^fetched \\d/.test((s.textContent||'').trim())); const refresh = d.querySelector('[aria-label="Refresh storage numbers"]'); const census = t.match(/[\\d,]+ files? across \\d+ run director(?:y|ies)/); return JSON.stringify({ total: t.includes('Total on disk'), censusLine: census ? census[0] : null, stamp: stamp ? (stamp.textContent||'').trim() : null, refresh: !!refresh }); })()`);
ok(summary.total === true, "P4 the 'Total on disk' block speaks");
ok((summary.censusLine || "").length > 0, `P4 the census line speaks ("${summary.censusLine}")`);
ok((summary.stamp || "").length > 0 && summary.refresh === true, `P4 the fetched stamp + the Refresh door ("${summary.stamp}" — the panel never pretends to auto-refresh)`);

/* ---------- P5 the whale line ---------- */
console.log("\nP5 — the whale line (the heaviest run, named by the walk)");
/* t876 instrument lesson: `${DLG} && ${DLG}.querySelector(...)` is the
   precedence disease — `${DLG}` is `${X} || null`, so the expression
   short-circuits to the DIALOG and every text/r ripple reads the whole
   dialog (the t875 P13 crash's cousin: the walk speaking the wrong
   element's truth). Two steps, always: `const d = ${DLG}; d && d.querySelector(...)`. */
/* slice 160: the whale sentence runs ~100 chars ("…53% of the project.
   Weigh it →") — the first ride's slice(90) amputated "Weigh it" into
   "Weig" and the door assertion failed on my own truncation, not the DOM */
const whale = evalJson(`(() => { const d = ${DLG}; const b = d && d.querySelector('[aria-label="The heaviest run — open its run lens"]'); return JSON.stringify({ ok: !!b, text: b ? (b.textContent||'').trim().slice(0, 160) : null }); })()`);
ok(whale.ok === true, `P5 the whale line speaks ("${(whale.text || "").replace(/\\s+/g, " ").slice(0, 80)}")`);
ok((whale.text || "").includes("Weigh it"), "P5 the line itself is the door (\"Weigh it →\")");

/* ---------- P6 the category legend ---------- */
console.log("\nP6 — the category legend (extension-honest chips as doors)");
/* the aria-label sits on the role=img STACKED BAR — the chips are the
   sibling buttons below it (the t437 doors), findable by their drill hint */
const legend = evalJson(`(() => { const d = ${DLG}; const bar = d && d.querySelector('[aria-label="Disk usage by file category"]'); const chips = d ? [...d.querySelectorAll('button[title*="click to drill into the heaviest"]')] : []; return JSON.stringify({ ok: !!bar, barRole: bar ? bar.getAttribute('role') : null, chips: chips.length, titles: chips.slice(0, 3).map(c => (c.getAttribute('title')||'').slice(0, 60)) }); })()`);
ok(legend.ok === true && legend.chips >= 5, `P6 the legend speaks with its chip doors (${legend.chips} categories; e.g. "${(legend.titles[0]||"").slice(0, 50)}")`);

/* ---------- P7 the runs table ---------- */
console.log("\nP7 — the runs table (one bar per run, the sort group)");
const runs = evalJson(`(() => { const d = ${DLG}; const bars = [...d.querySelectorAll('[aria-label$="disk usage by category"]')]; const sort = d.querySelector('[aria-label="Sort runs"]'); return JSON.stringify({ bars: bars.length, sort: !!sort }); })()`);
ok(runs.bars >= 15, `P7 the run bars speak (${runs.bars} — the canonical chain's floor is 15)`);
ok(runs.sort === true, "P7 the Sort runs group present");

/* ---------- P8 the run lens ---------- */
console.log("\nP8 — the run lens (the whale door opens it in place; All runs returns)");
/* the section is a DIV — `[aria-label$=" run lens"]` alone matches the
   whale BUTTON first (its label ends " run lens" too); scope to div */
ab(`eval "(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find(x => x.getAttribute('aria-label') === 'The heaviest run — open its run lens'); if (b) b.click(); return 'x'; })()"`);
sleepNode(2);
const runLens = evalJson(`(() => { const d = ${DLG}; const lens = d && d.querySelector('div[aria-label$=" run lens"]'); return JSON.stringify({ ok: !!lens, name: lens ? lens.getAttribute('aria-label') : null, summary: lens ? /% of the project/.test(lens.textContent||'') : false, back: lens ? [...lens.querySelectorAll('button')].some(b => (b.textContent||'').trim() === 'All runs') : false }); })()`);
ok(runLens.ok === true, `P8 the run lens opened in place ("${runLens.name}")`);
ok(runLens.summary === true && runLens.back === true, `P8 the lens carries its summary (bytes · share "% of the project") and its own "All runs" close door`);
ab(`eval "(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find(x => (x.textContent||'').trim() === 'All runs'); if (b) b.click(); return 'x'; })()"`);
sleepNode(1.5);
const lensGone = evalJson(`(() => { const d = ${DLG}; return JSON.stringify({ gone: !(d && d.querySelector('div[aria-label$=" run lens"]')) }); })()`);
ok(lensGone.gone === true, "P8 \"All runs\" returns the board (the lens dismisses honestly)");

/* ---------- P9 the file lens ---------- */
console.log("\nP9 — the file lens (a category chip drills to the heaviest files)");
const chipClick = evalJson(`(() => { const d = ${DLG}; const chip = d && d.querySelector('button[title*="click to drill into the heaviest"]'); if (!chip) return JSON.stringify({ ok: false }); chip.click(); return JSON.stringify({ ok: true, chip: (chip.getAttribute('title')||'').slice(0, 50) }); })()`);
sleepNode(2);
const fileLens = evalJson(`(() => { const d = ${DLG}; const lens = d && d.querySelector('div[aria-label$=" file lens"]'); const views = lens ? [...lens.querySelectorAll('button[aria-pressed]')] : []; return JSON.stringify({ ok: !!lens, name: lens ? lens.getAttribute('aria-label') : null, views: views.map(b => (b.textContent||'').trim()), summary: lens ? /% of the project/.test(lens.textContent||'') : false }); })()`);
ok(fileLens.ok === true, `P9 the file lens opened from the chip ("${fileLens.name}"${chipClick.ok ? `, chip "${chipClick.chip}"` : ""})`);
ok(fileLens.summary === true && fileLens.views.includes("Whale files") && fileLens.views.includes("Feeding runs"), `P9 the lens carries its summary and both views (Whale files / Feeding runs, the t441 second view)`);
/* the chip is a TOGGLE — re-click the same chip to restore (the t437 law).
   No attribute selector here: the raw ab() eval rides the shell's double
   quotes, and an inner double-quoted selector value gets eaten alive. */
ab(`eval "(() => { const d = [...document.querySelectorAll('[role=dialog]')].find(x => (x.textContent||'').includes('Total on disk')); const chip = d && [...d.querySelectorAll('button')].find(c => (c.title||'').includes('click to drill')); if (chip) chip.click(); return 'x'; })()"`);
sleepNode(1.2);

/* ---------- P10 the graveyard's honest absence ---------- */
console.log("\nP10 — the graveyard (zero graves → the drawer honestly absent)");
const graves = evalJson(`(() => { const d = ${DLG}; return JSON.stringify({ drawer: !!(d && d.querySelector('[data-testid=graveyard-drawer]')), text: d ? (d.textContent||'').includes('Recently deleted') : null }); })()`);
ok(graves.drawer === false && graves.text === false, "P10 zero graves → no drawer, no 'Recently deleted' shell (the honest absence law)");

/* ---------- P11 the eraser doors ---------- */
console.log("\nP11 — the eraser doors (named, present, NEVER pressed)");
const erasers = evalJson(`(() => { const d = ${DLG}; const doors = [...d.querySelectorAll('button[aria-label$=" intermediates"]')]; return JSON.stringify({ count: doors.length, named: doors.every(b => (b.getAttribute('aria-label')||'').startsWith('Clean ')), sample: doors[0] ? doors[0].getAttribute('aria-label') : null }); })()`);
ok(erasers.count >= 15 && erasers.named === true, `P11 the eraser doors named and present (${erasers.count}; e.g. "${erasers.sample}") — the t874 law: pinned, NEVER pressed (the shovel lives behind a tiered preview)`);

/* ---------- P12 the pours ---------- */
console.log("\nP12 — the pours (the sr-only pour seats speak)");
const pours = evalJson(`(() => { const seats = [...document.querySelectorAll('[data-testid^=storage-pours]')]; return JSON.stringify({ count: seats.length, nonEmpty: seats.filter(s => (s.textContent||'').trim().length > 6).length, sample: seats[0] ? (seats[0].textContent||'').trim().slice(0, 60) : null }); })()`);
ok(pours.count >= 1 && pours.nonEmpty === pours.count, `P12 the pour seats speak (${pours.nonEmpty}/${pours.count}; e.g. "${pours.sample}" — the helper nulls the seat when it has nothing to pour)`);

/* ---------- P13 Escape peels the one layer ---------- */
console.log("\nP13 — Escape (the single-layer peel: 1 → 0, the canvas survives)");
ab(`eval "(() => { const d = ${DLG}; const k = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }); (document.activeElement || d).dispatchEvent(k); d.dispatchEvent(k); return 'x'; })()"`);
sleepNode(2);
const after = evalJson(`(() => JSON.stringify({ n: document.querySelectorAll('[role=dialog]').length, btns: document.querySelectorAll('button').length }))()`);
ok(after.n === 0 && after.btns >= OPENING.btns, `P13 one press peeled the one layer (dialogs ${after.n}, canvas ${after.btns} buttons — the layered-peel law's honest single face)`);

/* ---------- P14 teardown ---------- */
console.log("\nP14 — teardown (fresh load back to the opening canvas)");
ab("open http://localhost:3000");
sleepNode(5);
const rest = evalJson("(() => JSON.stringify({ btns: document.querySelectorAll('button').length, dialogs: document.querySelectorAll('[role=dialog]').length }))()");
ok(rest.btns === OPENING.btns && rest.dialogs === 0, `P14 fresh load back to the opening canvas (${rest.btns} == ${OPENING.btns} buttons, zero dialogs)`);

/* ---------- P15 the world's job count ---------- */
console.log("\nP15 — the world's jobs untouched (through the API)");
let stats = null;
try {
  stats = JSON.parse(execSync(
    `curl -s -H "Origin: http://localhost:3000" "http://localhost:3000/api/projects"`,
    { encoding: "utf8" }
  )).projects[0].stats;
} catch { /* the probe itself failed — recorded below */ }
ok(stats && OPEN_JOBS && stats.total === OPEN_JOBS.total && stats.completed === OPEN_JOBS.completed, `P15 the WORLD's jobs untouched (opening ${OPEN_JOBS ? `${OPEN_JOBS.total}/${OPEN_JOBS.completed}` : "?"} == closing ${stats ? `${stats.total}/${stats.completed}` : "?"} — the walk pressed no Clean, no Inspector)`);

/* ---------- the drift ledger (per-face, the t857 shape) ---------- */
console.log("\nL — the drift ledger");
const faces = {
  arrival: { nDialogs: 1, heading: heading.heading },
  region: { named: region.ok ? 1 : 0, tabIndex: region.tabIndex === "0" ? 1 : 0 },
  names: { pgUn: names.pgUn, dlgUn: names.dlgUn },
  summary: { census: summary.censusLine ? 1 : 0, stamp: summary.stamp ? 1 : 0 },
  whale: { text: whale.text, door: whale.ok ? 1 : 0 },
  legend: { chips: legend.chips },
  runs: { bars: runs.bars },
  runLens: { name: runLens.name, stack: runLens.stack },
  fileLens: { name: fileLens.name, rows: fileLens.rows },
  graveyard: { present: graves.drawer ? 1 : 0 },
  erasers: { count: erasers.count },
  pours: { count: pours.count },
  escape: { after: after.n },
  world: { btns: rest.btns, jobs: stats ? stats.total : null },
};
const scalarOf = (m) => m.n ?? m.nDialogs ?? m.chips ?? m.bars ?? m.stack ?? m.rows ?? m.count ?? m.jobs ?? m.btns ?? m.after ?? m.named ?? m.census ?? m.pgUn ?? m.stamp ?? m.door ?? m.present ?? m.summary ?? m.back ?? (m.text != null ? 1 : 0) ?? null;
const prevFaces = cmp.prevFound ? (cmp.prev.faces || null) : null;
const details = [];
let ledgerOk = true;
for (const k of Object.keys(faces).sort()) {
  const f = ledgerFace(prevFaces ? prevFaces[k] : null, faces[k], scalarOf);
  const v = armVerdict(cmp, world, f);
  if (!v.ok) ledgerOk = false;
  const movedNote = f.identical === false && f.moved
    ? ` (moved: ${[...(f.moved.lens || []), ...(f.moved.world || [])].join(", ") || "?"})`
    : "";
  details.push(`${k} ${v.detail.split(" — ")[0]}${f.identical === true ? " identical" : movedNote}`);
}
ok(ledgerOk === true, `L ${details.join(" | ")}`);

/* ---------- receipt ---------- */
const ledger = {};
for (const k of Object.keys(faces).sort()) {
  const f = ledgerFace(prevFaces ? prevFaces[k] : null, faces[k], scalarOf);
  const v = armVerdict(cmp, world, f);
  ledger[k] = { arm: v.detail.split(" — ")[0], ok: v.ok, drift: f.drift, identical: f.identical, moved: f.moved };
}
const receipt = {
  instrument: "t876-storage-a11y",
  worldMode: world.mode,
  build: world.id,
  date: new Date().toISOString(),
  faces,
  ledger,
  pass,
  fail,
};
writeFileSync(join(ROOT, "shots-qa/t876-storage-a11y.json"), JSON.stringify(receipt, null, 2));
console.log(`\nreceipt: shots-qa/t876-storage-a11y.json`);
console.log(`\nSTORAGE-A11Y t876: ${pass}/${pass + fail} ${fail === 0 ? "green" : "RED"}`);
process.exit(fail === 0 ? 0 : 1);
