#!/usr/bin/env node
// t908 — the crop chain's trail: the lib word (cropChainOf) and the shelf
// face that speaks it. The provenance line already named the DIRECT parent
// (t893's two-witness law) and walked up ONE hop as a door (t894); the
// trail completes the walk: a crop-of-crop now says "cut from X · itself
// cut from Y", each ancestor its own door, every hop re-verified by the
// SAME two-witness law — the trail is only as long as its honest hops.
//
// Ride: node --import ./scripts/ts-alias-register.mjs scripts/t908-crop-chain-unit.mjs
import { readFileSync } from "node:fs";
import { cropChainOf, cropParentName } from "@/lib/subvolume-catalog";

let pass = 0;
let fail = 0;
const ok = (cond, label, extra) => {
  if (cond) { pass++; console.log(`  ok: ${label}`); }
  else { fail++; console.log(`  FAIL: ${label}${extra !== undefined ? ` (${extra})` : ""}`); }
};

/* ------------------------------------------------------------------ */
/* A — the lib word: the walk's honesty laws                           */
/* ------------------------------------------------------------------ */

console.log("A — cropChainOf, the walk-up law (each hop the two-witness law)");

// REALISTIC SHELF SHAPE: the crop shelf carries CROPS ONLY — the map on
// display is NOT a sibling (the subvolume-list route lists SubVolumes/).
// The walk's stop-at-the-map is therefore structural: the stem lands on
// a name no sibling carries, the witness goes silent, the trail ends.
const parent = {
  name: "map_crop_0-64_0-64_0-64.mrc",
  dims: [64, 64, 64],
  start: [0, 0, 0],
};
const child = {
  name: "map_crop_0-64_0-64_0-64_crop_16-48_16-48_16-48.mrc",
  dims: [32, 32, 32],
  start: [16, 16, 16],
};
const grand = {
  name: "map_crop_0-64_0-64_0-64_crop_16-48_16-48_16-48_crop_8-24_8-24_8-24.mrc",
  dims: [16, 16, 16],
  start: [24, 24, 24],
};

// sanity: the one-hop law still answers (the trail rides its verdicts)
ok(cropParentName(child, [parent, child]) === parent.name,
  "A0 the direct parent still answers (t893 law untouched)");

// A1 — a direct crop of the map: the trail is empty (the stem lands on
// the displayed map's name, which no shelf sibling carries)
const direct = { name: "map_crop_0-64_0-64_0-64.mrc", dims: [64, 64, 64], start: [0, 0, 0] };
ok(cropChainOf(direct, [direct]).length === 0,
  "A1 a direct crop of the map rides no trail ([] — the stem falls off the shelf)");

// A2 — a crop-of-crop: one hop
const chain2 = cropChainOf(child, [parent, child]);
ok(chain2.length === 1 && chain2[0] === parent.name,
  "A2 a crop-of-crop rides one hop (the parent's name)", JSON.stringify(chain2));

// A3 — a three-deep shelf: two hops, nearest first
const chain3 = cropChainOf(grand, [parent, child, grand]);
ok(chain3.length === 2 && chain3[0] === child.name && chain3[1] === parent.name,
  "A3 a three-deep shelf rides two hops, nearest first", JSON.stringify(chain3));

// A4 — the witness's silence mid-chain: the walk stops where the shelf ends
ok(cropChainOf(grand, [child, grand]).length === 1,
  "A4 a missing middle sibling ends the walk at the last honest hop");

// A5 — a header disagreement ends the walk (the law refuses the hop)
const lyingChild = { ...child, start: [99, 99, 99] };
ok(cropChainOf(lyingChild, [parent, lyingChild]).length === 0,
  "A5 a lying header ends the walk before it starts");

// A6 — the cap: a synthetic 20-deep chain stops at 16 (the crops-only
// shelf keeps every hop a real sibling — the cap is what stops the walk)
const deep = [];
for (let i = 0; i < 21; i++) {
  const lo = 0, hi = 128 - i * 4;
  const prev = deep[deep.length - 1];
  deep.push({
    name: i === 0
      ? `map_crop_${lo}-${hi}_${lo}-${hi}_${lo}-${hi}.mrc`
      : `${prev.name.replace(/\.mrc$/, "")}_crop_${lo}-${hi}_${lo}-${hi}_${lo}-${hi}.mrc`,
    dims: [hi - lo, hi - lo, hi - lo],
    start: [lo, lo, lo],
  });
}
const tip = deep[deep.length - 1];
const deepChain = cropChainOf(tip, deep);
ok(deepChain.length === 16,
  "A6 the 16-hop cap holds (the soft-link precedent)", `got ${deepChain.length}`);

// A7 — pure: the same bytes answer the same (no world leakage)
ok(JSON.stringify(cropChainOf(child, [parent, child])) === JSON.stringify(chain2),
  "A7 the walk is pure — the same shelf answers the same trail");

/* ------------------------------------------------------------------ */
/* B — the shelf face: the trail speaks (source-shape pins)            */
/* ------------------------------------------------------------------ */

console.log("B — the shelf's trail face (source-shape pins)");

const src = readFileSync("src/components/workflow/results/molstar-embed.tsx", "utf8");
const lib = readFileSync("src/lib/subvolume-catalog.ts", "utf8");

ok(/export function cropChainOf\(/.test(lib), "B1 the lib word exists in the catalog's pure well");
ok(/cropParentName\(cur, siblings\)/.test(lib),
  "B2 each hop rides the SAME two-witness law (no second grammar)");
ok(/seen\.add\(parent\)/.test(lib) && /depth < 16/.test(lib),
  "B3 the walk is cycle-guarded and capped (16, the soft-link precedent)");

ok(/import \{ cropBoxFractions, cropChainOf, cropParentName \}/.test(src),
  "B4 the embed imports the chain word from the catalog (no fork)");
ok(/cropChainOf\(crop, cropShelf\.crops\)/.test(src),
  "B5 the trail rides the same shelf the direct line rides");
ok(/data-testid="crop-shelf-provenance-ancestor"/.test(src),
  "B6 each ancestor hop is its own door (a distinct test anchor)");
ok(/itself cut from/.test(src),
  "B7 the trail's words: 'itself cut from' (the chain's own sentence)");
ok(/onClick=\{\(\) => anchorCrop\(hopCrop\)\}/.test(src),
  "B8 the ancestor door re-anchors through the SAME anchorCrop law");
ok(/cutChain\.length > 1 \? ` The trail rides/.test(src),
  "B9 the title confesses the trail's depth (the door count is spoken)");
ok(/the names are honest even where the doors stay shut/.test(src),
  "B10 the shut-door face is honest too (a name without a door is not a guess)");

/* ------------------------------------------------------------------ */

console.log(`\nt908-crop-chain-unit: ${pass} ok, ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
