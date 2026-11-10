#!/usr/bin/env node
/**
 * t881 — THE PALETTE'S NOTES ROOMS' DEEP WALK (room six of the
 * un-walked-faces rotation; the t878–t880 shape) — the room that WRITES
 * its own subject and then dissolves it.
 *
 * The two Notes groups (the palette's last unfilmed store-derived
 * siblings, the t881 guidance's room six):
 *   · "Notes · N annotated job(s)"  — hasJudgment jobs (lib/class-notes.ts:
 *     job-level note OR classNotes entries), one row per judged job, the
 *     note TEXT as the searchable payload (a "note" leading token plus the
 *     fused class-note texts), the amber class-count badge when the host
 *     carries class notes, jumpToJob arrival.
 *   · "Class notes · N annotation(s)" — one row per noted class on IDLE
 *     select2d hosts whose upstream classification completed, the class
 *     chip + note text + host name, jumpToClassNote deep-link arrival
 *     (params tab + focusCls), capped at 12 with the heading honest about
 *     the total.
 *
 * THE WORLD AS FOUND carries zero judgments (19 jobs, every note null,
 * zero classNotes) and ZERO idle select2d hosts — so this room's honest
 * cold-open face is the PLANNED ABSENCE of both groups, and the Class
 * notes group's presence contract CANNOT be filmed in this world (its
 * status gate has no stage). The Notes group's presence contract CAN be
 * filmed — through the app's own writing hand: the inspector's note
 * editor (the JobNoteSection, the one place a note is written). So the
 * walk is a MUTATING walk, the room's first: it writes one note through
 * the real UI, films the group mounting, the search laws, the arrival —
 * then clears the note through the SAME editor and films the group
 * DISSOLVE (the honest-empty arm). Every mutation is named and owned:
 *   ① the note itself (written AND erased — the PATCH law "": clears →
 *      stored as NULL, the world keeps no ash; the only moved byte left
 *      is the note channel's own @updatedAt, named in the receipt)
 *   ② the trail's new head (the W1 inspector jump — t684's law, the
 *      feature IS the mutation)
 * The Class notes group's presence walk (rows, chips, the deep link's
 * params-tab arrival, the 200-class cap) is the NAMED HONEST SKIP: it
 * needs an idle select2d host with a completed upstream — a job this
 * world does not carry and a non-build day does not create (the adoption
 * world is the t874 build-day item). Its absence IS filmed, with the
 * closing gate named (the STATUS gate of the three-gate predicate).
 *
 * Faces filmed (~15 checks):
 *   S0  the plan from the API + hasJudgment re-derived: 19 jobs, idle 0,
 *       noted 0, select2d candidates 1 → status gate 0 → the Class notes
 *       door closed at its middle gate (upstream gate moot)
 *   S1  the cold-open planned absence of BOTH Notes groups + the seven
 *       t880 headings and the walked siblings still in the room
 *   S2  the source's own law re-parsed at run time: the two heading
 *       templates, hasJudgment's identity (the palette imports the lib
 *       predicate — one reader, every surface), CLASS_NOTE_CAP = 12
 *   W1  the host jump through the Jobs group (the trail's named mutation)
 *   W2  the write: the inspector's note editor takes the note, the
 *       debounced flush lands ("saved"), the header spotlight chip counts
 *       0 → 1 (hasJudgment's cross-surface law — the SAME predicate)
 *   W3  THE GROUP MOUNTS: "Notes · 1 annotated job" verbatim, the row's
 *       label/hint/middle-column/badge-absence dialect
 *   W4  the search laws: "note" lands the row (the leading token), a
 *       phrase from the note's body lands the SAME row (the payload law)
 *   W5  the Class notes group stays ABSENT with a noted job now in the
 *       room (the two groups' independence; the gate named)
 *   W6  the arrival: the Notes row fires → the inspector on the host
 *   D1  the erase: the same editor clears, "saved", the chip back to 0
 *   D2  THE GROUP DISSOLVES: no Notes heading (the honest-empty arm —
 *       the source law's other face: no judgments, no group)
 *   T1  the world byte-intact: 19/19 ids, the host's payload projection
 *       byte-same, note NULL again — the two named fingerprints owned
 *   T2  the faces stable after reload (the dashboard census face 131)
 *   T3  the trail's head survives the reload (the named mutation's law)
 *
 * Instrument lessons inherited (t877–t880): JSON.stringify every browser
 * return; single-quoted selectors in eval strings; cancelable:true keys;
 * the clean-stage helper before every leg (the poisoned-stage cascade);
 * the palette opens over the inspector (dialogs stack).
 *
 *   node scripts/t881-palette-notes-a11y.mjs
 */
import { execSync } from "node:child_process";
import { writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const RECEIPT = join(ROOT, "shots-qa", "t881-palette-notes-a11y.json");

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
  if (typeof out === "string") {
    try {
      out = JSON.parse(out);
    } catch {
      return { _raw: String(out).slice(0, 160) };
    }
  }
  return out;
};

const BASE = "http://localhost:3000";
const SH = {
  Origin: BASE,
  Referer: `${BASE}/`,
  "Sec-Fetch-Site": "same-origin",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Dest": "empty",
  "Content-Type": "application/json",
};
const api = async (path, opts) => {
  const r = await fetch(`${BASE}${path}`, { headers: SH, ...opts });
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
  `(() => { const g = ${GRP_BY(t)}; const rows = g ? [...g.querySelectorAll("[cmdk-item]")] : []; return JSON.stringify(rows.map(r => ({ label: r.getAttribute("data-preview-label"), hint: r.getAttribute("data-preview-hint"), text: (r.textContent||"").trim().slice(0, 90), badge: r.querySelector("[data-palette-note-classbadge]") ? r.querySelector("[data-palette-note-classbadge]").getAttribute("data-palette-note-classcount") : null }))); })()`;
const ESCAPE =
  '(() => { const k = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }); (document.activeElement || document.body).dispatchEvent(k); return "x"; })()';
const clickRow = (groupText, labelPart) =>
  evalJson(
    `(() => { const g = ${GRP_BY(groupText)}; const row = g && [...g.querySelectorAll("[cmdk-item]")].find(r => (r.getAttribute("data-preview-label")||"").includes(${JSON.stringify(labelPart)}) || (r.textContent||"").includes(${JSON.stringify(labelPart)})); if (!row) return JSON.stringify({ ok: false }); row.click(); return JSON.stringify({ ok: true }); })()`
  );
const cleanStage = async () => {
  for (let i = 0; i < 4; i++) {
    const s = evalJson('(() => JSON.stringify({ ip: !!document.querySelector("[cmdk-input]"), dlgs: document.querySelectorAll("[role=dialog]").length }))()');
    if (!s.ip && s.dlgs === 0) return true;
    evalJson(ESCAPE);
    sleep(1.2);
  }
  return false;
};
/* the inspector's smart default tab lands a completed job on RESULTS;
   the note editor lives on the OVERVIEW tab (JobNoteSection inside
   OverviewTab). The Radix tab answers FOCUS, not a synthetic click:
   the roving-focus group activates on focus, and a bare .click() never
   reached onValueChange (ride two's lesson) — focus() is the door. */
const ensureOverviewTab = async () => {
  for (let i = 0; i < 4; i++) {
    const s = evalJson('(() => { const ed = document.querySelector("[data-note-editor]"); if (ed) return JSON.stringify({ ok: true }); const tabs = [...document.querySelectorAll("[role=tab]")]; const ov = tabs.find(t => /^Overview/.test((t.textContent||"").trim())); if (ov) { ov.focus(); return JSON.stringify({ ok: false, focused: true }); } return JSON.stringify({ ok: false, tabs: tabs.map(t => (t.textContent||"").trim()) }); })()');
    if (s.ok) return true;
    sleep(1.2);
  }
  return false;
};

/* the note editor's React-controlled textarea: the native setter speaks
   React's dialect (the input event carries the new value into the draft) */
const TYPE_NOTE = (text) =>
  evalJson(`(() => { const ed = document.querySelector("[data-note-editor]"); if (!ed) return JSON.stringify({ ok: false, why: "no editor" }); const ta = ed.querySelector("textarea"); if (!ta) return JSON.stringify({ ok: false, why: "no textarea" }); const set = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set; set.call(ta, ${JSON.stringify(text)}); ta.dispatchEvent(new Event("input", { bubbles: true })); return JSON.stringify({ ok: true }); })()`);
const NOTE_STATE = '(() => { const ed = document.querySelector("[data-note-editor]"); return JSON.stringify(ed ? { state: ed.getAttribute("data-note-state") } : { state: "gone" }); })()';
const SPOT_CHIP = '(() => { const c = document.querySelector("[data-note-spotlight-count]"); return JSON.stringify({ present: !!c, count: c ? Number(c.getAttribute("data-note-spotlight-count")) : null, disabled: c ? c.disabled : null }); })()';

/* the source's own law, re-parsed at run time (the plan's recital).
   The heading templates are tested against the source DIRECTLY — the
   Class notes template nests a template literal (` — first ${…}`), so a
   [^`]* extraction breaks at the nested backtick (ride one's lesson). */
const palSrc = readFileSync(join(ROOT, "src/components/workflow/command-palette.tsx"), "utf8");
const cnSrc = readFileSync(join(ROOT, "src/lib/class-notes.ts"), "utf8");
const notesHeadingLaw = /heading=\{`Notes · \$\{notedJobs\.length\} annotated job/.test(palSrc);
const classHeadingLaw = /heading=\{`Class notes · \$\{notedClasses\.length\} annotation/.test(palSrc);
const capSuffixLaw = /— first \$\{notedClassRows\.length\}/.test(palSrc);
const classNoteCap = Number((palSrc.match(/const CLASS_NOTE_CAP = (\d+)/) || [])[1]);
const paletteReadsLibPredicate = /hasJudgment/.test(palSrc) && /import \{[^}]*hasJudgment[^}]*\} from "@\/lib\/class-notes"/.test(palSrc);

/* the walk's re-implementation of hasJudgment (documented twin) */
const cnOf = (j) => {
  try {
    return JSON.parse(j.params?.classNotes || "{}") ?? {};
  } catch {
    return {};
  }
};
const hasJudgment = (j) => !!j.note || Object.values(cnOf(j)).some((v) => typeof v === "string" && v.trim() !== "");

/* --------------------------------------------------------------- */
console.log("Phase S — the plan, the cold-open absence, the source's law");
const jobsRes = await api("/api/jobs");
const jobsAll = jobsRes.json.jobs ?? jobsRes.json ?? [];
const idleJobs = jobsAll.filter((j) => (j.status ?? "").toLowerCase() === "idle");
const notedAll = jobsAll.filter(hasJudgment);
const sel2d = jobsAll.filter((j) => String(j.type).toLowerCase() === "select2d");
const sel2dIdle = sel2d.filter((j) => (j.status ?? "").toLowerCase() === "idle");
const HOST = jobsAll.find((j) => j.name === "Motion Correction 1");
const NOTE_TEXT = "QA walk t881 — good classes near ice edge, feed to 2D";

if (jobsRes.status !== 200 || !HOST) {
  console.log("  ✗ S0 the jobs door failed or the host is missing — the walk refuses to plan from absence. ABORT.");
  process.exit(1);
}
check(
  `S0 the plan from the API + hasJudgment re-derived: ${jobsAll.length} jobs (idle ${idleJobs.length}), noted ${notedAll.length} at cold open (the world as found carries zero judgments); the Class notes predicate's world: ${sel2d.length} select2d candidate(s) → ${sel2dIdle.length} idle after the STATUS gate → the door closed at its middle gate (the upstream gate moot)`,
  jobsAll.length === 19 && idleJobs.length === 0 && notedAll.length === 0 && sel2d.length === 1 && sel2dIdle.length === 0,
  `jobs ${jobsAll.length} · noted ${notedAll.length} · select2d ${sel2d.length} (idle ${sel2dIdle.length})`
);

ab("open http://localhost:3000");
sleep(3); // the hydration lesson
evalJson(OPEN_DOOR);
sleep(2);
const heads0 = evalJson(HEADINGS);
const SEVEN = ["Jobs", "Add job type", "Add with preset", "Projects", "Workspaces", "Engine", "Canvas & app"];
check(
  "S1 the cold-open planned absence of BOTH Notes groups (no judgments → no group; no idle select2d host → no class-notes rows — a promise the palette must not make) + the seven t880 headings and the walked siblings still in the room",
  !heads0.some((h) => h.startsWith("Notes")) && !heads0.some((h) => h.startsWith("Class notes")) && SEVEN.every((s) => heads0.includes(s)) && heads0.some((h) => h.startsWith("Frame galleries")) && heads0.some((h) => h.startsWith("Saved views")),
  `notes absent ${!heads0.some((h) => h.startsWith("Notes"))} · classnotes absent ${!heads0.some((h) => h.startsWith("Class notes"))}`
);
check(
  "S2 the source's own law re-parsed at run time: the Notes heading template, the Class notes heading template (with its cap-suffix law ` — first N`), CLASS_NOTE_CAP = 12, and the palette importing hasJudgment from lib/class-notes (the ONE-predicate law: the canvas lens, the header chip, the dashboard filter and this room read the same function)",
  notesHeadingLaw && classHeadingLaw && capSuffixLaw && classNoteCap === 12 && paletteReadsLibPredicate && /a job carries human judgment if it has a job-level note OR any class/.test(cnSrc),
  `cap ${classNoteCap} · headings ${notesHeadingLaw}/${classHeadingLaw} · cap-suffix ${capSuffixLaw} · lib-import ${paletteReadsLibPredicate}`
);
evalJson(ESCAPE);
sleep(1);

/* --------------------------------------------------------------- */
console.log("Phase W — the write that makes the room");
const w0 = await cleanStage();
evalJson(OPEN_DOOR);
sleep(1.5);
const w1 = clickRow("Jobs", HOST.name);
sleep(2.5);
const w1v = evalJson('(() => { const dlgs = [...document.querySelectorAll("[role=dialog]")]; const main = dlgs.find(d => (d.textContent||"").includes("job inspector")); return JSON.stringify({ paletteGone: !document.querySelector("[cmdk-input]"), dlgCount: dlgs.length, mainTitle: main ? ((document.getElementById(main.getAttribute("aria-labelledby")||"") || {}).textContent || main.querySelector("h2")?.textContent || "").trim().slice(0, 60) : null }); })()');
check(
  `W1 the host jump through the Jobs group: the palette closed, the inspector on "${HOST.name}" — the trail's named mutation ② begins here (t684's law: the jump speaks to the trail)`,
  w0 && w1.ok && w1v.paletteGone && w1v.dlgCount === 1 && (w1v.mainTitle || "").includes(HOST.name),
  `dlg ${w1v.dlgCount} · title "${w1v.mainTitle}"`
);

const chip0 = evalJson(SPOT_CHIP);
const ovReached = await ensureOverviewTab();
const w2 = ovReached ? TYPE_NOTE(NOTE_TEXT) : { ok: false };
sleep(2.6); // the 600ms debounce + the PATCH round-trip
const st2 = evalJson(NOTE_STATE);
const chip1 = evalJson(SPOT_CHIP);
const apiHost1 = await api("/api/jobs");
const hostAfterWrite = (apiHost1.json.jobs ?? []).find((j) => j.id === HOST.id);
check(
  'W2 THE WRITE: the inspector\'s Overview tab reached (the note editor\'s home — the smart default had landed the completed job on Results), the editor (the one place a note is written — the notes-wall\'s own doctrine) took the note, the debounced flush landed (data-note-state "saved"), the header spotlight chip counted 0 → 1 and armed (hasJudgment\'s cross-surface law — the SAME predicate the palette reads), the API carries the note',
  ovReached && w2.ok && st2.state === "saved" && chip0.count === 0 && chip1.count === 1 && chip1.disabled === false && (hostAfterWrite?.note ?? "") === NOTE_TEXT,
  `overview ${ovReached} · state "${st2.state}" · chip ${chip0.count} → ${chip1.count} · api note ${(hostAfterWrite?.note ?? "null").slice(0, 30)}`
);

evalJson(OPEN_DOOR);
sleep(1.6);
const headsW = evalJson(HEADINGS);
const notesRows = evalJson(groupRows("Notes · 1 annotated job"));
const nr = (notesRows || [])[0] || {};
check(
  'W3 THE GROUP MOUNTS: heading "Notes · 1 annotated job" (the re-parsed template\'s 1-job dialect, no plural s), the row speaks the host by name, the hint "jump to the note\'s job and open its inspector", the middle column carries the note TEXT, and NO class badge (the host carries no class notes — the capsule\'s honest-absent arm)',
  headsW.includes("Notes · 1 annotated job") && nr.label === HOST.name && nr.hint === "jump to the note's job and open its inspector" && (nr.text || "").includes("ice edge") && nr.badge === null,
  `heading ${headsW.includes("Notes · 1 annotated job")} · label "${nr.label}" · badge ${nr.badge}`
);
try { ab("screenshot shots-qa/t881-palette-notes-room.png"); } catch {}

/* W4 — the search laws: the leading token and the fused payload */
const searchLands = (q) =>
  evalJson(`(() => { const ip = document.querySelector("[cmdk-input]"); if (!ip) return JSON.stringify({ ok: false }); const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set; set.call(ip, ${JSON.stringify(q)}); ip.dispatchEvent(new Event("input", { bubbles: true })); return JSON.stringify({ ok: true }); })()`);
const notesGroupVisible = () =>
  evalJson(`(() => { const g = ${GRP_BY("Notes · 1 annotated job")}; const rows = g ? [...g.querySelectorAll("[cmdk-item]")] : []; return JSON.stringify({ visible: !!g, n: rows.length, labels: rows.map(r => r.getAttribute("data-preview-label")) }); })()`);
const s1v = searchLands("note");
sleep(1.2);
const land1 = notesGroupVisible();
const s2v = searchLands("ice edge");
sleep(1.2);
const land2 = notesGroupVisible();
searchLands("");
sleep(1.0);
check(
  'W4 the search laws: the leading token "note" lands the host row (the value\'s own first word), and "ice edge" — a PHRASE from the note\'s body, absent from the job\'s name and type — lands the SAME row (the note text is the searchable payload; the scientist\'s own words are the index)',
  s1v.ok && land1.visible && (land1.labels || []).includes(HOST.name) && s2v.ok && land2.visible && (land2.labels || []).includes(HOST.name),
  `"note" → ${JSON.stringify(land1.labels)} · "ice edge" → ${JSON.stringify(land2.labels)}`
);
evalJson(ESCAPE);
sleep(1);

/* W5 — the Class notes group stays absent WITH a noted job in the room */
evalJson(OPEN_DOOR);
sleep(1.6);
const headsW5 = evalJson(HEADINGS);
check(
  "W5 the two groups' independence: with ONE noted job now in the room, the Class notes group is STILL absent — its own three-gate predicate (select2d × idle × upstreamDone) has no stage in this world (zero idle select2d hosts, the S0 plan), and the Notes group's mount did not conjure it",
  headsW5.includes("Notes · 1 annotated job") && !headsW5.some((h) => h.startsWith("Class notes")),
  `notes ${headsW5.includes("Notes · 1 annotated job")} · classnotes absent ${!headsW5.some((h) => h.startsWith("Class notes"))}`
);

/* W6 — the arrival: the Notes row fires */
const w6 = clickRow("Notes · 1 annotated job", HOST.name);
sleep(2.2);
const w6v = evalJson('(() => { const dlgs = [...document.querySelectorAll("[role=dialog]")]; const main = dlgs.find(d => (d.textContent||"").includes("job inspector")); return JSON.stringify({ paletteGone: !document.querySelector("[cmdk-input]"), dlgCount: dlgs.length, mainTitle: main ? ((document.getElementById(main.getAttribute("aria-labelledby")||"") || {}).textContent || main.querySelector("h2")?.textContent || "").trim().slice(0, 60) : null }); })()');
check(
  "W6 the arrival: the Notes row fires → the palette closes, the inspector on the host (jumpToJob's shape — the same door the Jobs group opens; the note's row and the job's row land in the same place)",
  w6.ok && w6v.paletteGone && w6v.dlgCount === 1 && (w6v.mainTitle || "").includes(HOST.name),
  `dlg ${w6v.dlgCount} · title "${w6v.mainTitle}"`
);
skip(
  "S3 the Class notes group's PRESENCE walk is the named honest skip: rows, the class chip, the host-name column, the jumpToClassNote deep link (params tab + focusCls) and the 12-cap heading suffix need an IDLE select2d host with a completed upstream — this world carries none and a non-build day creates none (the adoption world is the t874 build-day item); its ABSENCE is filmed at S1 and W5 with the gate named",
  "the build-day bill carries the idle-host prerequisite"
);

/* --------------------------------------------------------------- */
console.log("Phase D — the dissolve (the honest-empty arm)");
/* NO cleanStage here: the inspector is the room's writing hand and MUST
   stay open (a stage-clean escape would close it — ride two's lesson);
   the palette is already closed by W6's arrival. */
const dlgFace = evalJson('(() => JSON.stringify({ inspector: [...document.querySelectorAll("[role=dialog]")].some(d => (d.textContent||"").includes("job inspector")), paletteGone: !document.querySelector("[cmdk-input]") }))()');
const ov2 = await ensureOverviewTab();
const w2b = ov2 ? TYPE_NOTE("") : { ok: false };
sleep(2.6);
const st2b = evalJson(NOTE_STATE);
const chip2 = evalJson(SPOT_CHIP);
const apiHost2 = await api("/api/jobs");
const hostAfterClear = (apiHost2.json.jobs ?? []).find((j) => j.id === HOST.id);
check(
  'D1 THE ERASE through the same editor: the inspector still open (the room\'s writing hand never left), the note cleared, the flush landed ("saved"), the header chip counted 1 → 0 and disarmed again, and the API carries NULL (the PATCH law: "" clears → stored as NULL — the write channel\'s own way of forgetting)',
  dlgFace.inspector && dlgFace.paletteGone && ov2 && w2b.ok && st2b.state === "saved" && chip2.count === 0 && chip2.disabled === true && hostAfterClear?.note === null,
  `inspector ${dlgFace.inspector} · state "${st2b.state}" · chip ${chip1.count} → ${chip2.count} · api note ${JSON.stringify(hostAfterClear?.note)}`
);

evalJson(ESCAPE);
sleep(1);
evalJson(OPEN_DOOR);
sleep(1.6);
const headsD = evalJson(HEADINGS);
check(
  "D2 THE GROUP DISSOLVES: with the note erased, the Notes group is gone — no heading, no row, no ghost (the source law's other face: {notedJobs.length > 0 && …} — a group that exists only while its predicate does)",
  !headsD.some((h) => h.startsWith("Notes")) && SEVEN.every((s) => headsD.includes(s)),
  `notes absent ${!headsD.some((h) => h.startsWith("Notes"))}`
);
evalJson(ESCAPE);
sleep(1);

/* the journal's named restoration (the THIRD named mutation): the walk's
   two gestures (the write, the erase) each landed a "note" event in the
   job journal — the per-browser localStorage lens (cryoflow.job-journal:v1)
   whose second reading (Task 720) renders them as dashboard buttons. The
   events are TRUE, but they are the WALK's story, not the job's: leaving
   them would permanently shift the t846 gate's bit-for-bit faces for
   every future window. The receipt IS their memory now — the lens goes
   back to the world's own face (the same named-restore discipline as the
   fixture checkout law). */
const hostId = HOST.id;
const JOURNAL_READ = '(() => { const map = JSON.parse(localStorage.getItem("cryoflow.job-journal:v1") || "{}"); const evs = map[' + JSON.stringify(hostId) + '] || []; return JSON.stringify({ noteEvents: evs.filter(e => e.kind === "note").length, total: evs.length }); })()';
const jBefore = evalJson(JOURNAL_READ);
const JOURNAL_CLEAN = '(() => { const K = "cryoflow.job-journal:v1"; const map = JSON.parse(localStorage.getItem(K) || "{}"); const id = ' + JSON.stringify(hostId) + '; const evs = map[id] || []; const notes = evs.filter(e => e.kind === "note"); const rest = evs.filter(e => e.kind !== "note"); if (rest.length) map[id] = rest; else delete map[id]; localStorage.setItem(K, JSON.stringify(map)); return JSON.stringify({ removed: notes.length }); })()';
const jClean = evalJson(JOURNAL_CLEAN);
const jAfter = evalJson(JOURNAL_READ);
check(
  `D3 the journal's named restoration (the walk's third named mutation): the per-browser lens carried ${jBefore.noteEvents} note event(s) from the walk's own gestures — read, RECEIPTED (this file's namedMutations), and returned to zero; the wall's second reading goes back to the world's own face and the t846 gate's bit-for-bit baseline stays calibrated to the world, not to the instrument's own fingerprints`,
  jBefore.noteEvents >= 1 && jClean.removed === jBefore.noteEvents && jAfter.noteEvents === 0,
  `before ${jBefore.noteEvents} · removed ${jClean.removed} · after ${jAfter.noteEvents}`
);

/* --------------------------------------------------------------- */
console.log("Phase T — the world byte-intact, the fingerprints owned");
const jobsRes2 = await api("/api/jobs");
const jobsAfter = jobsRes2.json.jobs ?? [];
const idsSame = JSON.stringify(jobsAfter.map((j) => j.id).sort()) === JSON.stringify(jobsAll.map((j) => j.id).sort());
const hostAfter = jobsAfter.find((j) => j.id === HOST.id) ?? {};
const projKeys = ["name", "type", "status", "progress", "params", "ranParams", "result", "note", "x", "y", "workspaceId"];
const payloadSame = projKeys.every((k) => JSON.stringify(hostAfter[k]) === JSON.stringify(HOST[k]));
const updMoved = hostAfter.updatedAt !== HOST.updatedAt;
const gal = await api("/api/views/gallery");
const galViews = gal.json.views ?? [];
const galTotal = galViews.reduce((n, v) => n + v.bookmarks.length, 0);
const fixtureNames = (galViews[0]?.bookmarks ?? []).map((b) => b.name).join(" | ");
check(
  `T1 the world byte-intact: 19/19 job ids byte-same, the host's payload projection byte-same (${projKeys.join(", ")}) with note NULL again — the room wrote and erased its own subject and the world keeps no ash; the THREE named fingerprints: ① the note channel's own @updatedAt (${updMoved ? "moved, as any Prisma write does — the channel's metadata, not world damage" : "unmoved"}), ② the trail's new head (owned at T3), ③ the journal's local lens cleaned of the walk's own two note events (owned at D3)`,
  jobsAfter.length === 19 && idsSame && payloadSame && galViews.length === 1 && galTotal === 3 && fixtureNames === "Centered iso view | Top-down slice | Front half clipped",
  `ids same ${idsSame} · payload same ${payloadSame} · @updatedAt moved ${updMoved} · fixture ${galTotal}/3`
);

ab("open http://localhost:3000");
sleep(3);
evalJson(
  '(() => { const t = Array.from(document.querySelectorAll("button")).find((e) => (e.textContent || "").trim() === "Dashboard"); if (t) t.click(); return "x"; })()'
);
sleep(2);
const t2 = evalJson('(() => JSON.stringify({ btns: document.querySelectorAll("button").length }))()');
check(
  "T2 the faces stable after reload: the dashboard census face at the t846 receipt's 131 — the room's write and erase left no scar on the board (the journal's own two rows were restored at D3; a walk that shifts a measured face must name it AND hand it back)",
  t2.btns === 131,
  `btns ${t2.btns}`
);
evalJson(OPEN_DOOR);
sleep(2);
const t3Recent = evalJson(
  '(() => { const g = [...document.querySelectorAll("[cmdk-group]")].find(g => { const h = g.querySelector("[cmdk-group-heading]"); return h && (h.textContent||"").includes("Recent jobs"); }); const rows = g ? [...g.querySelectorAll("[data-palette-recent-row]")] : []; return JSON.stringify({ n: rows.length, first: rows[0] ? rows[0].getAttribute("data-preview-label") : null }); })()'
);
check(
  `T3 the trail's named fingerprint survives the reload: "${t3Recent.first}" heads Recent jobs (n ${t3Recent.n}) — the W1 jump and the W6 arrival both spoke to the trail; the feature IS the mutation (t684), the receipt names it the walk's fingerprint, not world damage`,
  t3Recent.first === HOST.name,
  `first "${t3Recent.first}" · n ${t3Recent.n}`
);
try { ab("screenshot shots-qa/t881-palette-notes-after.png"); } catch {}

/* --------------------------------------------------------------- */
const pass = checks.filter((c) => c.ok).length;
const fail = checks.length - pass;
console.log(`\nNOTES-A11Y t881: ${pass}/${checks.length} ${fail === 0 ? "green" : `RED (${fail})`}`);
writeFileSync(
  RECEIPT,
  JSON.stringify(
    {
      walk: "t881-palette-notes-a11y",
      date: new Date().toISOString(),
      plan: {
        jobs: jobsAll.length,
        idle: idleJobs.length,
        notedAtColdOpen: notedAll.length,
        select2d: sel2d.length,
        select2dIdle: sel2dIdle.length,
        host: HOST.name,
        classNoteCap,
        paletteReadsLibPredicate,
      },
      namedMutations: [
        "① the note itself — written AND erased through the inspector's real editor; the PATCH law stores \"\" as NULL (the world keeps no ash; the note channel's own @updatedAt is the only moved byte, named)",
        "② the trail's new head — the W1 jump and the W6 arrival (t684's law; the feature IS the mutation)",
        "③ the job journal's local lens — the walk's two gestures each landed a \"note\" event (localStorage cryoflow.job-journal:v1, the Task 720 second reading rendered them as dashboard buttons); read, receipted HERE, and restored to zero at D3 so the t846 gate's bit-for-bit faces stay calibrated to the world",
      ],
      honestSkips: checks.filter((c) => c.skipped).map((c) => c.name),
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
