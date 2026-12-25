#!/usr/bin/env node
// t901 — the crop-repair scout: read the two mapimport jobs' expected
// mapPath values + the postprocess job's id, so the re-cut knows the
// exact paths the Run door will demand.
import { PrismaClient } from "@prisma/client";

// the absolute-path law for PROBES (the t899/t900 judge-line): the .env
// relative form resolves by prisma's own rule, but a probe that answers
// from the wrong file is worse than one that fails — pin it explicitly.
if (!process.env.DATABASE_URL?.includes("/db/cryoflow.db")) {
  process.env.DATABASE_URL = "file:/home/z/my-project/db/cryoflow.db";
}
const p = new PrismaClient();
try {
  const total = await p.job.count();
  console.log("job.count() =", total);
  const jobs = await p.job.findMany({
    where: { type: "mapimport" },
    select: { id: true, name: true, params: true, status: true },
  });
  for (const j of jobs) {
    let mp = null;
    try { mp = JSON.parse(j.params || "{}").mapPath ?? null; } catch {}
    console.log(j.id, j.status, JSON.stringify(mp));
  }
  const pp = await p.job.findFirst({
    where: { type: "postprocess" },
    select: { id: true, name: true, params: true },
  });
  console.log("postprocess:", pp?.id, pp?.name);
  const rec = await p.jobRecord?.findFirst?.();
} finally {
  await p.$disconnect();
}
