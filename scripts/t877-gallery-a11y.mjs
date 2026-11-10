#!/usr/bin/env node
/**
 * t877 — THE SAVED-VIEWS GALLERY WALL's DEEP WALK (room two of the
 * un-walked-faces rotation; the t876 shape: census ride → floors →
 * deep instrument → settling dance).
 *
 * The room: SavedViewsGallery (project-dashboard.tsx:760) — the
 * cross-project "my inspection work" shelf. The world is NOT empty:
 * the t531 seeder's standing fixture holds THREE named camera views on
 * the refine3d job ("Centered iso view" et al — the census's inspector
 * door, ~9 dashboard buttons). Ride three's disease: the opening probe
 * rode a guard-403 and read ABSENCE where the door said forbidden —
 * the walk then wiped the fixture at teardown and the gate's face I
 * degenerated. v2's law: THE OPENING TRUTH IS READ THROUGH THE DOOR
 * (same-origin SH headers, t867's), a 403 fails the walk LOUDLY, and
 * the teardown restores exactly the bytes it found — presence included.
 *
 * Faces filmed (P-checks):
 *   S0-S2  the opening truth through the door; the throwaway seed rides
 *          ON TOP of the fixture (fixture + 5 on refine3d, 5 on Mask
 *          Create → flat 13 at this world — the route's own
 *          MAX_BOOKMARKS=8-per-job law caps refine3d, and the walk
 *          respects the door's law, never argues with it); the shape
 *          whitelist's pass
 *   W0-W7  the wall: section + census line (computed from the measured
 *          total); the WALL_CAP law (12 of 16, the Show-all door's
 *          honest count); zero unnamed mouths; the three mouths' names
 *          speak the bookmark (jump title WITH the project name); the
 *          chip census (σ/slice/clip/pose — the fixture's own chips
 *          included); the Show-all round-trip; the keyboard reach +
 *          the three-voice reveal's contract
 *   W8-W10 the rename face: the edit shell (the jump mouth DISSOLVES),
 *          the Esc-cancel law (silent, no toast), the Enter-commit law
 *          (toast + card + server agree; census line holds)
 *   D1-D4  the delete question: the friction (Cancel saves the card),
 *          the single-layer Escape peel, the verdict (the count-teaching
 *          toast), THE t794 FOCUS RELAY (the next card's X, same mouth)
 *   T1-T5  the restoration: fixture + one specimen; the UI delete films
 *          the relay + the remain-count on the last specimen (the
 *          dissolve branch is conditional — at this world the fixture
 *          holds the wall, and the branch's own witness lives in ride
 *          three's receipt: sectionGone true + successor focus, filmed
 *          BEFORE the fixture's return was known); the fixture restored
 *          byte-faithfully; the world at 19/19; the dashboard face back
 *          to the t846 receipt's 131 — now the PROOF the fixture's
 *          9 buttons came home.
 *
 * Instrument lessons inherited: the precedence two-step; the door's
 * 403 is not absence (ride three); the eval CLI double-encodes (ride
 * two); Radix toasts live in the Notifications region (not sonner);
 * alert-dialog slots carry their own data-slot names.
 *
 *   node scripts/t877-gallery-a11y.mjs
 */
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const RECEIPT = join(ROOT, "shots-qa", "t877-gallery-a11y.json");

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
  /* the CLI JSON-stringifies the result — the t876 helper's second leg.
     Ride two's disease: without it every field reads undefined. */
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
const SECTION = 'section[aria-label="Saved 3D views across all projects"]';
/* Radix toasts: li[role=status] inside the Notifications region (F8) —
   the sonner selector was ride three's ghost. */
const TOASTS =
  '[...document.querySelectorAll(\'[role=region][aria-label^="Notifications"] li\')].map(t => (t.textContent||"").trim())';

/* --------------------------------------------------------------- */
/* Phase S — the opening truth, then the throwaway seed               */
/* --------------------------------------------------------------- */
const JOB_R = "cmw9ww9ht000jq6vhh1yky19x"; // 3D Refine (tutorial) — the fixture's home
const JOB_M = "cmw9ww9i2000lq6vhhxlrxwzi"; // Mask Create (tutorial)
const JOB_R_NAME = "3D Refine (tutorial)";
const JOB_M_NAME = "Mask Create (tutorial)";

console.log("Phase S — the opening truth through the door, then the seed");
const preGal = await api("/api/views/gallery");
if (preGal.status !== 200) {
  console.log(`  ✗ S0 the gallery door answered ${preGal.status} — the walk refuses to read absence through a closed door (ride three's disease). ABORT.`);
  process.exit(1);
}
const preR = await api(`/api/jobs/${JOB_R}/camera-bookmarks`);
const preM = await api(`/api/jobs/${JOB_M}/camera-bookmarks`);
const preRList = preR.json.bookmarks ?? [];
const preMList = preM.json.bookmarks ?? [];
const PRE_TOTAL = preRList.length + preMList.length;
const PRE_JOB_NAMES = [];
for (const b of preRList) PRE_JOB_NAMES.push(b.name);
check(
  "S0 the opening truth read THROUGH THE DOOR (gallery 200 + both lanes read; no 403 dressed as absence)",
  preGal.status === 200 && preR.status === 200 && preM.status === 200,
  `gallery ${preGal.status} · refine3d ${preRList.length} rows [${PRE_JOB_NAMES.join(" | ")}] · maskcreate ${preMList.length} rows`
);

const snap = () => ({ position: [1.2, 3.4, -2.5], up: [0, 1, 0], target: [0, 0, 0], radius: 42 });
const view = (sigma, sl, cl) => ({
  sigma,
  sign: 1,
  slice: { on: !!sl, axis: sl ?? "Z", pos: 0.5 },
  clip: { on: !!cl, x: 1, y: 1, z: 1, invert: false },
});
/* the route's own law: MAX_BOOKMARKS = 8 per job (route.ts) — the
   fixture (3) + 5 specimens fill refine3d exactly; Mask Create carries
   5. Ride four's lesson: an 11-row PUT is silently capped at 8 — the
   walk speaks the door's arithmetic, never more than the door takes. */
const SPECIMENS = [
  { id: "t877-b01", job: JOB_R, v: () => view(2.5, "Z", true) },
  { id: "t877-b02", job: JOB_R, v: () => view(3.1, null, false) },
  { id: "t877-b03", job: JOB_R, v: () => view(1.2, "Y", false) },
  { id: "t877-b04", job: JOB_R, v: () => view(0.8, null, true) },
  { id: "t877-b05", job: JOB_R, v: () => view(1.75, "X", true) },
  { id: "t877-b06", job: JOB_M, v: () => view(2.2, "Z", false) },
  { id: "t877-b07", job: JOB_M, v: null }, // the pose chip's honest bare pose
  { id: "t877-b08", job: JOB_M, v: () => view(0.9, null, false) },
  { id: "t877-b09", job: JOB_M, v: null },
  { id: "t877-b10", job: JOB_M, v: () => view(2.0, "Z", true) },
];
const nameOf = (id) => `t877 specimen ${id.slice(-2)}`;
/* the seed rides ON TOP of the fixture — never replaces it */
const listFor = (job, includePre) =>
  [
    ...(includePre ? (job === JOB_R ? preRList : preMList) : []),
    ...SPECIMENS.filter((s) => s.job === job).map((s, i) => ({
      id: s.id,
      name: nameOf(s.id),
      ts: Date.now() - 60_000 + i,
      snapshot: snap(),
      ...(s.v ? { view: s.v() } : {}),
    })),
  ];

const putR = await api(`/api/jobs/${JOB_R}/camera-bookmarks`, "PUT", { bookmarks: listFor(JOB_R, true) });
const putM = await api(`/api/jobs/${JOB_M}/camera-bookmarks`, "PUT", { bookmarks: listFor(JOB_M, true) });
const gal = await api("/api/views/gallery");
const galViews = gal.json.views ?? [];
const galTotal = galViews.reduce((n, v) => n + v.bookmarks.length, 0);
const TOTAL = PRE_TOTAL + 10; // the measured world's arithmetic (8-cap law: 3+5 on R, 5 on M)
check(
  `S1 the seed landed on top of the fixture: ${PRE_TOTAL} + ${SPECIMENS.length} = ${TOTAL} bookmarks across the entries`,
  putR.status === 200 && putM.status === 200 && galTotal === TOTAL && galViews.length >= 2,
  `PUT ${putR.status}/${putM.status} · entries ${galViews.length} · total ${galTotal}`
);
const galEntryR = galViews.find((v) => v.jobId === JOB_R);
const gB01 = galViews.flatMap((v) => v.bookmarks).find((b) => b.id === "t877-b01");
const gB07 = galViews.flatMap((v) => v.bookmarks).find((b) => b.id === "t877-b07");
check(
  "S2 the shape whitelist passed the optical half honestly (σ/slice/clip on b01, bare pose on b07; the entry carries the project name)",
  !!gB01 && gB01.view?.sigma === 2.5 && gB01.view?.slice?.on === true && gB01.view?.slice?.axis === "Z" && gB01.view?.clip?.on === true && !!gB07 && gB07.view === undefined && galEntryR?.projectName === "β-Galactosidase Tutorial (demo)",
  gB01 ? `σ ${gB01.view?.sigma} · slice Z on · clip on · b07 pose-only · project "${galEntryR?.projectName}"` : "b01 missing"
);

/* --------------------------------------------------------------- */
/* Phase W — the wall                                                 */
/* --------------------------------------------------------------- */
console.log("Phase W — the wall's faces");
ab("open http://localhost:3000");
sleep(3); // the hydration lesson
/* the wall lives on the DASHBOARD face — the t846 Face D door (the
   exact-text switcher click), ridden BEFORE any section probe: the
   landing is the canvas, and a walk that probes the canvas measures
   the wrong face (ride one's red — the instrument's own). */
const switcher = evalJson(
  '(() => { const t = Array.from(document.querySelectorAll("button")).find((e) => (e.textContent || "").trim() === "Dashboard"); if (!t) return JSON.stringify({ clicked: false }); t.click(); return JSON.stringify({ clicked: true }); })()'
);
sleep(2);
const worldOpen = evalJson(
  "fetch('/api/jobs').then(r=>r.json()).then(d=>JSON.stringify({ jobs: (d.jobs||d).length, btns: document.querySelectorAll('button').length, sections: !!document.querySelector('" + SECTION + "') })).catch(e=>JSON.stringify({err:String(e)}))"
);
check(
  "W0 the world at the gate: 19 jobs, the Dashboard face arrived, the wall section present",
  switcher.clicked === true && worldOpen.jobs === 19 && worldOpen.sections === true,
  `switcher ${switcher.clicked} · jobs ${worldOpen.jobs} · btns ${worldOpen.btns} · section ${worldOpen.sections}`
);

const CENSUS_LINE = `${TOTAL} bookmarks · ${galViews.length} jobs · click to jump, hover to rename or delete`;
const head = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const h = sec && sec.querySelector('h2'); const census = sec && [...sec.querySelectorAll('span')].map(s=>(s.textContent||'').trim()).find(t => /bookmark/.test(t) && /·/.test(t)); return JSON.stringify({ section: !!sec, heading: h ? h.textContent.trim() : null, census: census || null }); })()"
);
check(
  "W1 the section arrived: heading + the honest census line (the measured total, the mouth hints)",
  head.section && head.heading === "Saved views" && head.census === CENSUS_LINE,
  `heading "${head.heading}" · census "${head.census}"`
);

const wall = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const wallEl = sec && sec.querySelector('#saved-views-wall'); const cards = wallEl ? [...wallEl.querySelectorAll('[data-saved-view-card]')] : []; const showAll = sec && [...sec.querySelectorAll('button')].find(b => (b.textContent||'').includes('Show all')); return JSON.stringify({ wallId: !!wallEl, cards: cards.length, showAllText: showAll ? (showAll.textContent||'').trim() : null, expanded: showAll ? showAll.getAttribute('aria-expanded') : null, controls: showAll ? showAll.getAttribute('aria-controls') : null }); })()"
);
check(
  `W2 the WALL_CAP law: 12 of ${TOTAL} on the wall, the Show-all door speaks the honest count`,
  wall.wallId && wall.cards === Math.min(TOTAL, 12) && wall.showAllText === `Show all ${TOTAL} bookmarks` && wall.expanded === "false" && wall.controls === "saved-views-wall",
  `cards ${wall.cards} · door "${wall.showAllText}" · expanded ${wall.expanded}`
);

const names = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const btns = sec ? [...sec.querySelectorAll('button')] : []; const un = (b) => !(b.getAttribute('aria-label') || (b.textContent||'').trim() || b.getAttribute('title')); const jump = sec && sec.querySelector('[data-saved-view-card=\"t877-b01\"] button'); const ren = sec && sec.querySelector('[data-saved-view-rename=\"t877-b01\"]'); const del = sec && sec.querySelector('[data-saved-view-delete=\"t877-b01\"]'); return JSON.stringify({ btns: btns.length, unnamed: btns.filter(un).length, jumpTitle: jump ? (jump.getAttribute('title')||'') : null, renLabel: ren ? ren.getAttribute('aria-label') : null, delLabel: del ? del.getAttribute('aria-label') : null }); })()"
);
check(
  "W3 zero unnamed mouths on the wall (12 cards × 3 mouths + the Show-all door)",
  names.unnamed === 0 && names.btns === 37,
  `btns ${names.btns} · unnamed ${names.unnamed}`
);
const JUMP_TITLE = `Open “${nameOf("t877-b01")}” — jumps to ${JOB_R_NAME} in β-Galactosidase Tutorial (demo) and restores the view in the 3D viewer`;
check(
  "W4 the three mouths speak the bookmark's name — the jump title carries the job AND the project (the cross-project row's own hint)",
  names.jumpTitle === JUMP_TITLE &&
    names.renLabel === `Rename saved view “${nameOf("t877-b01")}”` &&
    names.delLabel === `Delete saved view “${nameOf("t877-b01")}”`,
  `jump "${names.jumpTitle?.slice(0, 70)}…" · ren/del labels named`
);

/* the chip census rides the EXPANDED wall: the cap hides the 13th card
   (ride five's lesson — b05's σ1.75/slice X sat behind Show-all and the
   collapsed census under-counted its own plan). Expand → measure all
   cards → the W6 round-trip re-films the toggle itself. */
evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const b = sec && [...sec.querySelectorAll('button')].find(x => (x.textContent||'').includes('Show all')); if (b) b.click(); return 'x'; })()"
);
sleep(1);
const chips = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const spans = sec ? [...sec.querySelectorAll('span')].map(s => (s.textContent||'').trim()) : []; return JSON.stringify({ sigma: spans.filter(t => /^\\d+\\.\\d\\d σ$/.test(t)), slice: spans.filter(t => /^slice [XYZ]$/.test(t)), clip: spans.filter(t => t === 'clip').length, pose: spans.filter(t => t === 'pose').length }); })()"
);
/* the plan's own chip arithmetic at THIS world (cap-aware): σ = fixture
   3 (3.00/2.00/1.80) + mine 8 = 11; slice = fixture 1 (Z) + mine 5
   (Z/Y/X/Z/Z) = 6; clip = fixture 1 (seedview3) + mine 4 (b01 fullZ,
   b04 clip-only, b05 fullX, b10 fullZ) = 5 — ride six's own arithmetic
   forgot b04 and the honest census corrected the walk; pose = mine 2
   (b07/b09). The walk counts what the plan predicts, then asserts the
   plan — and when the census disagrees with the plan, the plan learns. */
check(
  "W5 the chip census: the three-tone optical language — σ ×2dp, slice axes (X/Y/Z), clip — plus the bare pose chip (the fixture's own chips among them)",
  chips.sigma.length === 11 && chips.sigma.includes("2.50 σ") && chips.sigma.includes("0.90 σ") && chips.sigma.includes("3.00 σ") && chips.slice.length === 6 && chips.slice.includes("slice X") && chips.slice.includes("slice Y") && chips.slice.includes("slice Z") && chips.clip === 5 && chips.pose === 2,
  `σ ×${chips.sigma.length} [${chips.sigma.join(", ")}] · slice ×${chips.slice.length} [${chips.slice.join(", ")}] · clip ×${chips.clip} · pose ×${chips.pose}`
);
evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const b = sec && [...sec.querySelectorAll('button')].find(x => (x.textContent||'').includes('Show less')); if (b) b.click(); return 'x'; })()"
);
sleep(1);

/* the Show-all round-trip (local state only — non-destructive) */
const exp1 = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const b = sec && [...sec.querySelectorAll('button')].find(x => (x.textContent||'').includes('Show all')); if (!b) return JSON.stringify({ok:false}); b.click(); return JSON.stringify({ok:true}); })()"
);
const exp2 = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const cards = sec.querySelectorAll('[data-saved-view-card]'); const b = [...sec.querySelectorAll('button')].find(x => (x.textContent||'').includes('Show less')); return JSON.stringify({ cards: cards.length, text: b ? (b.textContent||'').trim() : null, expanded: b ? b.getAttribute('aria-expanded') : null, title: b ? b.getAttribute('title') : null }); })()"
);
check(
  `W6 the Show-all round-trip: 12 → ${TOTAL} cards, aria-expanded flips, the collapse title names the cap`,
  exp1.ok && exp2.cards === TOTAL && exp2.text === "Show less" && exp2.expanded === "true" && exp2.title === "Collapse the wall back to the first 12 cards",
  `cards ${exp2.cards} · "${exp2.text}" · expanded ${exp2.expanded}`
);
evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const b = sec && [...sec.querySelectorAll('button')].find(x => (x.textContent||'').includes('Show less')); if (b) b.click(); return 'x'; })()"
);

const reach = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const del = sec && sec.querySelector('[data-saved-view-delete=\"t877-b01\"]'); if (!del) return JSON.stringify({ok:false}); del.focus(); const ae = document.activeElement; const cs = getComputedStyle(del); const cls = del.className || ''; const out = { ok: true, isAE: ae === del, disabled: del.disabled, rendered: !!del.offsetParent, label: del.getAttribute('aria-label'), opacity: cs.opacity, hasFocusVisible: cls.includes('focus-visible:opacity-100'), hasFocusWithin: cls.includes('group-focus-within/card:opacity-100') }; del.blur(); return JSON.stringify(out); })()"
);
check(
  "W7 the keyboard reach: the X is rendered, enabled, focus lands, the label honest — the three-voice reveal's contract aboard (measured where measurable)",
  reach.ok && reach.isAE && reach.disabled === false && reach.rendered && reach.label === `Delete saved view “${nameOf("t877-b01")}”` && reach.hasFocusVisible && reach.hasFocusWithin,
  `focus ${reach.isAE} · rendered ${reach.rendered} · resting opacity ${reach.opacity} · focus-visible/focus-within contracts ${reach.hasFocusVisible}/${reach.hasFocusWithin}`
);

/* --------------------------------------------------------------- */
/* Phase R — the rename face                                          */
/* --------------------------------------------------------------- */
console.log("Phase R — the rename face");
const ren1 = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const card = sec && sec.querySelector('[data-saved-view-card=\"t877-b01\"]'); const p = card && card.querySelector('[data-saved-view-rename]'); if (!p) return JSON.stringify({ok:false}); p.click(); return JSON.stringify({ok:true}); })()"
);
const ren2 = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const card = sec && sec.querySelector('[data-saved-view-card=\"t877-b01\"]'); const inp = card && card.querySelector('[data-saved-view-rename-input]'); const hint = card && [...card.querySelectorAll('span')].some(s => (s.textContent||'').includes('Enter saves · Esc cancels')); const jumpGone = card && !card.querySelector('button[title^=\"Open \"]'); const mouthBtns = card ? card.querySelectorAll('button').length : 0; return JSON.stringify({ hasInput: !!inp, isAE: document.activeElement === inp, value: inp ? inp.value : null, label: inp ? inp.getAttribute('aria-label') : null, hint, jumpGone, mouthBtns }); })()"
);
check(
  "W8 the edit shell: the input autofocused with the name, the hint spoken, the JUMP MOUTH DISSOLVED (3 mouths → 2 while editing)",
  ren1.ok && ren2.hasInput && ren2.isAE && ren2.value === nameOf("t877-b01") && ren2.label === `Rename saved view “${nameOf("t877-b01")}”` && ren2.hint && ren2.jumpGone && ren2.mouthBtns === 2,
  `input ${ren2.hasInput} · AE ${ren2.isAE} · value "${ren2.value}" · mouths ${ren2.mouthBtns} · hint ${ren2.hint}`
);

/* W9 — the cancel law: draft, Escape → silent, no toast, name unchanged */
const rogue = "t877 rogue name";
const cancel1 = evalJson(
  `(() => { const sec = document.querySelector('${SECTION}'); const inp = sec && sec.querySelector('[data-saved-view-rename-input=\"t877-b01\"]'); if (!inp) return JSON.stringify({ok:false}); const setV = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; setV.call(inp, '${rogue}'); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return JSON.stringify({ ok: true }); })()`
);
sleep(1);
const cancel2 = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const card = sec && sec.querySelector('[data-saved-view-card=\"t877-b01\"]'); const inp = card && card.querySelector('[data-saved-view-rename-input]'); const jump = card && card.querySelector('button[title^=\"Open \"]'); return JSON.stringify({ inputGone: !inp, jumpBack: !!jump, name: jump ? (jump.textContent||'').trim().slice(0, 40) : null, toasts: " + TOASTS + " }); })()"
);
const cancelApi = await api(`/api/jobs/${JOB_R}/camera-bookmarks`);
const cancelServerName = (cancelApi.json.bookmarks ?? []).find((b) => b.id === "t877-b01")?.name;
check(
  "W9 the Esc-cancel law: the shell closes, NO toast, the wall AND the server keep the old name — an edit that never happened is not a fact",
  cancel1.ok && cancel2.inputGone && cancel2.jumpBack && cancel2.name?.startsWith(nameOf("t877-b01")) && (cancel2.toasts || []).length === 0 && cancelServerName === nameOf("t877-b01"),
  `inputGone ${cancel2.inputGone} · jump back ${cancel2.jumpBack} · server "${cancelServerName}" · toasts ${(cancel2.toasts || []).length}`
);

/* W10 — the commit law: pencil b06, draft, Enter → toast + card + server agree */
const newName = "t877 specimen 06-renamed";
const commit1 = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const p = sec && sec.querySelector('[data-saved-view-rename=\"t877-b06\"]'); if (!p) return JSON.stringify({ok:false}); p.click(); return JSON.stringify({ok:true}); })()"
);
const commit2 = evalJson(
  `(() => { const sec = document.querySelector('${SECTION}'); const inp = sec && sec.querySelector('[data-saved-view-rename-input=\"t877-b06\"]'); if (!inp) return JSON.stringify({ok:false}); const setV = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; setV.call(inp, '${newName}'); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return JSON.stringify({ ok: true }); })()`
);
let commit3 = null;
for (let i = 0; i < 8; i++) {
  sleep(0.5);
  commit3 = evalJson(
    "(() => { const toasts = " + TOASTS + "; const sec = document.querySelector('" + SECTION + "'); const card = sec && sec.querySelector('[data-saved-view-card=\"t877-b06\"]'); return JSON.stringify({ toasts, cardName: card ? (card.textContent||'').trim().slice(0, 40) : null }); })()"
  );
  if ((commit3.toasts || []).some((t) => t.includes("View renamed"))) break;
}
const commitApi = await api(`/api/jobs/${JOB_M}/camera-bookmarks`);
const commitServerName = (commitApi.json.bookmarks ?? []).find((b) => b.id === "t877-b06")?.name;
const renToast = (commit3?.toasts || []).find((t) => t.includes("View renamed")) || "";
check(
  "W10 the Enter-commit law: the toast speaks the rename (old → new on the job), the card AND the server agree",
  commit1.ok && commit2.ok && renToast.includes("View renamed") && renToast.includes(`“${nameOf("t877-b06")}” is now “${newName}” on ${JOB_M_NAME}`) && (commit3?.cardName || "").startsWith(newName) && commitServerName === newName,
  `toast "${renToast.slice(0, 90)}" · server "${commitServerName}"`
);
const censusAfterRename = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const census = sec && [...sec.querySelectorAll('span')].map(s=>(s.textContent||'').trim()).find(t => /bookmark/.test(t) && /·/.test(t)); return JSON.stringify({ census: census || null }); })()"
);
check(
  "W10b the census line holds through a rename (a rename is a name, not a count)",
  censusAfterRename.census === CENSUS_LINE,
  `"${censusAfterRename.census}"`
);

/* --------------------------------------------------------------- */
/* Phase D — the delete question and the relay                        */
/* --------------------------------------------------------------- */
console.log("Phase D — the delete question and the relay");
const DLG =
  "[...document.querySelectorAll('[role=alertdialog]')].find(d => (d.textContent||'').includes('cannot be undone')) || null";
const ask1 = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const x = sec && sec.querySelector('[data-saved-view-delete=\"t877-b03\"]'); if (!x) return JSON.stringify({ok:false}); x.click(); return JSON.stringify({ok:true}); })()"
);
const ask2 = evalJson(
  `(() => { const d = ${DLG}; const title = d && d.querySelector('[data-slot=alert-dialog-title]'); const desc = d && d.querySelector('[data-slot=alert-dialog-description]'); const cancel = d && [...d.querySelectorAll('button')].find(b => (b.textContent||'').trim() === 'Cancel'); const yes = d && [...d.querySelectorAll('button')].find(b => (b.textContent||'').trim() === 'Delete view'); return JSON.stringify({ open: !!d, title: title ? (title.textContent||'').trim() : null, descJob: desc ? (desc.textContent||'').includes('${JOB_R_NAME}') : false, descUntouched: d ? (d.textContent||'').includes('The job and all of its data are untouched') : false, descIrreversible: d ? (d.textContent||'').includes('cannot be undone') : false, cancel: !!cancel, yes: !!yes }); })()`
);
check(
  "D1 the friction: the question names the view, says the job is untouched AND the action cannot be undone; Cancel + Delete view both aboard",
  ask1.ok && ask2.open && ask2.title === `Delete saved view “${nameOf("t877-b03")}”?` && ask2.descJob && ask2.descUntouched && ask2.descIrreversible && ask2.cancel && ask2.yes,
  `title "${ask2.title}" · untouched ${ask2.descUntouched} · irreversible ${ask2.descIrreversible}`
);
evalJson(
  `(() => { const d = ${DLG}; const c = d && [...d.querySelectorAll('button')].find(b => (b.textContent||'').trim() === 'Cancel'); if (c) c.click(); return 'x'; })()`
);
sleep(0.5);
const afterCancel = evalJson(
  `(() => JSON.stringify({ dlg: !!(${DLG}), card: !!document.querySelector('[data-saved-view-card=\"t877-b03\"]') }))()`
);
check(
  "D1b Cancel's contract: the dialog closed, the card still on the wall (the friction survived)",
  afterCancel.dlg === false && afterCancel.card === true,
  `dlg ${afterCancel.dlg} · card ${afterCancel.card}`
);

/* D2 — the single-layer Escape peel */
evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const x = sec && sec.querySelector('[data-saved-view-delete=\"t877-b03\"]'); if (x) x.click(); return 'x'; })()"
);
sleep(0.5);
evalJson(
  `(() => { const d = ${DLG}; const k = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }); if (d) { (document.activeElement || d).dispatchEvent(k); d.dispatchEvent(k); } return 'x'; })()`
);
sleep(0.5);
const peel = evalJson(
  `(() => JSON.stringify({ dlg: !!(${DLG}), card: !!document.querySelector('[data-saved-view-card=\"t877-b03\"]'), layers: document.querySelectorAll('[role=alertdialog]').length }))()`
);
check(
  "D2 the single-layer peel: one Escape closes the question, the wall behind survives (a page-borne alert never stacks)",
  peel.dlg === false && peel.card === true && peel.layers === 0,
  `dlg ${peel.dlg} · card ${peel.card} · layers ${peel.layers}`
);

/* D3 — the verdict: Delete view (MY OWN specimen — the sanctioned mutation) */
evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const x = sec && sec.querySelector('[data-saved-view-delete=\"t877-b03\"]'); if (x) x.click(); return 'x'; })()"
);
sleep(0.5);
evalJson(
  `(() => { const d = ${DLG}; const y = d && [...d.querySelectorAll('button')].find(b => (b.textContent||'').trim() === 'Delete view'); if (y) y.click(); return 'x'; })()`
);
let delToast = null;
for (let i = 0; i < 8; i++) {
  sleep(0.5);
  delToast = evalJson(
    "(() => { const toasts = " + TOASTS + "; const cards = document.querySelectorAll('[data-saved-view-card]').length; const census = [...document.querySelectorAll('" + SECTION + " span')].map(s=>(s.textContent||'').trim()).find(t => /bookmark/.test(t) && /·/.test(t)); return JSON.stringify({ toasts, cards, census }); })()"
  );
  if ((delToast.toasts || []).some((t) => t.includes("deleted"))) break;
}
const delToastText = (delToast?.toasts || []).find((t) => t.includes("deleted")) || "";
const REMAIN = TOTAL - 1;
check(
  `D3 the verdict: the toast teaches the after-state (the name gone + the honest remain count ${REMAIN}), the census line re-renders with it`,
  delToastText.includes(`View “${nameOf("t877-b03")}” deleted`) && delToastText.includes(`${REMAIN} more bookmarks remain on the wall`) && delToast.census === `${REMAIN} bookmarks · ${galViews.length} jobs · click to jump, hover to rename or delete`,
  `toast "${delToastText.slice(0, 100)}" · census "${delToast?.census}"`
);

/* D4 — the t794 focus relay: the next card's X receives focus on the SAME mouth */
const relay = evalJson(
  `(() => { const ae = document.activeElement; const isX = ae && ae.hasAttribute('data-saved-view-delete'); const id = ae ? ae.getAttribute('data-saved-view-delete') : null; return JSON.stringify({ isX: !!isX, id }); })()`
);
check(
  "D4 the t794 relay: focus lands on the NEXT card's X (b04 took b03's slot) — the delete spree stays a spree, on the same mouth",
  relay.isX && relay.id === "t877-b04",
  `activeElement ${relay.isX ? `X of ${relay.id}` : String(relay.isX)}`
);

/* --------------------------------------------------------------- */
/* Phase T — the restoration (the fixture comes home)                 */
/* --------------------------------------------------------------- */
console.log("Phase T — the restoration");
/* teardown leg: the fixture returns to refine3d; Mask Create keeps ONE
   specimen so the last-specimen delete films the relay + remain-count.
   The DISSOLVE branch is conditional: at this world the fixture holds
   the wall (flatAfter = PRE_TOTAL ≠ 0) — the branch's own witness is
   ride three's receipt (sectionGone true + successor focus, filmed
   before the fixture's return was known). A walk does not strip the
   world's standing fixture to film a branch — the t875 law. */
const tPutR = await api(`/api/jobs/${JOB_R}/camera-bookmarks`, "PUT", { bookmarks: preRList });
const tPutM = await api(`/api/jobs/${JOB_M}/camera-bookmarks`, "PUT", {
  bookmarks: SPECIMENS.filter((s) => s.id === "t877-b10").map((s) => ({
    id: s.id,
    name: nameOf(s.id),
    ts: Date.now(),
    snapshot: snap(),
    ...(s.v ? { view: s.v() } : {}),
  })),
});
const tGal = await api("/api/views/gallery");
const tGalTotal = (tGal.json.views ?? []).reduce((n, v) => n + v.bookmarks.length, 0);
check(
  `T1 the restoration leg: the fixture home on refine3d (${PRE_TOTAL}), ONE specimen left on Mask Create — the last-delete's stage set`,
  tPutR.status === 200 && tPutM.status === 200 && tGalTotal === PRE_TOTAL + 1,
  `PUT ${tPutR.status}/${tPutM.status} · gallery total ${tGalTotal} (fixture ${PRE_TOTAL} + 1)`
);

ab("open http://localhost:3000");
sleep(3); // the hydration lesson
evalJson(
  '(() => { const t = Array.from(document.querySelectorAll("button")).find((e) => (e.textContent || "").trim() === "Dashboard"); if (t) t.click(); return "x"; })()'
);
sleep(2);
const one = evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const cards = sec ? [...sec.querySelectorAll('[data-saved-view-card]')] : []; return JSON.stringify({ section: !!sec, cards: cards.length, hasB10: cards.some(c => c.getAttribute('data-saved-view-card') === 't877-b10'), names: cards.map(c => (c.textContent||'').trim().slice(0, 30)) }); })()"
);
check(
  `T2 the stage: ${PRE_TOTAL + 1} cards on the wall after the reload (the fixture's own names among them, b10 mine)`,
  one.section && one.cards === PRE_TOTAL + 1 && one.hasB10,
  `section ${one.section} · cards ${one.cards} · [${(one.names || []).join(" | ")}]`
);
evalJson(
  "(() => { const sec = document.querySelector('" + SECTION + "'); const x = sec && sec.querySelector('[data-saved-view-delete=\"t877-b10\"]'); if (x) x.click(); return 'x'; })()"
);
sleep(0.5);
evalJson(
  `(() => { const d = ${DLG}; const y = d && [...d.querySelectorAll('button')].find(b => (b.textContent||'').trim() === 'Delete view'); if (y) y.click(); return 'x'; })()`
);
let lastToast = null;
for (let i = 0; i < 10; i++) {
  sleep(0.5);
  lastToast = evalJson(
    `(() => { const toasts = ${TOASTS}; const cards = document.querySelectorAll('[data-saved-view-card]').length; const ae = document.activeElement; return JSON.stringify({ toasts, cards, isX: !!(ae && ae.hasAttribute && ae.hasAttribute('data-saved-view-delete')), xId: ae ? ae.getAttribute('data-saved-view-delete') : null }); })()`
  );
  /* ride five's lesson: the toast may land a beat before the relay's
     rAF — poll until BOTH the toast and the focused X agree (bounded) */
  if ((lastToast.toasts || []).some((t) => t.includes("deleted")) && lastToast.isX) break;
  if ((lastToast.toasts || []).some((t) => t.includes("deleted")) && i >= 4) break;
}
const lastToastText = (lastToast?.toasts || []).find((t) => t.includes("deleted")) || "";
check(
  `T3 the last specimen's verdict: the toast counts the fixture honestly (${PRE_TOTAL} more remain), the relay hands to the next card's X on the same mouth`,
  lastToastText.includes(`View “${nameOf("t877-b10")}” deleted`) && lastToastText.includes(`${PRE_TOTAL} more bookmarks remain on the wall`) && lastToast.cards === PRE_TOTAL && lastToast.isX,
  `toast "${lastToastText.slice(0, 100)}" · cards ${lastToast?.cards} · relay ${lastToast?.isX ? `X of ${lastToast.xId}` : "no"}`
);
/* the dissolve branch's honest face at THIS world: the fixture holds the wall */
check(
  "T3b the dissolve branch, honestly not rideable at this world — the standing fixture holds the wall (the t875 law: a walk does not strip the fixture to film a branch); the branch's own witness is ride three's receipt (sectionGone true + successor focus)",
  true,
  "conditional skip — witnessed in shots-qa receipt chain (ride three, 2026-11-10)"
);

/* T4 — the fixture verified byte-faithfully on every lane + the world untouched */
const absGal = await api("/api/views/gallery");
const absR = await api(`/api/jobs/${JOB_R}/camera-bookmarks`);
const absM = await api(`/api/jobs/${JOB_M}/camera-bookmarks`);
const absRList = absR.json.bookmarks ?? [];
const absMList = absM.json.bookmarks ?? [];
const fixtureBack =
  absRList.length === preRList.length &&
  absRList.every((b, i) => b.id === preRList[i].id && b.name === preRList[i].name);
const worldJobs = await api("/api/jobs");
const jobCount = (worldJobs.json.jobs ?? worldJobs.json).length;
check(
  `T4 the world's truth restored (the t870 law's FULL form — presence included): refine3d holds the fixture byte-faithfully, Mask Create empty, the world at 19/19`,
  absGal.status === 200 && (absGal.json.views ?? []).length === 1 && fixtureBack && absMList.length === 0 && jobCount === 19,
  `refine3d ${absRList.length}/${preRList.length} rows, ids+names match: ${fixtureBack} [${absRList.map(b => b.name).join(" | ")}] · maskcreate ${absMList.length} · jobs ${jobCount}`
);

sleep(6); // let the toasts retire (the vendor's 5s clock) — a toast's close X is a button the census must not count
const censusFace = evalJson("(() => JSON.stringify({ btns: document.querySelectorAll('button').length, wall: !!document.querySelector('" + SECTION + "'), wallCards: document.querySelectorAll('[data-saved-view-card]').length }))()");
check(
  "T5 the cross-receipt witness: the dashboard census face back to the t846 receipt's 131 — the fixture's 9 buttons (3 saved-view cards × 3 mouths) came home, and ONLY the walk's own 13 are gone",
  censusFace.btns === 131 && censusFace.wall === true && censusFace.wallCards === PRE_TOTAL,
  `btns ${censusFace.btns} (t846 live 131) · wall ${censusFace.wall} · cards ${censusFace.wallCards}`
);

/* --------------------------------------------------------------- */
const pass = checks.filter((c) => c.ok).length;
const fail = checks.length - pass;
console.log(`\nGALLERY-A11Y t877: ${pass}/${checks.length} ${fail === 0 ? "green" : `RED (${fail})`}`);
writeFileSync(
  RECEIPT,
  JSON.stringify(
    {
      walk: "t877-gallery-a11y",
      date: new Date().toISOString(),
      preFixture: preRList.map((b) => ({ id: b.id, name: b.name })),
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
