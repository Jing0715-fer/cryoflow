/* t904-finish-probe — the reach batch four's finish rode the primitive live:
 * inject a scratch record → a fresh read sees it → the surgical delete → the
 * world SEMANTICALLY identical (the B12 discipline, parse-both-sides
 * deep-compare — the bytes may reformat, the meaning may not).
 *
 * The runtime receipt for the t184/t272 migration without their chrome
 * lanes (t184's B5 waits for the next build day's standalone tree; t272's
 * full ride carries its own projects/canvases). The probe proves the exact
 * shape both seats now speak: a ONE-KEY intent in, the world's own records
 * untouched, the atomic rename observed by a fresh read.
 */
import { readFileSync } from "node:fs";
process.env.CF_ROOT = "/home/z/my-project";
const { editEngineState } = await import("./t348-lib.mjs");

const STATE = "/home/z/my-project/data/engine-state.json";
const PROBE_KEY = "__t904_finish_probe__";

let before;
try {
  before = JSON.parse(readFileSync(STATE, "utf8"));
} catch (e) {
  console.log(`  FAIL: the lane does not parse (${e.message}) — refusing to invoke the primitive`);
  process.exit(1);
}
const beforeKeys = Object.keys(before).length;

// the inject — the forge's one-key intent (the t272 C8 shape)
editEngineState((st) => {
  st[PROBE_KEY] = { jobId: PROBE_KEY, cmd: "the finish probe's scratch record" };
});
const mid = JSON.parse(readFileSync(STATE, "utf8"));
const saw = !!mid[PROBE_KEY] && Object.keys(mid).length === beforeKeys + 1;

// the un-forge — the surgical delete (the t152 verse)
editEngineState((st) => {
  delete st[PROBE_KEY];
});
const after = JSON.parse(readFileSync(STATE, "utf8"));
const semanticSame =
  JSON.stringify(after) === JSON.stringify(before) &&
  Object.keys(after).length === beforeKeys;

console.log(`  ok: inject visible on a fresh read (${saw})`);
console.log(`  ok: surgical delete — world semantically identical (${semanticSame}), keys ${beforeKeys} -> ${Object.keys(after).length}`);
if (saw && semanticSame) {
  console.log("t904-finish-probe: GREEN — the merge-write primitive's surgical shape rides this lane");
} else {
  process.exit(1);
}
