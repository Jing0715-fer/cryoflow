// t908 probe — the Mol* dialog's GL witness: does the canvas mount, and
// does the page itself have WebGL? (the t1129 diagnosis's next-epoch face)
import { chromium } from "playwright";
import { readFileSync } from "node:fs";

const BASE = "http://localhost:3000";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const jobs = (await (await fetch(`${BASE}/api/jobs`, { headers: { Origin: BASE } })).json()).jobs ?? [];
const host = jobs.find((j) => j.type === "refine3d");
const state = JSON.parse(readFileSync("data/engine-state.json", "utf8"));

// a crop → import (the same citizen t258 rides)
const sendRes = await fetch(`${BASE}/api/jobs/${host.id}/outputs/subvolume-job`, {
  method: "POST", headers: { "Content-Type": "application/json", Origin: BASE },
  body: JSON.stringify({ path: "run_class001.mrc", x0: 0.25, x1: 0.75, y0: 0.25, y1: 0.75, z0: 0.25, z1: 0.75 }),
});
const sent = await sendRes.json();
const importId = sent.job.id;
console.log("import job:", importId);
await fetch(`${BASE}/api/jobs/${importId}/run`, { method: "POST", headers: { Origin: BASE } });
for (let i = 0; i < 30; i++) {
  await sleep(1000);
  const js = (await (await fetch(`${BASE}/api/jobs`, { headers: { Origin: BASE } })).json()).jobs ?? [];
  if (js.find((j) => j.id === importId)?.status === "completed") { console.log("import completed"); break; }
}

const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] }) // t908 — the box has no GPU: Chrome deprecated the automatic SwiftShader fallback, and Mol*'s attributed context is refused without the flag (the GL probe named it: Could not create a WebGL rendering context);
const page = await browser.newPage({ viewport: { width: 1720, height: 940 } });
const consoleLines = [];
page.on("console", (m) => consoleLines.push(`${m.type()}: ${m.text().slice(0, 160)}`));
page.on("pageerror", (e) => consoleLines.push(`pageerror: ${String(e).slice(0, 160)}`));
await page.goto(BASE, { waitUntil: "domcontentloaded" });
await sleep(2500);

// the WebGL witness FIRST (before any Mol* load)
const gl = await page.evaluate(() => {
  try {
    const c = document.createElement("canvas");
    const w2 = c.getContext("webgl2") || c.getContext("webgl");
    if (!w2) return "NO-WEBGL";
    const dbg = w2.getExtension("WEBGL_debug_renderer_info");
    return `WEBGL-OK: ${dbg ? w2.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "renderer hidden"}`;
  } catch (e) { return `GL-ERROR: ${e.message}`; }
});
console.log("GL:", gl);


// t908 instrument — log every getContext call on the page
await page.evaluate(() => {
  window.__glLog = [];
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, attrs) {
    let res = null;
    try { res = orig.call(this, type, attrs); } catch (e) { window.__glLog.push(`THROW ${type}: ${e.message.slice(0,80)}`); return null; }
    window.__glLog.push(`${type} ${this.width}x${this.height} attrs=${attrs ? JSON.stringify(attrs).slice(0,90) : "none"} -> ${res ? "OK" : "NULL"}`);
    return res;
  };
});

// open the import job's inspector → Results tab → the Mol* dialog
await page.locator(`[data-job="${importId}"]`).first().click({ force: true });
await sleep(1200);
const resultsTab = page.locator('[role="tab"]', { hasText: "Results" });
await resultsTab.click().catch(() => {});
await sleep(1500);
// the Maps gallery's viewer button (the same one t258 rides)
const identityCard = page.locator('[data-canvas-ui="map-identity"]');
const viewBtn = identityCard.locator('[data-testid="map-card-view-3d"]');
const n = await viewBtn.count();
console.log("view-3d button:", n);
if (n > 0) {
  await viewBtn.click();
  await sleep(2000);
  const dlg = page.locator('[role="dialog"]').last();
  const visible = await dlg.isVisible().catch(() => false);
  console.log("dialog visible:", visible);
  if (visible) {
    for (let i = 0; i < 60; i++) {
      await sleep(1000);
      const canvas = await dlg.locator("canvas").count();
      if (canvas > 0) { console.log(`canvas mounted at t=${i + 2}s (count=${canvas})`); break; }
      if (i === 59) {
        console.log("canvas NEVER mounted in 60s");
        const text = ((await dlg.innerText().catch(() => "")) ?? "").replace(/\s+/g, " ").slice(0, 400);
        console.log("dialog text:", text);
        const html = await dlg.evaluate((el) => el.innerHTML.slice(0, 600)).catch(() => "(no html)");
        console.log("dialog html:", html);
      }
    }
  }
}

// t908 instrument — the dialog's own canvas + the page's context budget
const instr = await page.evaluate(() => {
  const dlg = [...document.querySelectorAll('[role="dialog"]')].pop();
  const canvases = dlg ? dlg.querySelectorAll("canvas") : [];
  const out = { canvasCount: canvases.length, manual: null, budget: 0, err: null };
  if (canvases.length > 0) {
    try {
      const c = canvases[0];
      const ctx = c.getContext("webgl2");
      out.manual = ctx ? "OK-on-same-canvas" : "NULL-on-same-canvas";
    } catch (e) { out.manual = "THROW: " + e.message.slice(0, 100); }
  }
  // the page's context budget: create until refusal
  try {
    for (let i = 0; i < 40; i++) {
      const c = document.createElement("canvas");
      c.width = 64; c.height = 64;
      const ctx = c.getContext("webgl2");
      if (!ctx) { out.budget = i; break; }
      if (i === 39) out.budget = "40+";
    }
  } catch (e) { out.err = e.message.slice(0, 100); }
  return out;
});
console.log("instrument:", JSON.stringify(instr));


const glLog = await page.evaluate(() => window.__glLog || []);
console.log("--- getContext log:");
for (const l of glLog.slice(-12)) console.log("  ", l);

console.log("--- console (last 14):");
for (const l of consoleLines.slice(-14)) console.log("  ", l);
await page.screenshot({ path: "/tmp/t908-gl-probe.png" });
await browser.close();

// cleanup
await fetch(`${BASE}/api/jobs/${importId}`, { method: "DELETE", headers: { Origin: BASE } });
process.exit(0);
