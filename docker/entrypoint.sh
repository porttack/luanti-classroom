#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Eric Brown
# Set up the hub world on the first start, then run the server.
set -e
data=/var/lib/minetest
share=/usr/local/share/classroom
world=$data/world
conf=$data/minetest.conf

if ! touch "$data/.write-test" 2>/dev/null; then
  echo "The server cannot write to its data folder. On Linux: sudo chown -R 30000:30000 data"
  exit 1
fi
rm -f "$data/.write-test"

# Both are written once and then left alone, so your changes stay.
[ -f "$conf" ] || cp "$share/minetest.conf" "$conf"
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

exec luantiserver --world "$world" --config "$conf" --gameid mineclone2 --port 30000 --logfile "$data/server.log" "$@"
