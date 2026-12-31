// t908 probe — the probe refine3d's reference card face, debugged live
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";
import { editEngineState } from "./t348-lib.mjs";

const BASE = "http://localhost:3000";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const H = { Origin: BASE, "Content-Type": "application/json" };

const jobs = (await (await fetch(`${BASE}/api/jobs`, { headers: { Origin: BASE } })).json()).jobs ?? [];
const host = jobs.find((j) => j.type === "refine3d");
const state = JSON.parse(readFileSync("data/engine-state.json", "utf8"));
const hostWd = state[host.id]?.workdir;
// a crop → import (completed)
const sendRes = await fetch(`${BASE}/api/jobs/${host.id}/outputs/subvolume-job`, { method: "POST", headers: H, body: JSON.stringify({ path: "run_class001.mrc", x0: 0.25, x1: 0.75, y0: 0.25, y1: 0.75, z0: 0.25, z1: 0.75 }) });
const sent = await sendRes.json();
const importId = sent.job.id;
await fetch(`${BASE}/api/jobs/${importId}/run`, { method: "POST", headers: { Origin: BASE } });
for (let i = 0; i < 30; i++) { await sleep(1000); const js = (await (await fetch(`${BASE}/api/jobs`, { headers: { Origin: BASE } })).json()).jobs ?? []; if (js.find((j) => j.id === importId)?.status === "completed") break; }
const stAfter = JSON.parse(readFileSync("data/engine-state.json", "utf8"));
const refPath = stAfter[importId]?.outputs?.model_mrc;
console.log("refPath:", refPath, "exists:", !!refPath);
// the probe
const mk = await fetch(`${BASE}/api/jobs`, { method: "POST", headers: H, body: JSON.stringify({ type: "refine3d", name: "QA CardProbe", x: host.x + 240, y: host.y + 60, workspaceId: host.workspaceId ?? undefined }) });
const probe = (await mk.json()).job ?? (await mk.json());
const probeWd = `/home/z/my-project/data/relion/${probe.projectId}/refine3d_cardprobe`;
mkdirSync(probeWd, { recursive: true });
editEngineState((st) => { st[probe.id] = { jobId: probe.id, projectId: probe.projectId, type: "refine3d", pid: null, cmd: `mpirun -n 3 relion_refine_mpi --i particles.star --ref ${refPath} --ini_high 30 --sym C1 --o run`, workdir: probeWd, logFile: path.join(probeWd, "run.out"), errFile: path.join(probeWd, "run.err"), startedAt: new Date().toISOString(), outputs: {}, done: true, exitCode: 0 }; });
execSync(`DATABASE_URL="file:/home/z/my-project/db/cryoflow.db" node -e "const {PrismaClient}=require('@prisma/client');const p=new PrismaClient();p.job.update({where:{id:process.argv[1]},data:{status:'completed',progress:100}}).then(()=>process.exit(0)).catch(()=>process.exit(1));" ${probe.id}`, { cwd: "/home/z/my-project", stdio: "pipe" });
const edge = await fetch(`${BASE}/api/edges`, { method: "POST", headers: H, body: JSON.stringify({ fromJobId: importId, toJobId: probe.id, fromPort: "model_mrc", toPort: "reference" }) });
console.log("edge:", edge.status);

const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1720, height: 940 } });
await page.goto(BASE, { waitUntil: "domcontentloaded" });
await sleep(2500);
await page.locator(`[data-job="${probe.id}"]`).first().click({ force: true });
await sleep(1000);
// what tab landed?
const activeTab = await page.evaluate(() => document.querySelector('[role="tab"][aria-selected="true"]')?.textContent ?? "(none)");
console.log("active tab on open:", activeTab);
const tabs = await page.evaluate(() => [...document.querySelectorAll('[role="tab"]')].map((t) => t.textContent));
console.log("tabs:", tabs.join(", "));
await page.locator('[role="tab"]', { hasText: "Overview" }).click().catch(() => {});
await sleep(1500);
for (let attempt = 1; attempt <= 4; attempt++) {
  const card = await page.locator('[data-canvas-ui="reference-map"]').isVisible().catch(() => false);
  console.log(`attempt ${attempt}: reference-map card visible = ${card}`);
  if (card) break;
  await sleep(1500);
}
// dump the overview's data-canvas-ui cards
const cards = await page.evaluate(() => [...document.querySelectorAll('[data-canvas-ui]')].map((e) => e.getAttribute("data-canvas-ui")).filter((v, i, a) => a.indexOf(v) === i));
console.log("cards on page:", cards.slice(0, 20).join(", "));
// does the inspector show the probe's cmd?
const inspText = await page.evaluate(() => document.body.innerText.slice(0, 200).replace(/\s+/g, " "));
console.log("page head:", inspText);
await page.screenshot({ path: "/tmp/t908-card-probe.png" });
await browser.close();
// cleanup
await fetch(`${BASE}/api/jobs/${probe.id}`, { method: "DELETE", headers: { Origin: BASE } });
await fetch(`${BASE}/api/jobs/${importId}`, { method: "DELETE", headers: { Origin: BASE } });
execSync(`rm -f /home/z/my-project/data/relion/cmw2kvuyn0000nk9itbp8mx28/refine3d_hy4ueq08/SubVolumes/run_class001_crop_16-48_16-48_16-48.mrc`);
process.exit(0);
