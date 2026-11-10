# Task 882 窗口恢复状态（2026-11-10 14:09→14:24 cron 窗，Job 362852）

本窗链：14:09 窗完成侦察+EMPIAR 替身生成（工具中断前），14:24 窗按本文件续作。
**下窗若再接手：先读本文件，按配方继续，不要重探。**

## 已完成

1. **真源确认**：项目 CryoFlow 实际进展 = Task 881 已收官（HEAD 040d1d0、树净、fleet 12）。
   cron 文本背诵的 "Task 13 遗留清单" 第 N 度证实为化石——7 项全部工件核实已修：
   - #5 fs/browse 鉴权：src/app/api/fs/browse/route.ts:101 isLocalRequest 在场
   - #6/#14：src/lib/relion/jobfile.ts resolveInsideJobWorkdir 统一策略在册
   - #7 chart 缓存：cachedFileCompute 覆盖 classes/micrographs/resolution/rebalance
   - #8：src/app/api/jobs/[id]/particles/route.ts:280 Batched BFS 注释在案
   - #13：src/components/workflow/job-card.tsx:306 "must be called from an effect" 注释律
   - Topaz wrapper：src/app/api/jobs/[id]/topaz-training/route.ts 在场
   - 3D 截面：src/components/workflow/results/molstar-embed.tsx 324 处 clip/slice 命中
2. **重大事故**：沙盒回收抹掉 19 作业世界——db/custom.db 只剩 3 行 idle demo 链、
   data/ 树重置、fixture 全灭、/home/z/empiar-10017 真帧被抹、:3000 跑 next dev
   （standalone 构建物被抹，.next/ 只剩 dev/）、watchdog 未运行。
3. **QA**：tsc 静默 ✅；qa63 FATAL = 世界丢失所致（非产品 bug）。
4. **恢复进度**：
   - ✅ 8 帧 4096² Falcon 替身生成于 services/mock-cluster/fs/data2/empiar-10017/micrographs/
     （513MB，确定性配方 make-empiar10017-fixtures.py）
   - ✅ 已复制到 /home/z/empiar-10017/micrographs/（8 帧；symlink 被沙盒拒绝——t177 判例）

## 续作配方（按序）

1. 启动 mock cluster：cd services/mock-cluster && setsid bun server.mjs >/tmp/mock-cluster.log 2>&1 &
   然后 /dev/tcp/127.0.0.1/3022 探活（诚实探针，别用 curl）。
2. node scripts/demo-chain-resurrect.mjs（前台分块；超时用 --from <type> 续；
   healer 复用已放的 8 帧 bundle；幂等）
3. node scripts/qa-t531-old-world-seed.mjs → --check（工作目录字节层）
4. node scripts/t846-a11y-maintenance.mjs 重钉 gate（世界键会变）
5. 回归：t875-census.mjs（90/90）、world-hygiene.mjs、qa63-smoke.mjs、agent-browser 目检
6. 剩余重点（非构建日 available 1860MB<3280MB，t820 law）：
   - standalone 重建 + watchdog 恢复 → 下个 build day（≥3280MB）
   - build-day bill 真项：③ palette search-gap（command-palette.tsx ~566，filter first/slice after）
     ④ import pathref 跨设备修复（t879 回执）⑤ idle select2d host
   - 样式/功能增量照旧
7. worklog 收官条目 + commit + push。

## 环境备忘

- 系统时区 UTC；git 时间戳 UTC（t881 = 本地 11:39 收官）
- 内存 4041MB 总 / available ~1860MB（非构建日）
- .env 车道正确：DATABASE_URL=file:/home/z/my-project/db/custom.db
- http-guard：curl 裸探 403；QA 需 -H "Origin: http://localhost:3000"
- /api/jobs 现返回 3 jobs（Import Movies 1 / Motion Correction 1 / CTF Estimation 1）
- 磁盘 9.9G 总 / 6.1G 可用；numpy 2.1.3 在位
