#!/usr/bin/env node
/* t880 red-chase probes — read-only, one browser chain */
import { execSync } from "node:child_process";
const ROOT = process.cwd();
const ab = (args) => execSync(`agent-browser ${args}`, { encoding: "utf8", cwd: ROOT });
const sleep = (s) => execSync(`sleep ${s}`);
const evalJson = (js) => {
  const raw = ab(`eval ${JSON.stringify(js)}`).trim();
  let out;
  try { out = JSON.parse(raw); } catch { return { _raw: raw.slice(0, 300) }; }
  if (typeof out === "string") { try { out = JSON.parse(out); } catch { return { _raw: String(out).slice(0, 300) }; } }
  return out;
};
const OPEN_DOOR = '(() => { window.dispatchEvent(new Event("cryoflow:open-palette")); return "door"; })()';
const GRP_BY = (t) => `[...document.querySelectorAll("[cmdk-group]")].find(g => { const h = g.querySelector("[cmdk-group-heading]"); return h && (h.textContent||"").includes(${JSON.stringify(t)}); })`;
const ESCAPE = '(() => { const k = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }); (document.activeElement || document.body).dispatchEvent(k); return "x"; })()';
const clickRow = (groupText, labelPart) => evalJson(
  `(() => { const g = ${GRP_BY(groupText)}; const row = g && [...g.querySelectorAll("[cmdk-item]")].find(r => (r.getAttribute("data-preview-label")||"").includes(${JSON.stringify(labelPart)}) || (r.textContent||"").includes(${JSON.stringify(labelPart)})); if (!row) return JSON.stringify({ ok: false }); row.click(); return JSON.stringify({ ok: true }); })()`
);

ab("open http://localhost:3000");
sleep(3);

/* P1 — the shortcut element's true face */
evalJson(OPEN_DOOR); sleep(2);
const p1 = evalJson(`(() => { const g = ${GRP_BY("Canvas & app")}; const row = g && [...g.querySelectorAll("[cmdk-item]")].find(r => (r.getAttribute("data-preview-label")||"").startsWith("Reset view")); if (!row) return JSON.stringify({ ok: false }); const sc = row.querySelector("[cmdk-shortcut]"); const kbd = row.querySelector("kbd"); const last = row.lastElementChild; return JSON.stringify({ sc: !!sc, scTag: sc ? sc.tagName + "|" + (sc.textContent||"").trim() : null, kbd: kbd ? (kbd.textContent||"").trim() : null, lastTag: last ? last.tagName + "|" + (last.className||"").slice(0,40) + "|" + (last.textContent||"").trim() : null, html: row.innerHTML.slice(-220) }); })()`);
console.log("P1 shortcut face:", JSON.stringify(p1).slice(0, 500));
evalJson(ESCAPE); sleep(1);

/* P2 — shortcuts sheet: open, read, Escape, read again */
const p2a = clickRow("Canvas & app", "Keyboard shortcuts"); sleep(1.8);
const p2b = evalJson('(() => { const dlgs = [...document.querySelectorAll("[role=dialog]")]; return JSON.stringify({ n: dlgs.length, texts: dlgs.map(d => (d.textContent||"").trim().slice(0, 120)) }); })()');
console.log("P2 open:", JSON.stringify(p2a), JSON.stringify(p2b).slice(0, 400));
evalJson(ESCAPE); sleep(1);
const p2c = evalJson('(() => JSON.stringify({ n: document.querySelectorAll("[role=dialog]").length }))()');
console.log("P2 after Escape:", JSON.stringify(p2c));

/* P3 — Help: open, read */
const p3a = clickRow("Canvas & app", "Help — the full guide"); sleep(2);
const p3b = evalJson('(() => { const dlgs = [...document.querySelectorAll("[role=dialog]")]; return JSON.stringify({ n: dlgs.length, texts: dlgs.map(d => (d.textContent||"").trim().slice(0, 100)) }); })()');
console.log("P3 help open:", JSON.stringify(p3a), JSON.stringify(p3b).slice(0, 400));
evalJson(ESCAPE); sleep(1);
const p3c = evalJson('(() => JSON.stringify({ n: document.querySelectorAll("[role=dialog]").length }))()');
console.log("P3 after Escape:", JSON.stringify(p3c));

/* P4 — QC report: open, read after 3s */
const p4a = clickRow("Canvas & app", "Open the session QC report"); sleep(3);
const p4b = evalJson('(() => { const dlgs = [...document.querySelectorAll("[role=dialog]")]; const anyFixed = [...document.querySelectorAll("[role=dialog], .fixed.inset-0")]; return JSON.stringify({ n: dlgs.length, anyN: anyFixed.length, texts: dlgs.map(d => (d.textContent||"").trim().slice(0, 100)), fixedTexts: anyFixed.slice(0,2).map(d => (d.textContent||"").trim().slice(0, 80)) }); })()');
console.log("P4 report open:", JSON.stringify(p4a), JSON.stringify(p4b).slice(0, 600));
evalJson(ESCAPE); sleep(1);

/* P5 — diagnostics: open, read */
const p5a = clickRow("Canvas & app", "Open system diagnostics"); sleep(2.5);
const p5b = evalJson('(() => { const dlgs = [...document.querySelectorAll("[role=dialog]")]; return JSON.stringify({ n: dlgs.length, texts: dlgs.map(d => (d.textContent||"").trim().slice(0, 120)) }); })()');
console.log("P5 diag open:", JSON.stringify(p5a), JSON.stringify(p5b).slice(0, 500));
evalJson(ESCAPE); sleep(1);

/* P6 — the canvas root's true class */
const p6 = evalJson('(() => { const rf = document.querySelector(".react-flow"); const pane = document.querySelector(".react-flow__pane"); const wf = document.querySelector("[class*=react-flow]"); return JSON.stringify({ rf: !!rf, pane: !!pane, wf: wf ? wf.className.slice(0, 80) : null }); })()');
console.log("P6 canvas classes:", JSON.stringify(p6));

/* P7 — dashboard round-trip's return leg */
const p7a = clickRow("Canvas & app", "Open project dashboard"); sleep(2);
const p7b = evalJson('(() => JSON.stringify({ btns: document.querySelectorAll("button").length }))()');
evalJson(OPEN_DOOR); sleep(2);
const p7c = clickRow("Canvas & app", "Back to workflow canvas"); sleep(2.5);
const p7d = evalJson('(() => { const rf = document.querySelector(".react-flow"); const pane = document.querySelector(".react-flow__pane"); return JSON.stringify({ ok: !!rf, pane: !!pane, btns: document.querySelectorAll("button").length }); })()');
console.log("P7 roundtrip:", JSON.stringify(p7a), JSON.stringify(p7b), JSON.stringify(p7c), JSON.stringify(p7d));
