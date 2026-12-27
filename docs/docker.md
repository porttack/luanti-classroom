---
layout: page
title: "Build Lab: The Hub World in Docker"
permalink: /docker/
---

<!-- DRAFT NOTES (delete before publishing)
Written by Claude on 2026-12-26. None of the words are Eric's.
Tested with Docker Desktop on an Apple Silicon Mac: the build, a first start from compose.yaml, a stop and restart,
make-roster, and checks of the plots and a museum copy with a scratch test mod. The Intel (amd64) image built and
started under emulation.
NOT tested: joining from a real client, a Linux host (including the chown step), Windows, a school server, or a class's
load. The dashboard and browser play are not in the image. No image is published to a registry, so each server builds it. -->

The [hub world]({{ '/hub-world/' | relative_url }}) as a Docker container, for a server that runs Docker: Luanti 5.18.1, the VoxeLibre game and the classroom mod. It has the same settings as the Mac script. On a Mac of your own, the [script on the hub page]({{ '/hub-world/' | relative_url }}) is simpler and needs no Docker.

The teacher dashboard and browser play are not in it yet.

## Start it

You need git and Docker with Compose.

```
git clone https://github.com/porttack/luanti-classroom.git
cd luanti-classroom/docker
mkdir data
```

On Linux, give the folder to the account the server runs as: `sudo chown 30000:30000 data`.

Put your class list in `data/class.txt`, one student per line: first name, last name or last initial, then the computer number, like `Eric Brown 7`. With a list, only those students can join. Without one, anyone who can reach the server can join.

```
docker compose up -d --build
docker compose logs -f
```

The first start builds the hub and the floors. Wait for `all areas are built`, which takes about a minute on my Mac. Press Control-C to stop watching; the server keeps running.

## Join first, as teacher

In the Luanti app choose Join Game, enter the server's address and port 30000, use the name `teacher` and pick a password. Then type `/grantme all`. Do this before any student joins, because whoever takes the name `teacher` first owns the server.

## What is in the data folder

| | |
|---|---|
| `class.txt` | your class list |
| `minetest.conf` | the settings. Restart after a change: `docker compose restart` |
| `world/` | the world, the accounts and the roster |
| `server.log` | the server's log |

The folder holds student names and password hashes. Keep it private.

## Add a class later

Put the new list in `data`, then:

```
docker compose exec -e ADD=1 -e CLASSNUM=3 hub make-roster period3.txt
```

Then type `/roster reload` in the game. `ADD=1` keeps the names already there, and `CLASSNUM=3` gives that class its own survival and PvP worlds.

## Back up, update, stop

Restarting disconnects everyone, so do these outside class.

```
# back up
docker compose stop
tar czf ~/classroom-backup-$(date +%F).tgz data
docker compose start

# update to the latest mod. Your world and settings are kept.
git pull
docker compose up -d --build

# stop. The data folder stays.
docker compose down
```

## Options

- **Another port:** `PORT=30001 docker compose up -d`
- **Time zone:** the default is `America/Los_Angeles`. Set `TZ` for yours.
- **Music:** the game's background music and jukebox discs are left out to keep the image small. `MUSIC=1 docker compose up -d --build` puts them in.

To keep a setting, put it in a file named `.env` beside `compose.yaml`, one per line, like `PORT=30001`.

## Client versions

The server is Luanti 5.18.1. It does not insist on a matching version, so a 5.15 client can still join.
