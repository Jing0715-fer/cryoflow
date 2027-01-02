#!/usr/bin/env node
// t907 jewel triage: classify every file the rescue commit touched,
// by diffing rescue-t907-franken's content against origin/main (t905).
// Classes: SAME (rescue == t905, nothing to do) / DIFF-size (candidate jewel, review).
import { execSync } from 'node:child_process';

const RESCUE = process.argv[2] || 'rescue-t907-franken';
const MAIN = 'origin/main';

function sh(cmd) {
  return execSync(cmd, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

// Files the rescue commit changed relative to its parent (the fossil).
const names = sh(`git show ${RESCUE} --name-only --format=`)
  .split('\n').filter(Boolean);
console.log(`rescue commit touched ${names.length} files`);

const results = [];
for (const f of names) {
  // Does the file exist in each world?
  const inRescue = sh(`git cat-file -e ${RESCUE}:${f} 2>/dev/null && echo y || echo n`).trim();
  const inMain = sh(`git cat-file -e ${MAIN}:${f} 2>/dev/null && echo y || echo n`).trim();
  if (inRescue === 'n' && inMain === 'n') continue; // vanished both sides (deleted upstream)
  let cls = 'RENAME-OR-ADD';
  if (inRescue === 'y' && inMain === 'y') {
    // content diff size (lines) rescue vs main
    let d = '';
    try { d = sh(`git diff ${MAIN} ${RESCUE} -- ${f} | wc -l`).trim(); } catch { d = '?'; }
    cls = d === '0' ? 'SAME' : `DIFF-${d}l`;
  } else if (inRescue === 'n' && inMain === 'y') {
    cls = 'DELETED-IN-RESCUE'; // fossil lacked it; t905 has it -> reset already correct
  } else {
    cls = 'RESCUE-ONLY'; // untracked additions (jewels like exemptions? t905 may have it)
  }
  results.push({ f, cls });
}

const same = results.filter(r => r.cls === 'SAME').length;
const diff = results.filter(r => r.cls.startsWith('DIFF-'));
const rescueOnly = results.filter(r => r.cls === 'RESCUE-ONLY');
const delRescue = results.filter(r => r.cls === 'DELETED-IN-RESCUE');
console.log(`SAME: ${same} · DIFF: ${diff.length} · RESCUE-ONLY: ${rescueOnly.length} · DELETED-IN-RESCUE: ${delRescue.length}`);
console.log('\n=== DIFF files (candidates), sorted by size ===');
for (const r of diff.slice().sort((a, b) => parseInt(b.cls.slice(5)) - parseInt(a.cls.slice(5)))) {
  console.log(`${r.cls.padEnd(10)} ${r.f}`);
}
console.log('\n=== RESCUE-ONLY files (not in t905) ===');
for (const r of rescueOnly) console.log(`  ${r.f}`);
