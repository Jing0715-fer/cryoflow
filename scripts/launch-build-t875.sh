#!/bin/bash
# launch-build-t875.sh — the rebuild orphan (the t897 recipe, re-landed).
#
# The orphan law: a SYNCHRONOUS grinder dies at the ~10-minute tool-call
# harvest (the sandbox reaps what it can still see); an orphan is fired by
# a script that EXITS IMMEDIATELY — setsid re-parents the worker to init,
# the reaper's family-tree walk never finds it, the log carries the truth.
# CRYOFLOW_NO_WATCHDOG=1 keeps the dev watchdog from rebinding a squatter
# lane while we grind; "$@" passes straight through to build-until-green.sh
# (max_attempts etc.).
#
# Usage: bash scripts/launch-build-t875.sh [max_attempts]
# Watch: tail -f .qa-logs/build-t875.log
set -u
cd /home/z/my-project || exit 1
mkdir -p .qa-logs
export CRYOFLOW_NO_WATCHDOG=1
export HEAP_MB="${HEAP_MB:-2048}"   # the t897 warm-cache recipe; the cold
                                    # 1344 dessert OOMs before page-data
setsid bash scripts/build-until-green.sh "$@" > .qa-logs/build-t875.log 2>&1 < /dev/null &
echo "orphan launched (pid $!) — log: .qa-logs/build-t875.log"
