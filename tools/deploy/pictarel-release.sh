#!/usr/bin/env bash
# Atomic, reversible releases of the static Pictarel portal on a production server.
#
# Installed on the server as the forced command of the CI deploy key
# (authorized_keys: restrict,command="/usr/local/bin/pictarel-release" ssh-ed25519 ...),
# so the key can do nothing but the operations below. Also usable by an operator.
#
#   receive <id> <sha256>   read a release tarball on stdin, verify, unpack (not live)
#   activate <id>           switch the live site to a received release, atomically
#   rollback [<id>]         switch back to the previous live release, or to <id>
#   list                    received releases, newest first, live one marked
#   current                 the live release id
#
# Layout under PICTAREL_ROOT (default /srv/pictarel):
#   releases/<id>/   one unpacked portal per release, read-only once received
#   current          symlink to releases/<id>: the web server's document root
#   previous         id of the release live before the last switch
#   deploy.log       one line per operation (UTC time, operation, ids)
#
# No daemon, no database: the web server serves files from current/.
set -euo pipefail
umask 022
# The SSH server accepts LANG and LC_* from the client: fix the locale so that character
# ranges in the checks below mean exactly ASCII, whatever the client sends.
export LC_ALL=C

ROOT="${PICTAREL_ROOT:-/srv/pictarel}"
KEEP="${PICTAREL_KEEP:-5}"
MAX_BYTES="${PICTAREL_MAX_BYTES:-268435456}" # 256 MiB, far above a release (about 30 MiB)
MAX_UNPACKED="${PICTAREL_MAX_UNPACKED:-1073741824}" # 1 GiB once unpacked: no decompression bomb
MAX_ENTRIES="${PICTAREL_MAX_ENTRIES:-50000}" # a release has about 4 000 entries
# Called through the deploy key (forced command), nothing from the client may move the
# script outside Pictarel's directory: the settings are fixed, whatever the environment.
if [ -n "${SSH_ORIGINAL_COMMAND:-}" ] && [ -z "${PICTAREL_TEST_ALLOW_ENV:-}" ]; then
  ROOT=/srv/pictarel; KEEP=5; MAX_BYTES=268435456; MAX_UNPACKED=1073741824; MAX_ENTRIES=50000
fi
case "$ROOT" in /*) ;; *) echo "error: PICTAREL_ROOT must be absolute" >&2; exit 1 ;; esac
REL="$ROOT/releases"

die() { echo "error: $*" >&2; exit 1; }
log() { printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*" >> "$ROOT/deploy.log"; }
valid_id() { [[ "$1" =~ ^[0-9a-f]{40}$ ]] || die "release id must be a 40-character commit SHA"; }
live() { [ -L "$ROOT/current" ] && basename "$(readlink "$ROOT/current")" || true; }

switch_to() {
  local id="$1" before
  [ -d "$REL/$id" ] || die "release $id has not been received"
  before="$(live)"
  [ "$before" = "$id" ] && { echo "live $id (unchanged)"; return; }
  # rename(2) over the old symlink: a request sees the old tree or the new one, never a mix.
  ln -sfn "releases/$id" "$ROOT/.current.next"
  mv -T "$ROOT/.current.next" "$ROOT/current"
  [ -n "$before" ] && printf '%s\n' "$before" > "$ROOT/previous"
  echo "live $id (was ${before:-none})"
}

# Keeps the live and the previous releases, plus the KEEP most recent of those received
# before the live one. A release received after it (not activated yet) is never removed.
prune() {
  local keep_live keep_prev n=0 older=0
  keep_live="$(live)"; keep_prev="$(cat "$ROOT/previous" 2>/dev/null || true)"
  [ -n "$keep_live" ] || return 0
  while IFS= read -r dir; do
    local id; id="$(basename "$dir")"
    if [ "$id" = "$keep_live" ]; then older=1; continue; fi
    [ "$older" -eq 1 ] || continue
    [ "$id" = "$keep_prev" ] && continue
    n=$((n + 1))
    if [ "$n" -gt "$KEEP" ]; then chmod -R u+w "$dir"; rm -rf "$dir"; log "prune $id"; fi
  done < <(ls -1dt "$REL"/*/ 2>/dev/null | sed 's:/$::')
}

receive() {
  local id="$1" sum="$2" tmp listing
  # Global, so the exit trap still sees it after this function returns.
  RECEIVE_TMP=""
  valid_id "$id"
  [[ "$sum" =~ ^[0-9a-f]{64}$ ]] || die "sha256 must be 64 hexadecimal characters"
  [ -e "$REL/$id" ] && { echo "received $id (already present)"; return; }
  mkdir -p "$ROOT/incoming"
  tmp="$(mktemp -d "$ROOT/incoming/$id.XXXXXX")"
  RECEIVE_TMP="$tmp"
  trap 'if [ -n "${RECEIVE_TMP:-}" ]; then chmod -R u+w "$RECEIVE_TMP" 2>/dev/null; rm -rf "$RECEIVE_TMP"; fi' EXIT
  head -c "$((MAX_BYTES + 1))" > "$tmp/release.tar.gz"
  [ "$(stat -c %s "$tmp/release.tar.gz")" -le "$MAX_BYTES" ] || die "release larger than $MAX_BYTES bytes"
  echo "$sum  $tmp/release.tar.gz" | sha256sum -c --quiet - || die "checksum mismatch"
  # Only plain files and directories, relative, without "..": no link can point outside the release.
  listing="$(tar -tvzf "$tmp/release.tar.gz")"
  if grep -qvE '^[-d]' <<<"$listing"; then die "release contains links or special files"; fi
  if tar -tzf "$tmp/release.tar.gz" | grep -qE '(^/|(^|/)\.\.(/|$))'; then die "release contains an unsafe path"; fi
  # Sizes are declared in the headers (third column of the verbose listing): refuse before
  # writing anything that would unpack beyond the limits.
  [ "$(wc -l <<<"$listing")" -le "$MAX_ENTRIES" ] || die "release has more than $MAX_ENTRIES entries"
  [ "$(awk '{ s += $3 } END { printf "%d", s }' <<<"$listing")" -le "$MAX_UNPACKED" ] || die "release unpacks to more than $MAX_UNPACKED bytes"
  mkdir "$tmp/site"
  tar -xzf "$tmp/release.tar.gz" -C "$tmp/site" --no-same-owner --no-same-permissions
  [ -f "$tmp/site/index.html" ] || die "release has no index.html"
  [ -f "$tmp/site/404.html" ] || die "release has no 404.html"
  grep -q "\"commit\": *\"$id\"" "$tmp/site/release.json" 2>/dev/null || die "release.json does not name commit $id"
  chmod -R a+rX,go-w,ug-s "$tmp/site"
  # Archives are reproducible (every mtime is the epoch): date the release by its reception,
  # which orders list and prune.
  touch "$tmp/site"
  mkdir -p "$REL"
  mv -T "$tmp/site" "$REL/$id"
  chmod -R a-w "$REL/$id"
  log "receive $id $sum"
  echo "received $id"
}

main() {
  local cmd="${1:-}"
  case "$cmd" in
    receive)  [ "$#" -eq 3 ] || die "usage: receive <id> <sha256>"; receive "$2" "$3" ;;
    activate) [ "$#" -eq 2 ] || die "usage: activate <id>"; valid_id "$2"; switch_to "$2"; log "activate $2"; prune ;;
    rollback)
      local target="${2:-}"
      [ "$#" -le 2 ] || die "usage: rollback [<id>]"
      [ -n "$target" ] || target="$(cat "$ROOT/previous" 2>/dev/null || true)"
      [ -n "$target" ] || die "no previous release to roll back to"
      valid_id "$target"; switch_to "$target"; log "rollback $target" ;;
    list)
      local now; now="$(live)"
      for d in $(ls -1dt "$REL"/*/ 2>/dev/null); do
        local id; id="$(basename "$d")"
        if [ "$id" = "$now" ]; then echo "$id live"; else echo "$id"; fi
      done ;;
    current)  live ;;
    *) die "unknown operation '${cmd}' (receive, activate, rollback, list, current)" ;;
  esac
}

mkdir -p "$ROOT"
# One operation at a time: a receive, a switch or a prune never interleaves with another.
exec 9>"$ROOT/.lock"
flock -w 120 9 || die "another operation holds the lock"
# Called as a forced command, the operation comes from SSH_ORIGINAL_COMMAND; split on spaces only.
if [ "$#" -eq 0 ] && [ -n "${SSH_ORIGINAL_COMMAND:-}" ]; then
  read -r -a args <<<"$SSH_ORIGINAL_COMMAND"
  main "${args[@]}"
else
  main "$@"
fi
