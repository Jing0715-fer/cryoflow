#!/usr/bin/env node
/**
 * t906 — the palette's filter-first law, locked at the source-shape level.
 *
 * The build-day bill's item ③ (the palette search-gap): every capped
 * group in the command palette sliced its rows BEFORE cmdk's search
 * filter ever saw them — a row the cap hid was a row the search could
 * never reach (the cap was born for browsing shape, not as a search
 * boundary). The cure: the PaletteSearchProbe ear inside the Command
 * tree reports the live query; while a query is LIVE every cap stands
 * down (filter first — the full set rides the index, cmdk narrows),
 * and the caps come back the moment the palette sits unqueried (slice
 * after — an open palette stays scannable).
 *
 * The palette is a client component (cmdk's store is React-bound), so
 * the unit pins the LAW's shape at the source: the probe exists, rides
 * useCommandState's search, every capped group gates its slice on the
 * reported query, and the exemption well is untouched (the t501/t436
 * honestly-exempt doors stay exempt — this cure must not re-litigate a
 * settled verdict, the t245 contract's stale-rule guard still holds).
 *
 * Also locks item ⑤'s ride-along: upstreamDone's per-edge jobs.find is
 * now a Map hit (the O(n) scan inside a per-select2d walk is gone).
 */

import { readFileSync } from "node:fs";

const SRC = new URL("../src/components/workflow/command-palette.tsx", import.meta.url);
const EXEMPT = new URL("../src/lib/palette-exemptions.json", import.meta.url);

const src = readFileSync(SRC, "utf8");
const exempt = JSON.parse(readFileSync(EXEMPT, "utf8"));

let pass = 0;
let fail = 0;
const must = (cond, label) => {
  if (cond) {
    pass++;
    console.log(`  ok: ${label}`);
  } else {
    fail++;
    console.log(`  FAIL: ${label}`);
  }
};

console.log("== A: the probe exists and rides the query ==");
must(/function PaletteSearchProbe\(/.test(src), "PaletteSearchProbe is defined");
must(
  /useCommandState\(\(s\) => s\.search\)/.test(src),
  "the probe reads cmdk's store search (the honest ear, not a controlled guess)"
);
must(
  /<PaletteSearchProbe onSearchChange=\{setPaletteSearch\}/.test(src),
  "the probe mounts INSIDE the CommandDialog tree (useCommandState's context seat)"
);
must(/const \[paletteSearch, setPaletteSearch\] = React\.useState\(""\)/.test(src),
  "the parent keeps the reported query in state");

console.log("== B: every capped group stands down while a query is live ==");
const gates = [
  ["notedClassRows", /const notedClassRows = paletteSearch \? notedClasses : notedClasses\.slice\(0, CLASS_NOTE_CAP\)/],
  ["galleryRows", /const galleryRows = paletteSearch \? galleryJobs : galleryJobs\.slice\(0, GALLERY_CAP\)/],
  ["classAveragesRows", /const classAveragesRows = paletteSearch\n {4}\? classAveragesJobs\n {4}: classAveragesJobs\.slice\(0, CLASS_AVERAGES_CAP\)/],
  ["denoiseRows", /const denoiseRows = paletteSearch \? denoiseJobs : denoiseJobs\.slice\(0, DENOISE_CAP\)/],
  ["savedViewRows", /const savedViewRows = paletteSearch \? savedViewAll : savedViewAll\.slice\(0, SAVED_VIEWS_CAP\)/],
];
for (const [name, re] of gates) {
  must(re.test(src), `${name} gates its cap on the live query (filter first, slice after)`);
}
must(!/slice\(0, (CLASS_NOTE_CAP|GALLERY_CAP|CLASS_AVERAGES_CAP|DENOISE_CAP|SAVED_VIEWS_CAP)\)/.test(
  src.replace(/paletteSearch \? \w+(Jobs|es|All)? : \w+\.slice\(0, \w+\)/g, "").replace(/paletteSearch\n {4}\? classAveragesJobs\n {4}: classAveragesJobs\.slice\(0, CLASS_AVERAGES_CAP\)/, "")
), "no unconditional cap slice survives outside the query gate");

console.log("== C: item ⑤'s ride-along — the upstream lookup is a Map hit ==");
must(/const jobById = new Map\(jobs\.map\(\(j\) => \[j\.id, j\] as const\)\)/.test(src),
  "jobById Map exists (one build, per-render)");
must(!/jobs\.find\(\(j\) => j\.id === e\.fromJobId\)/.test(src),
  "the per-edge jobs.find scan is gone from upstreamDone");
must(/\.map\(\(e\) => jobById\.get\(e\.fromJobId\)\)/.test(src),
  "upstreamDone resolves through the Map");

console.log("== D: the exemption well is untouched (no re-litigation) ==");
const exemptNames = exempt.exemptDoors.map((d) => d.name);
must(exemptNames.includes("AI assistant"), "AI assistant stays honestly exempt (t501)");
must(exemptNames.includes("project storage"), "project storage stays honestly exempt (t436)");
must(
  !/value="ai assistant|value="project storage/.test(src),
  "no palette row re-litigates a settled exemption (the t245 stale-rule guard holds)"
);

console.log("== E: the probe law reads back (documentation lives with the code) ==");
must(/filter first, slice after/.test(src), "the law's name lives in the probe's comment");
must(/a row the cap hid was a row the search could never reach/.test(src),
  "the disease's sentence is preserved beside the cure");

console.log("== F: the strip's searching face (the law the user can SEE) ==");
must(/s\.filtered\.items\.size/.test(src),
  "the total rides the items map's size (this cmdk has no separate total)");
must(/rows match — the caps stood down/.test(src),
  "the strip recites the counts and the law while a query is live");
// t908 — the searching face owns its own row: the counts line rides
// ABOVE the preview reciter (the N>0 face no longer hides behind the
// reciter whenever a row matches — the cap-stand-down arithmetic is
// most relevant exactly then). The old pin (the counts span wearing
// data-palette-preview-keys + the tint) named the hiding face; the
// new anchor (data-palette-search-counts) names the row's own slot.
must(
  /data-palette-search-counts=""[^>]*className="flex items-center gap-1\.5 text-primary\/70"/.test(src),
  "the searching face wears its own row anchor + the primary tint (t908: a distinct row, not the resting keys row)"
);
must(
  /data-palette-search-counts=""[\s\S]{0,400}rows match — the caps stood down/.test(src),
  "the counts row renders whenever the query is live (matching rows or not — the N>0 face is reachable)"
);
must(/↑↓ to move · ↵ to run · Esc to close/.test(src),
  "the resting keys row keeps its verbatim words (the t781 contract's face)");

console.log(`\nt906-palette-filter-first-unit: ${pass} ok, ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
