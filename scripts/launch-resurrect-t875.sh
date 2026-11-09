#!/bin/bash
# launch-resurrect-t875.sh — the healer orphan (the t897 recipe, re-landed).
#
# The healer rebuilds the demo chain by driving the API on 127.0.0.1:3000
# (the t875 BASE fix — localhost's ::1 family dies on the standalone's
# 127.0.0.1-only listener). The chain polls each job to completion, so the
# run outlives any single tool call: it MUST be an orphan (setsid + this
# script exits immediately). --rerun and --from <type> pass through.
#
# Prerequisites (the file half-chain, in order):
#   1. the prod lane UP on :3000            (scripts/start-prod.sh)
#   2. the mock cluster UP on :3022         (services/mock-cluster/launch.sh)
#   3. the connection gate green            (test-client.mjs 'echo ok')
#
# Usage: bash scripts/launch-resurrect-t875.sh [--rerun] [--from <type>]
# Watch: tail -f .qa-logs/resurrect-t875.log
set -u
cd /home/z/my-project || exit 1
mkdir -p .qa-logs
export CRYOFLOW_NO_WATCHDOG=1
setsid node scripts/demo-chain-resurrect.mjs "$@" > .qa-logs/resurrect-t875.log 2>&1 < /dev/null &
echo "orphan launched (pid $!) — log: .qa-logs/resurrect-t875.log"
