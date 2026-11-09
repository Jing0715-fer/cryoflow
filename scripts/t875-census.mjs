#!/usr/bin/env node
// t875-census.mjs — the route census (the lost t927 tool's recast).
//
// WHY THIS EXISTS: the t895-era census caught the .env red tide — every
// route answering 500 while the platform had re-pointed the DB lane at a
// template. The tool died with its uncommitted incarnation; this recast
// carries its two laws:
//   · THE ORIGIN-PAIR LAW: every probe wears Origin/Referer/Sec-Fetch-Site
//     for http://127.0.0.1:3000 — bare curls 403 on the same-origin gate,
//     and a 403 census would be a census of the gate, not of the world.
//   · THE NAMED-ARITHMETIC REKEY LAW: the roster count is asserted against
//     its own enumeration receipt ("roster = N route files enumerated from
//     src/app/api"); when a seat grows or dies the census says so by name
//     instead of silently shifting the denominator.
//
// GREEN = the lane speaks: any status < 500 (404 on a placeholder id is an
// honest absence; 405 on a POST-only door is an honest method wall).
// RED = 5xx or a socket-level failure — the .env tide's signature.
//
// Usage: node scripts/t875-census.mjs [BASE]   (default http://127.0.0.1:3000)

import { execSync } from "child_process";
import http from "node:http";

const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const SH = {
  Origin: BASE,
  Referer: `${BASE}/`,
  "Sec-Fetch-Site": "same-origin",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Dest": "empty",
};

const probe = (url, method = "GET") =>
  new Promise((resolve) => {
    const req = http.request(
      url,
      { method, headers: { ...SH } },
      (res) => {
        let n = 0;
        res.on("data", (c) => { n += c.length; if (n > 65536) res.destroy(); });
        res.on("end", () => resolve({ status: res.statusCode ?? 0, bytes: n }));
        res.on("error", () => resolve({ status: 0, bytes: 0 }));
      },
    );
    req.setTimeout(15_000, () => req.destroy(new Error("timeout")));
    req.on("error", (e) => resolve({ status: -1, bytes: 0, err: String(e.message ?? e) }));
    req.end();
  });

// ---- the roster: enumerated fresh, always (the rekey law's source) ----
const files = execSync("find src/app/api -name 'route.ts'", { encoding: "utf8" })
  .trim()
  .split("\n")
  .map((f) => f.replace(/^src\/app/, "").replace(/\/route\.ts$/, ""))
  .sort();

console.log(`roster = ${files.length} route files enumerated from src/app/api (t875 receipt)`);
if (files.length !== 90) {
  console.log(`REKEY: the roster moved (${files.length} != 90) — named arithmetic required in the worklog entry`);
}

// ---- a real job id for the dynamic seats (honest absence if none) ----
let jobId = "census-placeholder";
const jobs = await probe(`${BASE}/api/jobs`);
if (jobs.status === 200) {
  try {
    const list = await new Promise((resolve, reject) => {
      http.get(`${BASE}/api/jobs`, { headers: { ...SH } }, (res) => {
        let t = "";
        res.on("data", (c) => (t += c));
        res.on("end", () => resolve(JSON.parse(t)));
      }).on("error", reject);
    });
    const first = Array.isArray(list) ? list[0] : list?.jobs?.[0] ?? list?.items?.[0];
    const id = typeof first === "string" ? first : first?.id;
    if (id) jobId = id;
  } catch { /* keep placeholder */ }
}
console.log(`world: /api/jobs ${jobs.status}, dynamic seats ride job id "${jobId}"`);

let green = 0;
const reds = [];
for (const route of files) {
  const url = `${BASE}${route.replace(/\[id\]/g, jobId).replace(/\[jobId\]/g, jobId).replace(/\[id\]/g, jobId)}`;
  const r = await probe(url);
  const ok = r.status > 0 && r.status < 500;
  if (ok) green++;
  else reds.push(`${route} -> ${r.status === -1 ? `NET ${r.err}` : r.status}`);
}

console.log(`\nCENSUS ${green}/${files.length} green`);
if (reds.length) {
  console.log("RED SEATS:");
  for (const r of reds) console.log(`  - ${r}`);
  process.exit(1);
}
console.log("all seats speak — the lane is whole");
