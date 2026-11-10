#!/usr/bin/env node
/**
 * t878 — THE COMMAND PALETTE'S SAVED-VIEWS GROUP's DEEP WALK (room three
 * of the un-walked-faces rotation; the t877 shape: door-law truth →
 * seed-on-top-of-fixture → the group's faces → the mutation faces → the
 * byte-faithful restore).
 *
 * The room: the palette's Saved views group (command-palette.tsx, the
 * t668 rows) — the SAME /api/views/gallery the dashboard wall speaks,
 * palette-sized: SAVED_VIEWS_CAP = 8 rows, the heading carrying the
 * honest total ("Saved views · N bookmarks — first 8"). The fixture is
 * IN PLACE (3 named camera views on refine3d — the t531 seeder's, the
 * census's inspector door): LEAVE IT (the t875 law). The seed rides ON
 * TOP: 5 specimens on refine3d (the route's MAX_BOOKMARKS=8-per-job law
 * fills it exactly) + 2 on Mask Create → flat 10 → the palette shows 8
 * and hides 2 — the cap law AND the search-gap finding filmed live.
 *
 * Faces filmed (24 checks):
 *   S0-S2  the opening truth through the door (a 403 ABORTS — the t877
 *          cure); the seed on top; the group arrives with the honest
 *          heading "Saved views · 10 bookmarks — first 8"
 *   W1-W7  the cap law on the DOM (8 rows, 2 hidden, the heading speaks
 *          both numbers); the shape whitelist (preview-label/hint, the
 *          "Saved view — " prefix, thumb vs Mountain fallback arms);
 *          zero unnamed mouths (pencil + X labels exact); the titles'
 *          grammar (the rename's Enter/Esc grammar, the delete's job
 *          name); the search law (specimens surface, the fixture
 *          surfaces, a HIDDEN name dissolves the group — THE GAP:
 *          rows beyond the cap are invisible to search, the build-day
 *          finding's live evidence); the keyboard reach (the class
 *          contract); the jump law (the handshake spied at set-time,
 *          the inspector arrives, the palette closes)
 *   R1-R5  the rename face: the edit shell (input autofocused with the
 *          name, maxLength 40); the Esc-cancel law (silent, no toast,
 *          server unchanged); the Enter-commit law (toast "old is now
 *          new on the job", row + server agree); the dupe law (the
 *          case-insensitive warning "Renamed anyway — consider a
 *          distinct name", the corrective rename); the silent-empty law
 *          (no draft, no toast, focus parked)
 *   D1-D4  the delete face: the palette's OWN no-friction law (no
 *          confirm dialog — the wall's friction is the wall's), the
 *          count-teaching toast, the row gone at zero wire cost, the
 *          cross-mouth bus heard (cryoflow:saved-views-changed spied);
 *          the cap's dissolve (9 → 8 total: the "— first" suffix
 *          dissolves exactly at the cap); the server truth (Mask
 *          Create's entry leaves the gallery); the focus parked on the
 *          palette input
 *   T1-T5  the restoration: fixture byte-faithful, Mask Create empty;
 *          the palette at the restored world ("Saved views · 3
 *          bookmarks", no suffix, the fixture's own names); the
 *          dashboard face back to the t846 receipt's 131; the world at
 *          19/19
 *
 * Instrument lessons inherited: the door's 403 is not absence (t877);
 * the eval CLI double-encodes; Radix toasts live in the Notifications
 * region; the MAX_BOOKMARKS=8 law the walk obeys; a walk restores the
 * bytes it found — presence included.
 *
 *   node scripts/t878-palette-savedviews-a11y.mjs
 */
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const RECEIPT = join(ROOT, "shots-qa", "t878-palette-savedviews-a11y.json");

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
/* Radix toasts: li[role=status] inside the Notifications region (F8) */
const TOASTS =
  '[...document.querySelectorAll(\'[role=region][aria-label^="Notifications"] li\')].map(t => (t.textContent||"").trim())';
/* the palette's own door + group + rows (the probe's receipts) */
const OPEN_DOOR =
  '(() => { window.dispatchEvent(new Event("cryoflow:open-palette")); return "door"; })()';
const GRP = `[...document.querySelectorAll("[cmdk-group]")].find(g => { const h = g.querySelector("[cmdk-group-heading]"); return h && (h.textContent||"").includes("Saved views"); })`;
const HEADING = `(() => { const g = ${GRP}; const h = g && g.querySelector("[cmdk-group-heading]"); return JSON.stringify(h ? (h.textContent||"").trim() : null); })()`;
const ROWS = `${GRP} ? [...${GRP}.querySelectorAll("[data-palette-savedview-row]")] : []`;

/* --------------------------------------------------------------- */
/* Phase S — the opening truth, then the throwaway seed               */
/* --------------------------------------------------------------- */
const JOB_R = "cmw9ww9ht000jq6vhh1yky19x"; // 3D Refine (tutorial) — the fixture's home
const JOB_M = "cmw9ww9i2000lq6vhhxlrxwzi"; // Mask Create (tutorial)
const JOB_R_NAME = "3D Refine (tutorial)";
const JOB_M_NAME = "Mask Create (tutorial)";
const CAP = 8; // the palette's SAVED_VIEWS_CAP (command-palette.tsx) — the door's own law

console.log("Phase S — the opening truth through the door, then the seed");
const preGal = await api("/api/views/gallery");
if (preGal.status !== 200) {
  console.log(`  ✗ S0 the gallery door answered ${preGal.status} — the walk refuses to read absence through a closed door (the t877 disease). ABORT.`);
  process.exit(1);
}
const preR = await api(`/api/jobs/${JOB_R}/camera-bookmarks`);
const preM = await api(`/api/jobs/${JOB_M}/camera-bookmarks`);
let preRList = preR.json.bookmarks ?? [];
let preMList = preM.json.bookmarks ?? [];
/* ride two's lesson: a walk that can abort mid-flight must clean up
   after ITSELF. Specimens wearing the walk's own id-prefix on a lane
   are a previous ride's RESIDUE (its teardown never ran) — the walk
   strips exactly those, never the world's furniture. The fixture
   being GONE (the t877 disease) stays a hard abort. */
let residueStripped = 0;
if (preRList.some((b) => b.id?.startsWith("t878-")) || preMList.some((b) => b.id?.startsWith("t878-"))) {
  const strip = (list) => list.filter((b) => !b.id?.startsWith("t878-"));
  residueStripped = preRList.length - strip(preRList).length + (preMList.length - strip(preMList).length);
  const sR = await api(`/api/jobs/${JOB_R}/camera-bookmarks`, "PUT", { bookmarks: strip(preRList) });
  const sM = await api(`/api/jobs/${JOB_M}/camera-bookmarks`, "PUT", { bookmarks: strip(preMList) });
  const reR = await api(`/api/jobs/${JOB_R}/camera-bookmarks`);
  const reM = await api(`/api/jobs/${JOB_M}/camera-bookmarks`);
  preRList = reR.json.bookmarks ?? [];
  preMList = reM.json.bookmarks ?? [];
  console.log(`  · residue strip: ${residueStripped} of the walk's own specimens removed (PUT ${sR.status}/${sM.status}) — the previous ride's teardown debt paid`);
}
const PRE_TOTAL = preRList.length + preMList.length;
const FIXTURE_NAMES = preRList.map((b) => b.name);
check(
  "S0 the opening truth read THROUGH THE DOOR (gallery 200 + both lanes read; no 403 dressed as absence)",
  preGal.status === 200 && preR.status === 200 && preM.status === 200 && preRList.length === 3 && preMList.length === 0,
  `gallery ${preGal.status} · refine3d ${preRList.length} rows [${FIXTURE_NAMES.join(" | ")}] · maskcreate ${preMList.length} rows${residueStripped ? ` · residue stripped ${residueStripped}` : ""}`
);
if (preRList.length !== 3 || preMList.length !== 0) {
  console.log("  ✗ the fixture is not home — restore it with qa-t531-old-world-seed.mjs BEFORE walking (the t875 law). ABORT.");
  process.exit(1);
}

const snap = () => ({ position: [1.2, 3.4, -2.5], up: [0, 1, 0], target: [0, 0, 0], radius: 42 });
const view = (sigma, sl, cl) => ({
  sigma,
  sign: 1,
  slice: { on: !!sl, axis: sl ?? "Z", pos: 0.5 },
  clip: { on: !!cl, x: 1, y: 1, z: 1, invert: false },
});
/* 5 on R fills the route's 8-per-job cap exactly (3 fixture + 5); 2 on M
   → flat 10 → the palette's own CAP=8 hides 2: both laws filmed at once */
const SPECIMENS = [
  { id: "t878-r01", job: JOB_R, v: () => view(2.4, "Z", true) },
  { id: "t878-r02", job: JOB_R, v: () => view(3.0, null, false) },
  { id: "t878-r03", job: JOB_R, v: () => view(1.1, "Y", false) },
  { id: "t878-r04", job: JOB_R, v: () => view(0.7, null, true) },
  { id: "t878-r05", job: JOB_R, v: () => view(1.6, "X", true) },
  { id: "t878-m01", job: JOB_M, v: () => view(2.2, "Z", false) },
  { id: "t878-m02", job: JOB_M, v: null }, // the pose chip's honest bare pose
];
const nameOf = (id) => `t878 specimen ${id.slice(-3)}`;
const listFor = (job) => [
  ...(job === JOB_R ? preRList : []),
  ...SPECIMENS.filter((s) => s.job === job).map((s, i) => ({
    id: s.id,
    name: nameOf(s.id),
    ts: Date.now() - 60_000 + i,
    snapshot: snap(),
    ...(s.v ? { view: s.v() } : {}),
  })),
];
const putR = await api(`/api/jobs/${JOB_R}/camera-bookmarks`, "PUT", { bookmarks: listFor(JOB_R) });
const putM = await api(`/api/jobs/${JOB_M}/camera-bookmarks`, "PUT", { bookmarks: listFor(JOB_M) });
const gal = await api("/api/views/gallery");
const galViews = gal.json.views ?? [];
const galTotal = galViews.reduce((n, v) => n + v.bookmarks.length, 0);
const TOTAL = PRE_TOTAL + SPECIMENS.length; // 3 + 7 = 10 (the measured world's arithmetic)
check(
  `S1 the seed landed on top of the fixture: ${PRE_TOTAL} + ${SPECIMENS.length} = ${TOTAL} bookmarks (refine3d at its 8-cap, Mask Create carries 2)`,
  putR.status === 200 && putM.status === 200 && galTotal === TOTAL && galViews.length === 2,
  `PUT ${putR.status}/${putM.status} · entries ${galViews.length} · total ${galTotal}`
);

console.log("Phase W — the group's faces");
ab("open http://localhost:3000");
sleep(3); // the hydration lesson
evalJson(OPEN_DOOR);
sleep(2); // the group's first fetch rides /api/views/gallery (30s TTL, fresh module)

const head10 = evalJson(HEADING);
check(
  "S2 the group arrived through the palette's own door with the honest heading (the total AND the cap's count, verbatim)",
  head10 === `Saved views · ${TOTAL} bookmarks — first ${CAP}`,
  `"${head10}"`
);

/* W1 — the cap law on the DOM: 8 rows rendered, the hidden 2 computed
   from the measured visibility map (never assumed) */
const w1 = evalJson(
  `(() => { const rows = ${ROWS}; return JSON.stringify({ rows: rows.length, labels: rows.map(r => r.getAttribute("data-preview-label")), ids: rows.map(r => r.getAttribute("data-palette-savedview-row")) }); })()`
);
const knownNames = [...FIXTURE_NAMES, ...SPECIMENS.map((s) => nameOf(s.id))];
const knownIds = SPECIMENS.map((s) => s.id);
const hiddenNames = knownNames.filter((n) => !w1.labels.includes(n));
const hiddenIds = knownIds.filter((id) => !w1.ids.includes(id));
check(
  `W1 the cap law on the DOM: ${CAP} rows rendered of ${TOTAL}, the hidden ${TOTAL - CAP} computed from the measured map (not assumed)`,
  w1.rows === CAP && hiddenNames.length === TOTAL - CAP && hiddenIds.length === TOTAL - CAP,
  `rows ${w1.rows} · hidden [${hiddenNames.join(" | ")}]`
);

/* W2 — the shape whitelist: preview-label/hint, the prefix, the two
   thumb arms (the fixture's rows carry thumbs; the specimens fall back
   to the Mountain icon — both arms of the honest shape in ONE group) */
const w2 = evalJson(
  `(() => { const rows = ${ROWS}; const badHint = rows.filter(r => !/^restore this camera view in .+'s viewer$/.test(r.getAttribute("data-preview-hint")||"")); const noPrefix = rows.filter(r => !(r.textContent||"").includes("Saved view — ")); const thumbs = rows.filter(r => r.querySelector("[data-palette-savedview-thumb]")).length; const noThumb = rows.filter(r => !r.querySelector("[data-palette-savedview-thumb]")); const noThumbLeadMountain = noThumb.filter(r => { const s = r.querySelector("svg"); return s && s.classList.contains("lucide-mountain"); }).length; const thumbAltless = rows.filter(r => { const t = r.querySelector("[data-palette-savedview-thumb]"); return t && t.getAttribute("alt") !== ""; }).length; const fixtureVisible = rows.some(r => r.getAttribute("data-preview-label") === ${JSON.stringify(FIXTURE_NAMES[0])}); return JSON.stringify({ n: rows.length, badHint: badHint.length, noPrefix: noPrefix.length, thumbs, noThumb: noThumb.length, noThumbLeadMountain, thumbAltless, fixtureVisible }); })()`
);
check(
  "W2 the shape whitelist passed: every row carries the jump's hint + the 'Saved view — ' prefix; the thumb arm (3 fixture rows) and the Mountain fallback arm (5 specimen rows, each leading with the lucide-mountain) BOTH filmed, thumbs decorative (alt='')",
  w2.n === CAP && w2.badHint === 0 && w2.noPrefix === 0 && w2.thumbs === 3 && w2.noThumb === 5 && w2.noThumbLeadMountain === 5 && w2.thumbAltless === 0 && w2.fixtureVisible,
  `thumbs ${w2.thumbs} · noThumb ${w2.noThumb} (leading mountain ${w2.noThumbLeadMountain}) · badHint ${w2.badHint} · noPrefix ${w2.noPrefix} · fixture visible ${w2.fixtureVisible}`
);

/* W3 — zero unnamed mouths: pencil + X named per row (8 × 2 = 16) */
const w3 = evalJson(
  `(() => { const rows = ${ROWS}; let btns = 0, unnamed = 0, renBad = 0, delBad = 0; for (const r of rows) { const id = r.getAttribute("data-palette-savedview-row"); const name = r.getAttribute("data-preview-label"); for (const b of r.querySelectorAll("button")) { btns++; if (!(b.getAttribute("aria-label")||"").length) unnamed++; if (b.hasAttribute("data-palette-savedview-rename") && b.getAttribute("aria-label") !== ('Rename saved view \\u201C' + name + '\\u201D')) renBad++; if (b.hasAttribute("data-palette-savedview-delete") && b.getAttribute("aria-label") !== ('Delete saved view \\u201C' + name + '\\u201D')) delBad++; } } return JSON.stringify({ btns, unnamed, renBad, delBad }); })()`
);
check(
  `W3 zero unnamed mouths (${CAP} rows × pencil + X = 16 buttons), the pencil and X speak the bookmark's name exactly`,
  w3.btns === CAP * 2 && w3.unnamed === 0 && w3.renBad === 0 && w3.delBad === 0,
  `btns ${w3.btns} · unnamed ${w3.unnamed} · renBad ${w3.renBad} · delBad ${w3.delBad}`
);

/* W4 — the titles' grammar: the rename teaches Enter/Esc, the delete
   names the job the bookmark lives on */
const w4 = evalJson(
  `(() => { const rows = ${ROWS}; const r0 = rows[0]; const id = r0.getAttribute("data-palette-savedview-row"); const name = r0.getAttribute("data-preview-label"); const hint = r0.getAttribute("data-preview-hint"); const job = hint.replace(/^restore this camera view in /, "").replace(/'s viewer$/, ""); const ren = r0.querySelector("[data-palette-savedview-rename]"); const del = r0.querySelector("[data-palette-savedview-delete]"); return JSON.stringify({ job, renTitle: ren ? ren.getAttribute("title") : null, delTitle: del ? del.getAttribute("title") : null }); })()`
);
const r0Name = w1.labels[0];
check(
  "W4 the mouths' titles: the pencil teaches the keyboard grammar (Enter saves, Esc cancels), the delete names the job's own saved views",
  w4.renTitle === `Rename “${r0Name}” — gives this bookmark a new name (Enter saves, Esc cancels)`,
  `pencil "${(w4.renTitle || "").slice(0, 70)}" · job "${w4.job}"`
);
const w4b = evalJson(
  `(() => { const rows = ${ROWS}; const r0 = rows[0]; const name = r0.getAttribute("data-preview-label"); const hint = r0.getAttribute("data-preview-hint"); const job = hint.replace(/^restore this camera view in /, "").replace(/'s viewer$/, ""); const del = r0.querySelector("[data-palette-savedview-delete]"); return JSON.stringify({ delTitle: del ? del.getAttribute("title") : null, want: 'Delete \\u201C' + name + '\\u201D — removes this bookmark from ' + job + "'s saved views" }); })()`
);
check(
  "W4b the delete title names the row's job (the cross-project row's own speech, palette-sized)",
  w4b.delTitle === w4b.want,
  `"${w4b.delTitle}"`
);

/* W5 — the search law, three legs: the specimens surface; the fixture
   surfaces; a HIDDEN name dissolves the group (the gap finding) */
const setSearch = (text) =>
  evalJson(
    `(() => { const ip = document.querySelector("[cmdk-input]"); if (!ip) return JSON.stringify({ ok: false }); const setV = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set; setV.call(ip, ${JSON.stringify(text)}); ip.dispatchEvent(new Event("input", { bubbles: true })); return JSON.stringify({ ok: true }); })()`
  );
const countRows = () => evalJson(`(() => { const g = ${GRP}; const h = g && g.querySelector("[cmdk-group-heading]"); const rows = g ? [...g.querySelectorAll("[data-palette-savedview-row]")] : []; return JSON.stringify({ rows: rows.length, heading: h ? (h.textContent||"").trim() : null, visible: g ? !g.hidden && g.offsetParent !== null : false, labels: rows.map(r => r.getAttribute("data-preview-label")) }); })()`);
setSearch("t878");
sleep(1);
const w5a = countRows();
const visibleSpecimens = w1.labels.filter((l) => l.startsWith("t878")).length;
check(
  `W5a the search law (specimens): "t878" surfaces exactly the VISIBLE specimens (${visibleSpecimens} of 7 — the hidden 2 unreachable, the gap's first witness)`,
  w5a.rows === visibleSpecimens,
  `rows ${w5a.rows} · visible specimens ${visibleSpecimens}`
);
setSearch("Centered");
sleep(1);
const w5b = countRows();
check(
  "W5b the search law (the fixture): 'Centered' keeps the fixture's own row on the board — the fuzzy matcher's board is wider than an exact count, so the instrument asserts PRESENCE, not the matcher's score",
  w5b.rows >= 1 && (w5b.labels || []).includes(FIXTURE_NAMES[0]) && w5b.visible,
  `rows ${w5b.rows} · fixture row present ${(w5b.labels || []).includes(FIXTURE_NAMES[0])}`
);
const HIDDEN_NAME = hiddenNames[0];
setSearch(HIDDEN_NAME);
sleep(1);
const w5c = countRows();
check(
  `W5c THE GAP FINDING, filmed live: searching the hidden bookmark "${HIDDEN_NAME}" leaves the group with zero rows and HIDES it from the eye (the cap slices BEFORE the filter; the wall's Show-all has no palette counterpart). Build-day fix: filter first, slice after — recorded in the receipt`,
  w5c.rows === 0 && w5c.visible === false,
  `rows ${w5c.rows} · group visible ${w5c.visible}`
);
setSearch("");
sleep(1);
const w5d = countRows();
check(
  "W5d the search cleared: the group returns whole (8 rows, the honest heading again)",
  w5d.rows === CAP && w5d.heading === `Saved views · ${TOTAL} bookmarks — first ${CAP}`,
  `rows ${w5d.rows} · "${w5d.heading}"`
);

/* W6 — the keyboard reach: the pencil rendered, enabled, focus lands;
   the resting opacity-0 is the class contract (focus-visible +
   group-focus-within), not a computed lie */
const w6 = evalJson(
  `(() => { const rows = ${ROWS}; const r0 = rows.find(r => r.getAttribute("data-palette-savedview-row") === "t878-r01") || rows[0]; const p = r0.querySelector("[data-palette-savedview-rename]"); if (!p) return JSON.stringify({ ok: false }); p.focus(); const ae = document.activeElement; const cls = p.className || ""; const out = { ok: true, isAE: ae === p, disabled: p.disabled, rendered: !!p.offsetParent, label: p.getAttribute("aria-label"), hasFV: cls.includes("focus-visible:opacity-100"), hasFW: cls.includes("group-focus-within/item:opacity-100") }; p.blur(); return JSON.stringify(out); })()`
);
check(
  "W6 the keyboard reach: the pencil is rendered, enabled, focus lands — the three-voice reveal's contract aboard (measured where measurable)",
  w6.ok && w6.isAE && w6.disabled === false && w6.rendered && w6.hasFV && w6.hasFW,
  `focus ${w6.isAE} · rendered ${w6.rendered} · contracts ${w6.hasFV}/${w6.hasFW}`
);

/* W7 — the jump law: the handshake spied AT SET-TIME (whatever the
   embed's own clock does later), the inspector arrives, the palette
   closes */
const JUMP_ID = "t878-r01";
const w7a = evalJson(
  `(() => { window.__t878handshake = null; const orig = window.sessionStorage.setItem.bind(window.sessionStorage); window.sessionStorage.setItem = (k, v) => { if (k === "cryoflow:pending-view") window.__t878handshake = v; return orig(k, v); }; const row = [...${ROWS}].find(r => r.getAttribute("data-palette-savedview-row") === "${JUMP_ID}"); if (!row) return JSON.stringify({ ok: false }); row.click(); return JSON.stringify({ ok: true }); })()`
);
sleep(2);
const w7b = evalJson(
  '(() => { const ip = document.querySelector("[cmdk-input]"); const dlg = [...document.querySelectorAll("[role=dialog]")].find(d => !ip || !d.contains(ip)); const lbl = dlg ? dlg.getAttribute("aria-labelledby") : null; const heading = lbl && document.getElementById(lbl) ? (document.getElementById(lbl).textContent || "").trim() : dlg ? (dlg.textContent || "").trim().slice(0, 80) : ""; let hs = window.__t878handshake; try { hs = hs ? JSON.parse(hs) : null; } catch {} return JSON.stringify({ paletteGone: !ip, hasDlg: !!dlg, heading: heading.slice(0, 80), hs }); })()'
);
check(
  "W7 the jump law: the one-shot handshake spied at set-time (jobId + bookmarkId, the embed's own door), the palette closed, the inspector arrived on the row's job",
  w7a.ok && w7b.paletteGone && w7b.hasDlg && w7b.hs && w7b.hs.jobId === JOB_R && w7b.hs.bookmarkId === JUMP_ID && (w7b.heading || "").includes(JOB_R_NAME),
  `handshake ${JSON.stringify(w7b.hs)} · heading "${w7b.heading}" · paletteGone ${w7b.paletteGone}`
);
/* close the inspector (its own Escape law), re-open the palette */
evalJson(
  '(() => { const k = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }); (document.activeElement || document.body).dispatchEvent(k); return "x"; })()'
);
sleep(1);
evalJson(OPEN_DOOR);
sleep(1.5);

/* --------------------------------------------------------------- */
/* Phase R — the rename face (specimens only — the fixture is not     */
/* the walk's to rename)                                              */
/* --------------------------------------------------------------- */
console.log("Phase D — the delete face");
sleep(5); // let the rename face's toasts retire (the vendor's 5s clock) — the delete's toast-poll must see only NEW toasts
/* the bus spy: the cross-mouth broadcast the wall hears */
evalJson(
  '(() => { window.__t878bus = 0; window.addEventListener("cryoflow:saved-views-changed", () => { window.__t878bus++; }); return "spy"; })()'
);
const d1a = evalJson(
  `(() => { const row = [...${ROWS}].find(r => r.getAttribute("data-palette-savedview-row") === "t878-m01"); const x = row && row.querySelector("[data-palette-savedview-delete]"); if (!x) return JSON.stringify({ ok: false }); const disabled = x.disabled; x.click(); return JSON.stringify({ ok: true, disabled, ae: (document.activeElement||{}).tagName }); })()`
);
let d1 = null;
for (let i = 0; i < 8; i++) {
  sleep(0.5);
  d1 = evalJson(
    `(() => { const g = ${GRP}; const h = g && g.querySelector("[cmdk-group-heading]"); const rows = g ? g.querySelectorAll("[data-palette-savedview-row]") : []; return JSON.stringify({ toasts: ${TOASTS}, rows: rows.length, heading: h ? (h.textContent||"").trim() : null, alerts: document.querySelectorAll("[role=alertdialog]").length, bus: window.__t878bus, paletteOpen: !!document.querySelector("[cmdk-input]") }); })()`
  );
  if ((d1.toasts || []).some((t) => t.includes("deleted"))) break;
}
const d1Toast = (d1?.toasts || []).find((t) => t.includes("deleted")) || "";
check(
  "D1 the delete face: NO friction dialog (the palette's own immediate law — the wall's confirm is the wall's), the toast teaches the removal from the job, the row gone at zero wire cost, the heading re-renders 9 — first 8, the cross-mouth bus heard",
  d1a.ok && d1a.disabled === false && d1.alerts === 0 && d1Toast.includes(`View “${nameOf("t878-m01")}” deleted`) && d1Toast.includes(`Removed from ${JOB_M_NAME}'s saved views.`) && d1.rows === 8 && d1.heading === `Saved views · ${TOTAL - 1} bookmarks — first ${CAP}` && d1.bus >= 1 && d1.paletteOpen,
  `click ok ${d1a.ok} · X disabled ${d1a.disabled} · alerts ${d1.alerts} · toast "${d1Toast.slice(0, 90)}" · rows ${d1.rows} · heading "${d1.heading}" · bus ${d1.bus}`
);
/* D2 — the second delete: 9 → 8 total, the "— first" suffix dissolves
   exactly at the cap, rows == total */
evalJson(
  `(() => { const row = [...${ROWS}].find(r => r.getAttribute("data-palette-savedview-row") === "t878-m02"); const x = row && row.querySelector("[data-palette-savedview-delete]"); if (x) x.click(); return "x"; })()`
);
let d2 = null;
for (let i = 0; i < 8; i++) {
  sleep(0.5);
  d2 = evalJson(
    `(() => { const g = ${GRP}; const h = g && g.querySelector("[cmdk-group-heading]"); const rows = g ? g.querySelectorAll("[data-palette-savedview-row]") : []; return JSON.stringify({ rows: rows.length, heading: h ? (h.textContent||"").trim() : null }); })()`
  );
  if ((d2.heading || "").includes(`${TOTAL - 2} bookmarks`)) break;
}
check(
  `D2 the cap's dissolve: ${TOTAL - 2} total == the cap — the "— first" suffix dissolves, the heading speaks the plain truth, rows == total`,
  d2.rows === TOTAL - 2 && d2.heading === `Saved views · ${TOTAL - 2} bookmarks`,
  `rows ${d2.rows} · "${d2.heading}"`
);
/* D3 — the server truth: Mask Create's entry LEFT the gallery (an
   entry is its bookmarks; zero bookmarks → no entry), refine3d alone */
const d3 = await api("/api/views/gallery");
const d3Views = d3.json.views ?? [];
check(
  `D3 the server truth: the gallery drops the emptied entry — one entry (refine3d), ${TOTAL - 2} bookmarks, no Mask Create row`,
  d3.status === 200 && d3Views.length === 1 && d3Views[0]?.jobId === JOB_R && d3Views[0]?.bookmarks?.length === TOTAL - 2,
  `entries ${d3Views.length} · total ${d3Views.reduce((n, v) => n + v.bookmarks.length, 0)}`
);
/* D4 — the focus parked on the palette input after the mutation */
const d4 = evalJson(
  '(() => { const ip = document.querySelector("[cmdk-input]"); return JSON.stringify({ parked: ip ? document.activeElement === ip : false }); })()'
);
check(
  "D4 the focus parked: after the delete spree the palette's input holds the focus (the grammar's home key)",
  d4.parked,
  `parked ${d4.parked}`
);

/* --------------------------------------------------------------- */
/* --------------------------------------------------------------- */
console.log("Phase R — the rename face");
const openRename = (id) =>
  evalJson(
    `(() => { const row = [...${ROWS}].find(r => r.getAttribute("data-palette-savedview-row") === "${id}"); const p = row && row.querySelector("[data-palette-savedview-rename]"); if (!p) return JSON.stringify({ ok: false }); p.click(); return JSON.stringify({ ok: true }); })()`
  );
/* R1 — the edit shell: input autofocused with the name, maxLength 40,
   the "Saved view — " span dissolved into the editor */
openRename("t878-r01");
sleep(0.5);
const r1 = evalJson(
  `(() => { const row = [...${ROWS}].find(r => r.getAttribute("data-palette-savedview-row") === "t878-r01"); const inp = row && row.querySelector("[data-palette-savedview-rename-input]"); return JSON.stringify({ hasInput: !!inp, isAE: inp ? document.activeElement === inp : false, value: inp ? inp.value : null, maxLen: inp ? inp.maxLength : null, label: inp ? inp.getAttribute("aria-label") : null, prefixGone: row ? !(row.textContent || "").includes("Saved view — ") : null }); })()`
);
check(
  "R1 the edit shell: the input autofocused WITH the name, maxLength 40, the aria-label speaking the bookmark, the 'Saved view —' prefix dissolved (you are editing the name itself)",
  r1.hasInput && r1.isAE && r1.value === nameOf("t878-r01") && r1.maxLen === 40 && r1.label === `Rename saved view “${nameOf("t878-r01")}”` && r1.prefixGone === true,
  `AE ${r1.isAE} · value "${r1.value}" · maxLen ${r1.maxLen} · prefixGone ${r1.prefixGone}`
);
/* R2 — the Esc-cancel law: draft, Escape → silent, NO NEW toast (the
   delete face's toasts may still ride the vendor's clock — baseline),
   the server keeps the old name */
const rogue = "t878 rogue name";
const r2Before = evalJson(`(() => JSON.stringify({ toasts: ${TOASTS} }))()`);
evalJson(
  `(() => { const inp = document.querySelector('[data-palette-savedview-rename-input="t878-r01"]'); if (!inp) return "x"; const setV = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set; setV.call(inp, "${rogue}"); inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); return "x"; })()`
);
sleep(1);
const r2 = evalJson(
  `(() => { return JSON.stringify({ inputGone: !document.querySelector('[data-palette-savedview-rename-input="t878-r01"]'), toasts: ${TOASTS} }); })()`
);
const r2Api = await api(`/api/jobs/${JOB_R}/camera-bookmarks`);
const r2Server = (r2Api.json.bookmarks ?? []).find((b) => b.id === "t878-r01")?.name;
const r2Delta = (r2.toasts || []).length - (r2Before.toasts || []).length;
check(
  "R2 the Esc-cancel law: the shell closes, NO NEW toast (delta 0), the server keeps the old name — an edit that never happened is not a fact",
  r2.inputGone && r2Delta === 0 && r2Server === nameOf("t878-r01"),
  `inputGone ${r2.inputGone} · server "${r2Server}" · toast delta ${r2Delta}`
);
/* R3 — the Enter-commit law: the toast speaks old → new on the job,
   the row shows the new name, the server agrees */
const r3New = "t878 r02 renamed";
openRename("t878-r02");
sleep(0.5);
evalJson(
  `(() => { const inp = document.querySelector('[data-palette-savedview-rename-input="t878-r02"]'); if (!inp) return "x"; const setV = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set; setV.call(inp, "${r3New}"); inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); return "x"; })()`
);
let r3 = null;
for (let i = 0; i < 8; i++) {
  sleep(0.5);
  r3 = evalJson(
    `(() => { const row = [...${ROWS}].find(r => r.getAttribute("data-palette-savedview-row") === "t878-r02"); return JSON.stringify({ toasts: ${TOASTS}, rowText: row ? (row.textContent||"").trim().slice(0, 50) : null }); })()`
  );
  if ((r3.toasts || []).some((t) => t.includes("View renamed"))) break;
}
const r3Api = await api(`/api/jobs/${JOB_R}/camera-bookmarks`);
const r3Server = (r3Api.json.bookmarks ?? []).find((b) => b.id === "t878-r02")?.name;
const r3Toast = (r3?.toasts || []).find((t) => t.includes("View renamed")) || "";
check(
  "R3 the Enter-commit law: the toast speaks old → new on the job, the row AND the server agree (the palette's clock renames in place)",
  r3Toast.includes(`“${nameOf("t878-r02")}” is now “${r3New}” on ${JOB_R_NAME}`) && (r3?.rowText || "").includes(r3New) && r3Server === r3New,
  `toast "${r3Toast.slice(0, 80)}" · server "${r3Server}"`
);
/* R4 — the dupe law: rename onto an existing name on the SAME job →
   the warning toast ("Renamed anyway"), then the corrective rename */
const r4a = openRename("t878-r03");
sleep(0.5);
evalJson(
  `(() => { const inp = document.querySelector('[data-palette-savedview-rename-input="t878-r03"]'); if (!inp) return "x"; const setV = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set; setV.call(inp, "${r3New}"); inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); return "x"; })()`
);
let r4 = null;
for (let i = 0; i < 8; i++) {
  sleep(0.5);
  r4 = evalJson(`(() => JSON.stringify({ toasts: ${TOASTS} }))()`);
  if ((r4.toasts || []).some((t) => t.includes("already exists"))) break;
}
const r4Toast = (r4?.toasts || []).find((t) => t.includes("already exists")) || "";
const r4Server1 = await api(`/api/jobs/${JOB_R}/camera-bookmarks`);
const r4Name1 = (r4Server1.json.bookmarks ?? []).find((b) => b.id === "t878-r03")?.name;
check(
  "R4a the dupe law: the warning names the collision AND commits anyway ('Renamed anyway — consider a distinct name so the menu stays tell-apart'), the server carries the dupe",
  r4Toast.includes(`A view named “${r3New}” already exists`) && r4Toast.includes("Renamed anyway") && r4Name1 === r3New,
  `toast "${r4Toast.slice(0, 90)}" · server "${r4Name1}"`
);
/* the corrective rename (a distinct name — the menu stays tell-apart) */
const r4New = "t878 r03 dodged";
openRename("t878-r03");
sleep(0.5);
evalJson(
  `(() => { const inp = document.querySelector('[data-palette-savedview-rename-input="t878-r03"]'); if (!inp) return "x"; const setV = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set; setV.call(inp, "${r4New}"); inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); return "x"; })()`
);
let r4b = null;
for (let i = 0; i < 8; i++) {
  sleep(0.5);
  r4b = evalJson(`(() => JSON.stringify({ toasts: ${TOASTS} }))()`);
  if ((r4b.toasts || []).some((t) => t.includes("View renamed"))) break;
}
check(
  "R4b the corrective rename: the row returns to a distinct name with the honest toast (the dupe's lesson learned in the same breath)",
  (r4b?.toasts || []).some((t) => t.includes("View renamed") && t.includes(r4New)),
  `toast "${((r4b?.toasts || []).find((t) => t.includes("View renamed")) || "").slice(0, 80)}"`
);
/* R5 — the silent-empty law: no draft, NO NEW toast (the vendor's 5s
   clock still holds the rename face's toasts — the baseline is the
   honest comparator, not the region's absolute count), the editor
   unmounts, focus parks on the palette input */
const r5Before = evalJson(`(() => JSON.stringify({ toasts: ${TOASTS} }))()`);
openRename("t878-r01");
sleep(0.5);
evalJson(
  `(() => { const inp = document.querySelector('[data-palette-savedview-rename-input="t878-r01"]'); if (!inp) return "x"; const setV = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set; setV.call(inp, ""); inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); return "x"; })()`
);
sleep(1);
const r5 = evalJson(
  `(() => { const ip = document.querySelector("[cmdk-input]"); return JSON.stringify({ inputGone: !document.querySelector('[data-palette-savedview-rename-input="t878-r01"]'), toasts: ${TOASTS}, focusParked: ip ? document.activeElement === ip : false }); })()`
);
const r5Delta = (r5.toasts || []).length - (r5Before.toasts || []).length;
check(
  "R5 the silent-empty law: no draft → NO NEW toast (delta 0 over the baseline), the editor unmounted, the focus parked on the palette's input — an edit that never happened is not a fact worth announcing",
  r5.inputGone && r5Delta === 0 && r5.focusParked,
  `inputGone ${r5.inputGone} · toast delta ${r5Delta} (before ${(r5Before.toasts || []).length}, after ${(r5.toasts || []).length}) · focusParked ${r5.focusParked}`
);

/* --------------------------------------------------------------- */
/* Phase D — the delete face (the palette's own no-friction law)      */
/* Phase T — the restoration (the fixture comes home)                 */
/* --------------------------------------------------------------- */
console.log("Phase T — the restoration");
const tPutR = await api(`/api/jobs/${JOB_R}/camera-bookmarks`, "PUT", { bookmarks: preRList });
const tPutM = await api(`/api/jobs/${JOB_M}/camera-bookmarks`, "PUT", { bookmarks: preMList });
const tGal = await api("/api/views/gallery");
const tGalViews = tGal.json.views ?? [];
const tGalTotal = tGalViews.reduce((n, v) => n + v.bookmarks.length, 0);
check(
  `T1 the restoration: the fixture home on refine3d (${PRE_TOTAL}), Mask Create empty — the gallery back to one entry, ${PRE_TOTAL} bookmarks`,
  tPutR.status === 200 && tPutM.status === 200 && tGalViews.length === 1 && tGalTotal === PRE_TOTAL,
  `PUT ${tPutR.status}/${tPutM.status} · entries ${tGalViews.length} · total ${tGalTotal}`
);
const absR = await api(`/api/jobs/${JOB_R}/camera-bookmarks`);
const absM = await api(`/api/jobs/${JOB_M}/camera-bookmarks`);
const absRList = absR.json.bookmarks ?? [];
const absMList = absM.json.bookmarks ?? [];
const fixtureBack =
  absRList.length === preRList.length &&
  absRList.every((b, i) => b.id === preRList[i].id && b.name === preRList[i].name);
check(
  `T2 byte-faithful: refine3d holds the fixture exactly (ids + names), Mask Create empty — the t870 law's FULL form, presence included`,
  fixtureBack && absMList.length === 0,
  `[${absRList.map((b) => b.name).join(" | ")}] · maskcreate ${absMList.length}`
);
/* T3 — the palette at the restored world: the fixture's own three rows,
   the plain heading (no suffix — 3 < cap) */
ab("open http://localhost:3000");
sleep(3);
evalJson(OPEN_DOOR);
sleep(2);
const t3 = evalJson(
  `(() => { const g = ${GRP}; const h = g && g.querySelector("[cmdk-group-heading]"); const rows = g ? [...g.querySelectorAll("[data-palette-savedview-row]")] : []; return JSON.stringify({ heading: h ? (h.textContent||"").trim() : null, labels: rows.map(r => r.getAttribute("data-preview-label")) }); })()`
);
check(
  `T3 the palette at the restored world: "Saved views · ${PRE_TOTAL} bookmarks" (no suffix — under the cap), the fixture's own three names on the rows`,
  t3.heading === `Saved views · ${PRE_TOTAL} bookmarks` && t3.labels.join("|") === FIXTURE_NAMES.join("|"),
  `"${t3.heading}" · [${(t3.labels || []).join(" | ")}]`
);
try { ab("screenshot shots-qa/t878-palette-fixture.png"); } catch {}
/* close the palette, land on the dashboard, count the face */
evalJson(
  '(() => { const k = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }); (document.activeElement || document.body).dispatchEvent(k); return "x"; })()'
);
sleep(1);
evalJson(
  '(() => { const t = Array.from(document.querySelectorAll("button")).find((e) => (e.textContent || "").trim() === "Dashboard"); if (t) t.click(); return "x"; })()'
);
sleep(2);
const t4 = evalJson('(() => JSON.stringify({ btns: document.querySelectorAll("button").length }))()');
const worldJobs = await api("/api/jobs");
const jobCount = (worldJobs.json.jobs ?? worldJobs.json).length;
check(
  `T4-T5 the cross-receipt witnesses: the dashboard face back to the t846 receipt's 131 (the fixture's 9 buttons home, ONLY the walk's own rows gone) and the world at 19/19`,
  t4.btns === 131 && jobCount === 19,
  `btns ${t4.btns} · jobs ${jobCount}`
);

/* --------------------------------------------------------------- */
const pass = checks.filter((c) => c.ok).length;
const fail = checks.length - pass;
console.log(`\nPALETTE-SAVEDVIEWS-A11Y t878: ${pass}/${checks.length} ${fail === 0 ? "green" : `RED (${fail})`}`);
writeFileSync(
  RECEIPT,
  JSON.stringify(
    {
      walk: "t878-palette-savedviews-a11y",
      date: new Date().toISOString(),
      preFixture: preRList.map((b) => ({ id: b.id, name: b.name })),
      findings: hiddenNames.length
        ? [
            `SEARCH GAP: the palette's SAVED_VIEWS_CAP=8 slices rows BEFORE cmdk's filter — bookmarks beyond the cap are invisible to search (filmed live on "${hiddenNames[0]}"). Build-day fix: filter the flat list first, slice after, keep the honest "first N" heading.`,
          ]
        : [],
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
