/**
 * t900 — the NATIVE-DOOR unit: the drift the t898 walk found by its fruit,
 * guarded at the source. The engine's runRealJob grew native branches
 * (cs2star t336, mapimport t360) that never joined ENGINE_NATIVE_TYPES —
 * the set (the preview's tier-1 face, the script generator's split, and
 * now the job-panel's local Run gate) answered from a STALE roster while
 * the engine honestly ran the lanes. The cure re-keyed the set to the
 * engine's nine branches; this seat pins the two-way contract:
 *
 *   A. the set ⇄ the engine, BOTH directions:
 *      A1 every type in the set has a native branch in runRealJob
 *         (a `job.type === "<type>"` test ahead of a beginNativeRun);
 *      A2 every native branch in runRealJob is IN the set (a new branch
 *         without a re-key REDs the seat — the drift dies at birth);
 *   B. every set type's COMMAND_TEMPLATES entry speaks "engine-native:"
 *      (the preview's tier-1 face exists for the whole roster);
 *   C. the job-panel's local Run gate exempts the natives
 *      (relionBlocked && !engineNativeRun — the needle verbatim);
 *   D. the seed list itself is pinned (the nine, by name).
 */
import { readFileSync } from "node:fs";
import { ENGINE_NATIVE_TYPES, COMMAND_TEMPLATES } from "@/lib/relion/command-templates";

let pass = 0, fail = 0;
const ok = (name, cond, detail = "") => {
  if (cond) { pass++; console.log(`  ok  (${name}) ${detail}`); }
  else { fail++; console.log(`  FAIL (${name}) ${detail}`); }
};

const engineSrc = readFileSync(new URL("./../src/lib/relion/engine.ts", import.meta.url), "utf8");
const panelSrc = readFileSync(new URL("./../src/components/workflow/job-panel.tsx", import.meta.url), "utf8");

// A2 — harvest the engine's native branches: the section between the
// "---- engine-native jobs ---" marker and the "---- resolve inputs ---"
// marker holds EVERY native branch (the marathon three call beginNativeRun
// inline; the star-file family delegates to run<Name>Native helpers —
// the section, not the call shape, is the one truth).
const lines = engineSrc.split("\n");
const secStart = lines.findIndex((l) => l.includes("---- engine-native jobs"));
const secEnd = lines.findIndex((l) => l.includes("---- resolve inputs"));
const natives = new Set();
for (let i = secStart + 1; i < secEnd; i++) {
  const m = lines[i].match(/job\.type === "([a-z0-9]+)"/);
  if (m) natives.add(m[1]);
}

// A1 — every set type has a branch in the engine
const setTypes = [...ENGINE_NATIVE_TYPES];
ok("a1", setTypes.every((t) => natives.has(t)),
  `every set type rides a native branch (${setTypes.length} types: ${setTypes.join(", ")})`);

// A2 — every native branch is in the set
const strays = [...natives].filter((t) => !ENGINE_NATIVE_TYPES.has(t));
ok("a2", strays.length === 0,
  strays.length === 0
    ? `the engine's native branches (${natives.size}) are ALL in the set — no strays`
    : `stray native branches outside the set: ${strays.join(", ")}`);

// B — the preview's tier-1 face exists for the whole roster
ok("b", setTypes.every((t) => typeof COMMAND_TEMPLATES[t] === "string" && COMMAND_TEMPLATES[t].startsWith("engine-native:")),
  "every set type's template speaks \"engine-native:\" (the tier-1 face)");

// C — the job-panel gate exempts the natives (the needle verbatim)
ok("c1", panelSrc.includes("relionBlocked && !engineNativeRun"),
  "the local Run gate: relionBlocked && !engineNativeRun (the t898 quirk's cure)");
ok("c2", panelSrc.includes("ENGINE_NATIVE_TYPES.has(job.type)"),
  "the gate rides the ONE set (no private roster born in the panel)");

// D — the nine, by name
const NINE = ["import", "cs2star", "mapimport", "manualpick", "select", "excludemg", "select2d", "symexpand", "rebalance"];
ok("d", NINE.length === ENGINE_NATIVE_TYPES.size && NINE.every((t) => ENGINE_NATIVE_TYPES.has(t)),
  `the roster is the nine, by name (engine: ${[...natives].sort().join(", ")})`);

console.log(`t900-native-door-unit: ${pass}/${pass + fail} green`);
process.exit(fail === 0 ? 0 : 1);
