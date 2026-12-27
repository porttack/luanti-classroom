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
NOT tested: the start-over steps, joining from a real client, a Linux host (including the chown step), Windows, a school server, or a class's
load. The dashboard and browser play are not in the image. No image is published to a registry, so each server builds it. -->

The [hub world]({{ '/hub-world/' | relative_url }}) as a Docker container, for a server that runs Docker: Luanti 5.18.1, the VoxeLibre game and the classroom mod. It has the same settings as the Mac script. On a Mac of your own, the [Mac script]({{ '/mac/' | relative_url }}) is simpler and needs no Docker.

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

- **Another port:** `PORT=30001 docker compose up -d`
- **Time zone:** the default is `America/Los_Angeles`. Set `TZ` for yours.
- **Music:** the game's background music and jukebox discs are left out to keep the image small. `MUSIC=1 docker compose up -d --build` puts them in. Background music is also switched off in the settings, so to hear it, set `mcl_game_music = true` in `data/minetest.conf` and restart.

To keep a setting, put it in a file named `.env` beside `compose.yaml`, one per line, like `PORT=30001`.

## Join first, as teacher

In the Luanti app choose Join Game, enter the server's address and port 30000, use the name `teacher` and pick a password. Then type `/grantme all`. Do this before any student joins, because whoever takes the name `teacher` first owns the server.

## The roster

Your first list is `data/class.txt`, above. To add another class later, put its list in `data`, then:

```
docker compose exec -e ADD=1 -e CLASSNUM=3 hub make-roster period3.txt
```

Then type `/roster reload` in the game. `ADD=1` keeps the names already there, and `CLASSNUM=3` gives that class its own survival and PvP worlds.

## Settings and files

| | |
|---|---|
| `class.txt` | your class list |
| `minetest.conf` | the settings. Restart after a change: `docker compose restart` |
| `world/` | the world, the accounts and the roster |
| `server.log` | the server's log |

The folder holds student names and password hashes. Keep it private.

All the settings are listed on the [classroom mod page]({{ '/classroom-mod/' | relative_url }}#settings).

## Keep it running

The server comes back by itself after a crash or a restart of the computer, as long as Docker starts.

- **Check it:** `docker compose ps` and `docker compose logs --tail 20`
- **Restart it,** which disconnects everyone: `docker compose restart`
- **Stop it:** `docker compose down`. The data folder stays.

## Update

Your world and settings are kept. It disconnects everyone, so do it outside class.

```
git pull
docker compose up -d --build
```

## Back up and start over

To back up:

```
docker compose stop
tar czf ~/classroom-backup-$(date +%F).tgz data
docker compose start
```

To start over with an empty world, keeping the old one and your class list:

```
docker compose down
old=data-old-$(date +%F)
mv data $old && mkdir data && cp $old/class.txt data/
docker compose up -d
```

On Linux, run the `chown` line above on the new `data` folder before the last command.

## The teacher dashboard

Not in the Docker image yet.

## Web players

Not in the Docker image yet. Players use the Luanti app.

## Test it as a student

The [checklist on the Mac page]({{ '/mac/' | relative_url }}#test-it-as-a-student) works here too.

## Client versions

The server is Luanti 5.18.1. It does not insist on a matching version, so a 5.15 client can still join.
