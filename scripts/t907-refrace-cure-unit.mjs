#!/usr/bin/env node
/**
 * t907 — the reference-map race's own receipt: the cure's anatomy pinned,
 * and the race itself replayed LIVE against the mock cluster.
 *
 * The witness (banked in t906): the mock flips a job's state the instant
 * its tail lands; the next dispatch's reference probe (probeRemoteMrcHeader)
 * raced the last flush — `stat` answered empty mid-write, the clean-exec
 * verdict {size:null, err:null} fired the hard refusal at the caller, and
 * the file was perfectly readable half a second later. The first re-run
 * proved the world green; the cure (one 1.5s backoff, one re-probe) was
 * banked as t907's first candidate and is now landed.
 *
 * LEG 1 — the cure's anatomy (source-shape pins on remote-run.ts):
 *   the backoff constant, the race's fingerprint as the ONLY retry key,
 *   exactly one re-probe after exactly one sleep, the re-probe's verdict
 *   returned as the verdict, the settled refusal untouched, and no retry
 *   on the other verdicts (an exec error, an unparsable header).
 *
 * LEG 2 — the race replayed over the mock's own SSH (the scripted
 *   stat-during-write): a setsid background writer mints the file 1.2s
 *   out; the compound probe script runs IMMEDIATELY (stat reads nothing —
 *   the mid-write witness), the cure's backoff elapses, and the SAME
 *   script reads 1049600 + a header — the disease's window and the
 *   cure's silence, both witnessed live.
 *
 * The mock cluster (:3022) must be up. CF_MOCK_HOST / CF_MOCK_PORT override.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ssh2 from "ssh2";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RUN = path.join(ROOT, "src/lib/remote/remote-run.ts");

let fail = 0;
const must = (cond, label, extra) => {
  console.log(cond ? `  ok: ${label}` : `  FAIL: ${label}${extra ? ` — ${extra}` : ""}`);
  if (!cond) fail++;
};

/* ------------------------------------------------------------------ */
/* LEG 1 — the cure's anatomy                                          */
/* ------------------------------------------------------------------ */
console.log("== leg 1: the cure's anatomy (source-shape pins) ==");
const src = readFileSync(RUN, "utf8");

const probeIdx = src.indexOf("async function probeRemoteMrcHeader(");
const probeEnd = src.indexOf("/**\n * One awk pass over the star IN PLACE", probeIdx);
must(probeIdx > 0 && probeEnd > probeIdx, "the probe function is located in remote-run.ts");
const probe = src.slice(probeIdx, probeEnd > probeIdx ? probeEnd : probeIdx + 6000);

must(/REF_PROBE_RACE_BACKOFF_MS = 1_500/.test(src),
  "the race backoff constant exists (1.5s, the banked candidate's number)");
must(/verdict\.size === null && verdict\.err === null/.test(probe),
  "the retry keys on the race's FINGERPRINT (clean exec, stat read nothing)");
const branchIdx = probe.indexOf("if (verdict.size === null && verdict.err === null)");
const branch = branchIdx > 0 ? probe.slice(branchIdx, probe.indexOf("return verdict;", branchIdx)) : "";
must(branchIdx > 0 && (branch.match(/exec\(/g) ?? []).length === 1,
  "the race branch carries EXACTLY ONE re-probe (no retry storm)");
must(branchIdx > 0 && branch.indexOf("setTimeout") >= 0 && branch.indexOf("setTimeout") < branch.indexOf("exec("),
  "the backoff precedes the re-probe (a mid-write window passes, it is not polled)");
must(/return parse\(await exec\(/.test(branch),
  "the re-probe's verdict IS the returned verdict (no merging, no hedging)");
must(/the reference map is not readable on/.test(src),
  "the caller's settled hard refusal stands untouched (a genuinely missing map still dies by name)");
must((probe.match(/setTimeout/g) ?? []).length === 1,
  "the probe carries exactly ONE sleep — the other verdicts (exec error, unparsable header) retry nothing");
must(/return verdict;/.test(probe),
  "a settled verdict (size>0) returns without any sleep");
must(/stat -c '%s'/.test(probe) && /head -c 1024/.test(probe) && /base64/.test(probe),
  "the compound script keeps the t360 shape (the t906 forensics' byte-for-byte receipt)");

/* ------------------------------------------------------------------ */
/* LEG 2 — the race replayed live over the mock's SSH                  */
/* ------------------------------------------------------------------ */
console.log("== leg 2: the race replayed against the mock (:3022) ==");

const HOST = process.env.CF_MOCK_HOST ?? "127.0.0.1";
const PORT = Number(process.env.CF_MOCK_PORT ?? 3022);
const FILE = "t907-race.mrc";
const SIZE = 1049600; // the class3d half1 map's size from the t906 forensics

const connect = () =>
  new Promise((resolve, reject) => {
    const conn = new ssh2.Client();
    const onErr = (err) => { conn.removeListener("ready", onReady); reject(err); };
    const onReady = () => { conn.removeListener("error", onErr); resolve(conn); };
    conn.once("error", onErr);
    conn.once("ready", onReady);
    conn.connect({ host: HOST, port: PORT, username: "cryo", password: "demo", readyTimeout: 10000 });
  });

const exec = (conn, cmd, timeoutMs = 20000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`exec timed out: ${cmd}`)), timeoutMs);
    conn.exec(cmd, (err, stream) => {
      if (err) { clearTimeout(timer); return reject(err); }
      let out = "", errOut = "", code = null;
      stream.on("data", (d) => { out += d; });
      stream.stderr.on("data", (d) => { errOut += d; });
      stream.on("close", (c) => { clearTimeout(timer); code = c; resolve({ code, stdout: out, stderr: errOut }); });
    });
  });

const PROBE_SCRIPT = (f) =>
  `stat -c '%s' ${f} 2>/dev/null; head -c 1024 ${f} 2>/dev/null | base64 | tr -d '\\n'; echo`;

try {
  const conn = await connect();
  must(true, "the mock cluster answers SSH (cryo@127.0.0.1:3022)");

  // the race's stage: a setsid writer mints the file 1.2s out (the mock's
  // own self-test shape — a backgrounded job survives the channel close)
  const stage = await exec(
    conn,
    `rm -f ${FILE}; setsid bash -c 'sleep 1.2; head -c ${SIZE} /dev/zero > ${FILE}' & echo staged`
  );
  must(stage.code === 0 && /staged/.test(stage.stdout), "the mid-write window is staged (setsid writer, 1.2s out)");

  // the FIRST probe — inside the window: stat reads nothing
  const first = await exec(conn, PROBE_SCRIPT(FILE));
  const firstLines = first.stdout.split(/\r?\n/);
  const firstSize = Number(firstLines[0]);
  const firstVerdictSize = Number.isFinite(firstSize) && firstSize > 0 ? firstSize : null;
  must(firstVerdictSize === null,
    "WITNESS: the first probe reads NOTHING mid-write (the race's fingerprint: clean exec, size null)",
    `stdout=${JSON.stringify(first.stdout.slice(0, 40))}`);

  // the cure's backoff — one sleep, no polling
  await new Promise((res) => setTimeout(res, 1500));

  // the SECOND probe — the same script, the window has passed
  const second = await exec(conn, PROBE_SCRIPT(FILE));
  const secondLines = second.stdout.split(/\r?\n/);
  const secondSize = Number(secondLines[0]);
  must(secondSize === SIZE && secondLines[1]?.length > 0,
    "CURE'S SILENCE: the same script after the backoff reads 1049600 + a header",
    `size=${secondSize}`);
  must(secondLines[1]?.length > 100 && /^[A-Za-z0-9+/=]+$/.test(secondLines[1].slice(0, 64)),
    "the header leg rides base64 (the t906 forensics' clean shape)");

  await exec(conn, `rm -f ${FILE}`);
  conn.end();
} catch (e) {
  must(false, "leg 2 rode the mock end to end", e.message);
}

console.log(`\nt907-refrace-cure-unit: ${fail === 0 ? "ALL GREEN" : `${fail} FAIL`}`);
process.exit(fail === 0 ? 0 : 1);
