#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Eric Brown
# Set up the hub world on the first start, then run the game server, the proxy that
# lets web players in, and the teacher dashboard.
set -e
data=/var/lib/minetest
share=/usr/local/share/classroom
world=$data/world
conf=$data/minetest.conf
tls=$data/tls

web=${WEB:-1}
dashboard=${DASHBOARD:-1}
# With web players, the dashboard is part of the web page's address, /dashboard/, so there
# is one certificate warning. Without them it has a port and a certificate of its own.
# the ports as the outside world sees them ("127.0.0.1:30000" counts as 30000)
web_port=${WEB_PORT:-30000}; web_port=${web_port##*:}
dash_port=${DASHBOARD_PORT:-30067}; dash_port=${dash_port##*:}

if ! touch "$data/.write-test" 2>/dev/null; then
  echo "The server cannot write to its data folder. On Linux: sudo chown -R 30000:30000 data"
  exit 1
fi
rm -f "$data/.write-test"

# Both are written once and then left alone, so your changes stay.
[ -f "$conf" ] || cp "$share/minetest.conf" "$conf"
# Luanti's metrics page takes TCP 30000 (this computer only) unless told otherwise, and
# the web proxy needs that port. Added if missing, so an older data folder works too.
grep -q '^[[:space:]]*prometheus_listener_address' "$conf" \
  || printf '\nprometheus_listener_address = 127.0.0.1:30009\n' >> "$conf"
mkdir -p "$world"
[ -f "$world/world.mt" ] || cp "$share/world.mt" "$world/world.mt"

if [ ! -f "$world/roster.txt" ]; then
  if [ -f "$data/class.txt" ]; then
    # Do not start open to everyone when there is a class list that did not work.
    make-roster || { echo "The roster was not made. Fix class.txt and start again."; exit 1; }
  else
    echo "No class.txt in the data folder, so there is no roster: anyone who can reach this server can join."
  fi
fi

# The name that owns the server: whoever joins with it first. The dashboard treats it as a
# teacher and takes its game password.
owner=$(sed -n 's/^[[:space:]]*name[[:space:]]*=[[:space:]]*\([A-Za-z0-9_-]*\)[[:space:]]*$/\1/p' "$conf" | tail -1)
[ -f "$world/auth.sqlite" ] || [ -z "$owner" ] \
  || echo "Before students do, join as $owner and choose a password. Whoever takes that name first owns the server."

# A browser only runs the game on a secure page, so make a certificate the first time.
# Replace tls/cert.pem and tls/key.pem with your own if you have them.
if [ "$web" = 1 ] || [ "$dashboard" = 1 ]; then
  if [ ! -f "$tls/cert.pem" ]; then
    mkdir -p "$tls"
    names="DNS:localhost,IP:127.0.0.1"
    case "${CLASSROOM_HOST:-}" in
      '') ;;
      *[!0-9.]*) names="$names,DNS:$CLASSROOM_HOST" ;;
      *) names="$names,IP:$CLASSROOM_HOST" ;;
    esac
    openssl req -x509 -newkey rsa:2048 -nodes -days 825 -subj "/CN=Luanti Classroom" \
      -addext "subjectAltName=$names" -keyout "$tls/key.pem" -out "$tls/cert.pem" 2>/dev/null \
      || { echo "Could not make a certificate. Check CLASSROOM_HOST."; exit 1; }
    chmod 600 "$tls/key.pem"
  fi
fi

# Run a helper beside the game server, and start it again if it stops. The helpers
# never take the game down with them.
keep_running() {
  what=$1
  shift
  ( while :; do "$@" || true; echo "The $what stopped. Starting it again in 5 seconds."; sleep 5; done ) &
}

if [ "$web" = 1 ]; then
  pane="''"
  [ "$dashboard" = 1 ] && pane="'https://' + location.host + '/dashboard/'"
  cat > "$share/web/classroom-config.js" <<CONFIG
// Written at each start by the server. The page and the proxy share one address.
window.CLASSROOM = {
    title: 'Luanti Lab',
    proxy: 'wss://' + location.host + '/',
    proxywt: '',
    proxyip: '127.0.0.2',
    address: '127.0.0.2',
    port: 30000,
    dashboard: $pane,
    credits: 'credits.txt',
};
CONFIG
  cat > /tmp/lwproxy.toml <<CONFIG
site_dir = "$share/web"
site_index = "classroom.html"

[[serve]]
protocol = "wss"
bind_address = "0.0.0.0:30000"
tls_cert = "$tls/cert.pem"
tls_key = "$tls/key.pem"

[http_proxy]
allowed_hosts = []

# the one server web players can reach: this one
[[upstream]]
port = 30000
target = "127.0.0.1:30000"
local_acks = true
CONFIG
  [ "$dashboard" = 1 ] && cat >> /tmp/lwproxy.toml <<CONFIG

[forward]
prefix = "/dashboard/"
target = "127.0.0.1:30067"
CONFIG
fi

if [ "$dashboard" = 1 ]; then
  # A password of the dashboard's own is optional: it takes the teacher's game password.
  dash_config=$data/dashboard/config.json
  mkdir -p "$data/dashboard"
  if [ -n "${DASHBOARD_PASSWORD:-}" ]; then
    if [ ${#DASHBOARD_PASSWORD} -lt 8 ]; then
      echo "DASHBOARD_PASSWORD needs 8 or more characters."
      exit 1
    fi
    OUT=$dash_config node --input-type=module -e "
      import fs from 'node:fs';
      import { hashPassword } from '$share/dashboard/auth.mjs';
      fs.writeFileSync(process.env.OUT, JSON.stringify({ password: hashPassword(process.env.DASHBOARD_PASSWORD) }), { mode: 0o600 });
    "
  fi
fi
unset DASHBOARD_PASSWORD

luantiserver --world "$world" --config "$conf" --gameid mineclone2 --port 30000 --logfile "$data/server.log" "$@" &
server=$!
# pass a stop on to the game server, which saves the world before it exits
trap 'kill -TERM $server 2>/dev/null' TERM INT

if [ "$web" = 1 ]; then
  # it logs two lines for every check a web page makes, so keep it to warnings
  keep_running "web proxy" env RUST_LOG="${RUST_LOG:-warn}" lwproxy --config /tmp/lwproxy.toml
  echo "Web players: https://<this computer>:$web_port/"
fi
if [ "$dashboard" = 1 ]; then
  set -- --world "$world" --port 30067 --config "$dash_config" --owner "$owner"
  if [ "$web" = 1 ]; then
    set -- "$@" --host 127.0.0.1 --under /dashboard/ --page-port "$web_port" --publish "$share/web"
    address="https://<this computer>:$web_port/dashboard/"
  else
    set -- "$@" --host 0.0.0.0 --cert "$tls/cert.pem" --key "$tls/key.pem"
    address="https://<this computer>:$dash_port/"
  fi
  keep_running "dashboard" node "$share/dashboard/server.mjs" "$@"
  echo "Teacher dashboard: $address"
fi

status=0
wait $server || status=$?
# a signal ends the first wait early: wait again while the server is still saving
while kill -0 $server 2>/dev/null; do
  status=0
  wait $server || status=$?
done
exit $status
