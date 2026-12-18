#!/usr/bin/env bash
# One-time setup of the Pictarel portal on the production server (docs/hosting.md, server
# setup), on top of the server's existing nginx and certbot. Run as root, one step at a
# time, from a checkout of the repository at the commit being set up:
#
#   preflight <host>             read only: what the setup relies on, and that nothing on
#                                the server already uses <host> or Pictarel's names
#   user <host> <public-key>     system user pictarel (no group of another service),
#                                /srv/pictarel, the release script, the deploy key
#                                restricted to it, its location owned by root
#   http <host>                  port 80 virtual host alone: ACME webroot and redirect
#   cert <host> [account]        certificate through certbot's webroot, like the other sites;
#                                with several ACME accounts on the server, the account id to use
#   https <host>                 full virtual host, in place of the port 80 one
#   verify <host>                read only: key location, nginx files, headers served
#   remove <host>                takes Pictarel's virtual host out of nginx; keeps the user,
#                                the releases and the certificate
#
# Every nginx change is checked with nginx -t before the reload; if the check fails, the
# previous Pictarel files are restored and nothing is reloaded. The script writes only
# Pictarel's own files (sites-available/pictarel*.conf, their links, snippets/pictarel-
# headers.conf, /srv/pictarel, /usr/local/bin/pictarel-release, ~pictarel); the shared
# nginx reload is the only effect on other sites. Every step can be run again.
#
# PICTAREL_SETUP_PREFIX moves every path under a test directory (tools/deploy/test).
set -euo pipefail
umask 022
export LC_ALL=C

P="${PICTAREL_SETUP_PREFIX:-}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NGINX="$P/etc/nginx"
AVAIL="$NGINX/sites-available"
ENABLED="$NGINX/sites-enabled"
SNIPPETS="$NGINX/snippets"
ACME_SNIPPET="$SNIPPETS/acme-challenge.conf"
TLS_OPTIONS="$P/etc/letsencrypt/options-ssl-nginx.conf"
LIVE="$P/etc/letsencrypt/live"
SRV="$P/srv/pictarel"
BIN="$P/usr/local/bin/pictarel-release"
ACCOUNT=pictarel
HOME_DIR="$P/home/$ACCOUNT"
# Owner expected at every level of the key's location: root on the server; the test's
# own user under a test prefix, where nothing can be owned by root.
OWNER=root
[ -z "$P" ] || OWNER="$(id -un)"
# Pictarel's files in nginx, the only ones this script writes there.
MANAGED=("$AVAIL/pictarel.conf" "$AVAIL/pictarel-http.conf" "$ENABLED/pictarel.conf" "$ENABLED/pictarel-http.conf" "$SNIPPETS/pictarel-headers.conf")

die() { echo "error: $*" >&2; exit 1; }
usage() { sed -n '2,20p' "$0" >&2; exit 2; }

[ $# -ge 2 ] || usage
STEP="$1"
HOST="$2"
[[ "$HOST" =~ ^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$ ]] || die "invalid host name: $HOST (lower case, fully qualified)"
[ "$HOST" != portal.example.org ] || die "portal.example.org is the placeholder: give the real host name"
HOST_RE="${HOST//./\\.}"

need_root() { [ -n "$P" ] || [ "$(id -u)" = 0 ] || die "run as root"; }

# The webroot shared by the server's sites, read from the existing ACME snippet.
webroot() { sed -nE 's/^[[:space:]]*root[[:space:]]+([^;[:space:]]+);.*/\1/p' "$ACME_SNIPPET" 2>/dev/null | head -n 1; }

# The configuration for HOST: the repository's file with the placeholder replaced.
render_full() { sed "s/portal\.example\.org/$HOST/g" "$HERE/nginx/pictarel.conf"; }
# Port 80 alone: everything up to the end of the first server block (map, log_format,
# the redirect and the ACME webroot), so that nginx loads before the certificate exists.
render_http() { render_full | awk '{ print } /^server \{/ { s = 1 } s && /^\}/ { exit }'; }

# Other enabled sites that already answer for HOST, or that define Pictarel's names.
conflicts() {
  local f
  for f in "$ENABLED"/* "$NGINX"/conf.d/*.conf "$NGINX/nginx.conf"; do
    [ -e "$f" ] || continue
    case "$(basename "$f")" in pictarel.conf | pictarel-http.conf) [ "$(dirname "$f")" = "$ENABLED" ] && continue ;; esac
    if grep -qE "^[^#]*server_name[^;]*[[:space:]]$HOST_RE([[:space:];]|$)" "$f"; then echo "$f answers for $HOST"; fi
    if grep -qE '^[^#]*(log_format[[:space:]]+pictarel[[:space:]]|\$pictarel_client|zone=pictarel_conn)' "$f"; then echo "$f defines log_format pictarel or \$pictarel_client"; fi
  done
}

dns_points_here() {
  local addr mine
  mine=" $(hostname -I 2>/dev/null) "
  for addr in $(getent ahosts "$HOST" 2>/dev/null | awk '{ print $1 }' | sort -u); do
    case "$mine" in *" $addr "*) return 0 ;; esac
  done
  return 1
}

# Every level of the deploy key's location belongs to OWNER and is writable by no one else.
check_key_location() {
  local path="$HOME_DIR/.ssh/authorized_keys" d owner mode
  [ -f "$path" ] || { echo "$path is missing"; return 1; }
  d="$path"
  while :; do
    owner="$(stat -c %U "$d")"; mode="$(stat -c %a "$d")"
    [ "$owner" = "$OWNER" ] || { echo "$d belongs to $owner, not $OWNER"; return 1; }
    (( (8#$mode & 8#022) == 0 )) || { echo "$d is writable by its group or others ($mode)"; return 1; }
    if [ "$d" = / ] || { [ -n "$P" ] && [ "$d" = "$P" ]; }; then break; fi
    d="$(dirname "$d")"
  done
  if runuser -u "$ACCOUNT" -- test -w "$path" 2>/dev/null; then echo "$ACCOUNT can write $path"; return 1; fi
  return 0
}

# Pictarel's nginx files are saved, changed, checked with nginx -t and reloaded; a failed
# check restores them and reloads nothing.
SNAP=""
snapshot() {
  local i
  SNAP="$(mktemp -d)"
  for i in "${!MANAGED[@]}"; do
    if [ -e "${MANAGED[$i]}" ] || [ -L "${MANAGED[$i]}" ]; then cp -P "${MANAGED[$i]}" "$SNAP/$i"; fi
  done
}
restore() {
  local i
  for i in "${!MANAGED[@]}"; do
    rm -f "${MANAGED[$i]}"
    if [ -e "$SNAP/$i" ] || [ -L "$SNAP/$i" ]; then cp -P "$SNAP/$i" "${MANAGED[$i]}"; fi
  done
}
commit() {
  if nginx -t; then
    systemctl reload nginx
    rm -rf "$SNAP"
  else
    restore
    rm -rf "$SNAP"
    die "nginx -t failed: Pictarel's previous files are restored, nothing was reloaded"
  fi
}
put() { # put <destination> < content
  local tmp
  tmp="$(mktemp "$(dirname "$1")/.pictarel.XXXXXX")"
  cat > "$tmp"
  chmod 644 "$tmp"
  mv -f "$tmp" "$1"
}
enable() { ln -sfn "$AVAIL/$1" "$ENABLED/$1"; }

step_preflight() {
  local problems=0 root sshd_env avail
  note() { echo "  $*"; }
  bad() { echo "  FAIL: $*"; problems=$((problems + 1)); }
  echo "nginx: $(nginx -v 2>&1)"
  nginx -t >/dev/null 2>&1 && note "nginx -t passes on the running configuration" || bad "nginx -t fails before any change: fix that first"
  [ -d "$AVAIL" ] && [ -d "$ENABLED" ] || bad "no sites-available/sites-enabled layout under $NGINX"
  [ -f "$ACME_SNIPPET" ] && note "ACME snippet $ACME_SNIPPET" || bad "$ACME_SNIPPET is missing"
  root="$(webroot)"
  [ -n "$root" ] && [ -d "$P$root" ] && note "certbot webroot $root" || bad "no webroot found in $ACME_SNIPPET"
  [ -f "$TLS_OPTIONS" ] && note "shared TLS options $TLS_OPTIONS" || bad "$TLS_OPTIONS is missing"
  command -v certbot >/dev/null && note "certbot present" || bad "certbot is not installed"
  [ "$(systemctl is-active certbot.timer 2>/dev/null)" = active ] && note "certbot.timer active" || bad "certbot.timer is not active"
  sshd_env="$(sshd -T 2>/dev/null | awk '$1 == "permituserenvironment" { print $2 }')"
  [ "$sshd_env" = no ] && note "sshd: PermitUserEnvironment no" || bad "sshd PermitUserEnvironment is '${sshd_env:-unknown}', expected no"
  avail="$(df -Pm "$(dirname "$SRV")" | awk 'NR == 2 { print $4 }')"
  [ "${avail:-0}" -ge 1024 ] && note "free space ${avail} MiB" || bad "less than 1 GiB free for the releases"
  if id "$ACCOUNT" >/dev/null 2>&1; then
    [ "$(id -nG "$ACCOUNT")" = "$ACCOUNT" ] && note "user $ACCOUNT exists, in no other group" || bad "user $ACCOUNT is in other groups: $(id -nG "$ACCOUNT")"
  else
    note "user $ACCOUNT does not exist yet"
  fi
  [ -e "$SRV" ] && note "$SRV exists" || note "$SRV does not exist yet"
  local c
  c="$(conflicts)"
  [ -z "$c" ] && note "no other site answers for $HOST or uses Pictarel's names" || { while IFS= read -r line; do bad "$line"; done <<< "$c"; }
  dns_points_here && note "DNS: $HOST points at this server" || note "DNS: $HOST does not point at this server yet (needed before the cert step)"
  [ -s "$LIVE/$HOST/fullchain.pem" ] && note "a certificate for $HOST already exists" || note "no certificate for $HOST yet"
  [ "$problems" -eq 0 ] || die "preflight: $problems problem(s); nothing was changed"
  echo "preflight: OK; nothing was changed"
}

step_user() {
  need_root
  local pub="${3:-}" key line
  [ -n "$pub" ] && [ -f "$pub" ] || die "usage: user <host> <public-key-file>"
  [ "$(grep -c . "$pub")" -eq 1 ] || die "$pub must hold exactly one public key"
  key="$(grep . "$pub")"
  [[ "$key" =~ ^ssh-ed25519\ [A-Za-z0-9+/]+=*(\ [A-Za-z0-9@._-]+)?$ ]] || die "$pub is not a single ssh-ed25519 public key"
  if ! id "$ACCOUNT" >/dev/null 2>&1; then
    useradd --system --user-group --no-create-home --home-dir "$HOME_DIR" --shell /bin/bash "$ACCOUNT"
  fi
  [ "$(id -nG "$ACCOUNT")" = "$ACCOUNT" ] || die "user $ACCOUNT is in other groups: $(id -nG "$ACCOUNT")"
  # Home and key location owned by root: the deployment user can neither edit nor
  # replace its authorized_keys, nor rename the directory that holds it.
  install -d -m 755 "$HOME_DIR" "$HOME_DIR/.ssh"
  chown root:root "$HOME_DIR" "$HOME_DIR/.ssh"
  chmod 755 "$HOME_DIR" "$HOME_DIR/.ssh"
  line="restrict,command=\"/usr/local/bin/pictarel-release\" $key"
  printf '%s\n' "$line" | put "$HOME_DIR/.ssh/authorized_keys"
  chown root:root "$HOME_DIR/.ssh/authorized_keys"
  # The only directory the user can write.
  install -d -m 755 "$SRV"
  chown "$ACCOUNT:$ACCOUNT" "$SRV"
  install -d -m 755 "$(dirname "$BIN")"
  put "$BIN" < "$HERE/pictarel-release.sh"
  chmod 755 "$BIN"
  chown root:root "$BIN"
  local why
  why="$(check_key_location)" || die "key location: $why"
  echo "user: OK ($ACCOUNT, $SRV, $BIN, key restricted to the release script, location owned by root)"
}

step_http() {
  need_root
  local c
  c="$(conflicts)"
  [ -z "$c" ] || die "$c"
  [ -f "$ACME_SNIPPET" ] || die "$ACME_SNIPPET is missing"
  if [ -L "$ENABLED/pictarel.conf" ]; then echo "http: the full virtual host is already enabled; nothing to do"; return; fi
  snapshot
  render_http | put "$AVAIL/pictarel-http.conf"
  enable pictarel-http.conf
  commit
  echo "http: OK (port 80 for $HOST: ACME webroot and redirect)"
}

step_cert() {
  need_root
  if [ -s "$LIVE/$HOST/fullchain.pem" ] && [ -s "$LIVE/$HOST/privkey.pem" ]; then echo "cert: a certificate for $HOST exists; renewal stays with certbot.timer"; return; fi
  [ -L "$ENABLED/pictarel-http.conf" ] || [ -L "$ENABLED/pictarel.conf" ] || die "run the http step first"
  dns_points_here || die "$HOST does not resolve to this server: add the DNS record first"
  local root
  root="$(webroot)"
  [ -n "$root" ] || die "no webroot found in $ACME_SNIPPET"
  # certbot cannot choose between several ACME accounts without asking: the account is
  # given, and must be one of those on the server.
  local accounts account="${3:-}" extra=()
  accounts="$(ls -1 "$P/etc/letsencrypt/accounts"/*/directory 2>/dev/null | grep -E '^[0-9a-f]{32}$' | sort -u || true)"
  if [ -n "$account" ]; then
    [[ "$account" =~ ^[0-9a-f]{32}$ ]] || die "invalid ACME account id: $account"
    grep -qx "$account" <<< "$accounts" || die "no ACME account $account on this server"
    extra=(--account "$account")
  elif [ "$(grep -c . <<< "$accounts")" -gt 1 ]; then
    die "several ACME accounts on this server: give one (cert <host> <account>); the ones used by the existing renewals: $(grep -h '^account' "$P/etc/letsencrypt/renewal/"*.conf 2>/dev/null | awk '{ print $3 }' | sort | uniq -c | sort -rn | awk '{ printf "%s (%s certificates) ", $2, $1 }')"
  fi
  certbot certonly --webroot -w "$root" -d "$HOST" --non-interactive --keep-until-expiring "${extra[@]}"
  [ -s "$LIVE/$HOST/fullchain.pem" ] || die "certbot did not write $LIVE/$HOST/fullchain.pem"
  echo "cert: OK ($HOST, renewed by the existing certbot.timer)"
}

step_https() {
  need_root
  [ -s "$LIVE/$HOST/fullchain.pem" ] && [ -s "$LIVE/$HOST/privkey.pem" ] || die "no certificate for $HOST: run the cert step first"
  [ -f "$TLS_OPTIONS" ] || die "$TLS_OPTIONS is missing"
  local c
  c="$(conflicts)"
  [ -z "$c" ] || die "$c"
  snapshot
  put "$SNIPPETS/pictarel-headers.conf" < "$HERE/nginx/pictarel-headers.conf"
  render_full | put "$AVAIL/pictarel.conf"
  rm -f "$ENABLED/pictarel-http.conf"
  enable pictarel.conf
  commit
  rm -f "$AVAIL/pictarel-http.conf"
  echo "https: OK (https://$HOST/ served from $SRV/current)"
}

step_verify() {
  local problems=0 why headers
  bad() { echo "  FAIL: $*"; problems=$((problems + 1)); }
  why="$(check_key_location)" && echo "  key location owned by $OWNER, not writable by $ACCOUNT" || bad "$why"
  grep -q '^restrict,command="/usr/local/bin/pictarel-release" ssh-ed25519 ' "$HOME_DIR/.ssh/authorized_keys" 2>/dev/null \
    && echo "  deploy key restricted to the release script" || bad "authorized_keys does not hold the restricted deploy key"
  cmp -s "$BIN" "$HERE/pictarel-release.sh" && echo "  release script identical to the repository" || bad "$BIN differs from the repository"
  [ -L "$ENABLED/pictarel.conf" ] && echo "  full virtual host enabled" || bad "sites-enabled/pictarel.conf is not enabled"
  [ ! -e "$ENABLED/pictarel-http.conf" ] || bad "the port 80 virtual host is still enabled"
  headers="$(curl -sS -o /dev/null -D - "https://$HOST/" 2>&1 || true)"
  for h in strict-transport-security content-security-policy x-content-type-options referrer-policy; do
    grep -qi "^$h:" <<< "$headers" && echo "  $h served" || bad "https://$HOST/ does not send $h"
  done
  [ "$problems" -eq 0 ] || die "verify: $problems problem(s)"
  echo "verify: OK"
}

step_remove() {
  need_root
  snapshot
  rm -f "$ENABLED/pictarel.conf" "$ENABLED/pictarel-http.conf"
  commit
  echo "remove: OK (Pictarel's virtual host is out of nginx; user, releases and certificate kept)"
}

case "$STEP" in
  preflight) step_preflight ;;
  user) step_user "$@" ;;
  http) step_http ;;
  cert) step_cert "$@" ;;
  https) step_https ;;
  verify) step_verify ;;
  remove) step_remove ;;
  *) usage ;;
esac
