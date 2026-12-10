#!/usr/bin/env bash
# Runs a heavy Pictarel command (portal build, browsers, consumer suite, resemblance
# review) on a shared development machine without starving other projects:
#   - waits until the 1-minute load is below the number of cores (at most WAIT_MAX s);
#   - caps the command at CPU_QUOTA and MEMORY_MAX in a transient systemd user scope;
#   - lowers its CPU and I/O priority.
# Only this command is constrained; nothing else on the machine is touched.
#
#   tools/dev/heavy.sh npm run consumers
#   CPU_QUOTA=150% MEMORY_MAX=6G tools/dev/heavy.sh npx playwright test
set -euo pipefail
[ "$#" -gt 0 ] || { echo "usage: tools/dev/heavy.sh <command> [args...]" >&2; exit 2; }

CPU_QUOTA="${CPU_QUOTA:-200%}"
MEMORY_MAX="${MEMORY_MAX:-8G}"
WAIT_MAX="${WAIT_MAX:-900}"

cores=$(nproc)
waited=0
while :; do
  load=$(cut -d' ' -f1 /proc/loadavg)
  awk -v l="$load" -v c="$cores" 'BEGIN { exit !(l < c) }' && break
  if [ "$waited" -ge "$WAIT_MAX" ]; then
    echo "heavy.sh: load $load still >= $cores cores after ${WAIT_MAX}s; starting anyway at low priority" >&2
    break
  fi
  echo "heavy.sh: load $load >= $cores cores, waiting" >&2
  sleep 30
  waited=$((waited + 30))
done

prio=(nice -n 10)
command -v ionice >/dev/null && prio=(ionice -c 3 "${prio[@]}")
if command -v systemd-run >/dev/null && systemd-run --user --scope --quiet true 2>/dev/null; then
  exec systemd-run --user --scope --quiet -p CPUQuota="$CPU_QUOTA" -p MemoryMax="$MEMORY_MAX" "${prio[@]}" "$@"
fi
exec "${prio[@]}" "$@"
