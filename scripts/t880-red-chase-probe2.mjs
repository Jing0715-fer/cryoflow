#!/usr/bin/env node
/* t880 red-chase probe 2 — mirror the walk's fireCanvas exactly */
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
const state = (tag) => {
  const s = evalJson('(() => { const ip = document.querySelector("[cmdk-input]"); const dlgs = [...document.querySelectorAll("[role=dialog]")]; const af = document.activeElement; return JSON.stringify({ tag: ' + JSON.stringify(tag) + ', palette: !!ip, dlgs: dlgs.length, dlgSnips: dlgs.map(d => (d.textContent||"").trim().slice(0, 60)), focused: af ? (af.tagName + "|" + ((af.getAttribute && af.getAttribute("aria-label")) || af.id || "")).slice(0, 50) : null }); })()');
  console.log(`STATE ${tag}:`, JSON.stringify(s).slice(0, 420));
};
const fireCanvas = async (label) => {
  evalJson(OPEN_DOOR);
  sleep(1.3);
  const r = clickRow("Canvas & app", label);
  sleep(1.5);
  return r;
};

ab("open http://localhost:3000");
sleep(3);
state("boot");

/* the exact D5b leg */
const b = await fireCanvas("Keyboard shortcuts");
state("after shortcuts click ok=" + JSON.stringify(b));
evalJson(ESCAPE); sleep(0.8);
state("after shortcuts escape");

/* the exact D5c leg */
const c = await fireCanvas("Help — the full guide");
console.log("C click result:", JSON.stringify(c));
state("after help click");
evalJson(ESCAPE); sleep(0.8);
state("after help escape");

/* the exact D5d leg */
const d = await fireCanvas("Open the session QC report");
console.log("D click result:", JSON.stringify(d));
sleep(1.5);
state("after report click + 2.7s");
evalJson(ESCAPE); sleep(0.8);
state("after report escape");

/* the exact D5e leg */
const e = await fireCanvas("Open system diagnostics");
console.log("E click result:", JSON.stringify(e));
state("after diag click");
evalJson(ESCAPE); sleep(0.8);
state("after diag escape");

/* D5g canvas-root probe with the true selector */
const g = await fireCanvas("Open project dashboard");
state("on dashboard");
evalJson(OPEN_DOOR); sleep(1.5);
const back = clickRow("Canvas & app", "Back to workflow canvas");
sleep(2.5);
const g2 = evalJson('(() => { const cv = document.querySelector("[data-canvas=viewport]"); const rf = document.querySelector(".react-flow"); return JSON.stringify({ backOk: ' + JSON.stringify(back) + ', canvasSection: !!cv, rf: !!rf, btns: document.querySelectorAll("button").length }); })()');
console.log("G return:", JSON.stringify(g2));
