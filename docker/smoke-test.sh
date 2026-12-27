#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Eric Brown
# Start an image with an empty world, check that it builds the floors, serves the game
# page and the dashboard, and stops cleanly. The publishing workflow runs this.
#
#   sh docker/smoke-test.sh luanti-classroom [web-port dashboard-port]
set -eu
image=${1:?usage: smoke-test.sh IMAGE [web-port dashboard-port]}
web=${2:-30000}
dash=${3:-30067}
name=classroom-smoke-$$

docker run -d --name "$name" -p "127.0.0.1:$web:30000/tcp" -p "127.0.0.1:$dash:30067/tcp" "$image" >/dev/null
# -v also removes the throwaway world
trap 'docker rm -f -v "$name" >/dev/null 2>&1 || true' EXIT

fail() {
  echo "FAILED: $1"
  docker logs "$name" 2>&1 | grep -v "Dashboard password" | tail -40
  exit 1
}

i=0
until docker logs "$name" 2>&1 | grep -q "all areas are built"; do
  i=$((i + 1))
  [ "$i" -lt 120 ] || fail "the floors were not built in 10 minutes"
  sleep 5
done
echo "floors built"

for url in "https://127.0.0.1:$web/" "https://127.0.0.1:$web/credits.txt" "https://127.0.0.1:$dash/"; do
  curl -kfsS -m 30 -o /dev/null "$url" || fail "no answer from $url"
  echo "answers: $url"
done

docker stop -t 60 "$name" >/dev/null
code=$(docker inspect -f '{{.State.ExitCode}}' "$name")
[ "$code" = 0 ] || fail "stopped with exit code $code"
echo "stopped cleanly"
