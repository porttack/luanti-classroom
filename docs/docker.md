---
layout: page
title: "Luanti Lab: The Hub World in Docker"
permalink: /docker/
---

<!-- DRAFT NOTES (delete before publishing)
Written by Claude, 2026-12-26 and 27. None of the words are Eric's.
The Class list section and the dashboard at /dashboard/ were added on 2026-12-27, also by Claude.
Tested with Docker Desktop on an Apple Silicon Mac: the build; a first start with a class list; headless Chrome joining as a
student name and as teacher; the teacher pane with the class list; a dashboard message arriving in the game; the proxy and
dashboard restarting on their own; stop and restart; WEB=0 and DASHBOARD=0; a data folder made by the earlier server-only image.
The Intel (amd64) image built and started under emulation and its page and dashboard answered; its floors were not built to the end.
Eric connected to the Apple Silicon image and said it works.
KNOWN: a stop during the first start's floor building hangs until Docker kills it (after a minute). The next start finishes the job.
NOT tested: a real browser with its certificate warnings; the Luanti app joining the finished image; a second computer on a
network; Chromebooks; a Linux host (including the chown step); Windows; a school's certificate; the start-over and backup steps;
a class's load. The "half a minute" after a reload comes from one test, where the server dropped the closed browser after about 30 seconds.
Not checked: Docker Desktop probably shows every outside connection as one address. If so, five wrong dashboard passwords from
anyone would lock everyone out for a minute on a Mac.
No image is published to a registry, so each server builds it.
The download sizes were measured in headless Chrome at the server, with a self-signed certificate. The effect of a trusted
certificate is expected, not tested. The licence notices were put together by Claude from the licence files; no lawyer has read them. -->

The whole classroom in one Docker container, for a server that runs Docker: Luanti 5.18.1, the VoxeLibre game, the [classroom mod]({{ '/classroom-mod/' | relative_url }}), the [hub world]({{ '/hub-world/' | relative_url }}), a game that runs in the browser, and the [teacher dashboard]({{ '/dashboard/' | relative_url }}). Students can use the Luanti app, a browser, or both at once. On a Mac of your own, the [Mac script]({{ '/mac/' | relative_url }}) needs no Docker.

## Start it

You need git and Docker with Compose.

```
git clone https://github.com/porttack/luanti-classroom.git
cd luanti-classroom/docker
mkdir data
```

On Linux, give the folder to the account the server runs as: `sudo chown 30000:30000 data`.

Put your class list in `data/class.txt`, one student per line: first name, last name or last initial, then the computer number, like `Eric Brown 7`. With a list, only those students can join. You can also leave this out and add students later in the dashboard, but until there is a list, anyone who can reach the server can join.

```
docker compose up -d --build
docker compose logs -f
```

The first build compiles the browser game and the proxy, so it takes about 20 minutes on my Mac and needs about 8 GB of free disk space. After that it is quick. The first start builds the hub and the floors. Wait for `all areas are built`, which takes about a minute on my Mac, and don't stop or restart the server before you see it. Press Control-C to stop watching; the server keeps running.

| Address | For |
|---|---|
| the server's address, port `30000`, in the Luanti app | app players |
| `https://SERVER:30000/` | web players |
| `https://SERVER:30000/dashboard/` | the teacher dashboard |

`SERVER` is the server's name or IP address. Open port 30000 (both UDP and TCP) in its firewall.

- **Other ports:** `PORT` for app players (30000), `WEB_PORT` for web players and the dashboard (30000)
- **Name the server in the certificate:** `CLASSROOM_HOST=192.168.1.20`, set before the first start
- **Dashboard password:** `DASHBOARD_PASSWORD`, if you want one besides the teacher's
- **Turn parts off:** `WEB=0` for no web players, `DASHBOARD=0` for no dashboard. With `WEB=0` the dashboard is at `https://SERVER:30067/`; open that port too, or change it with `DASHBOARD_PORT`.
- **Time zone:** the default is `America/Los_Angeles`. Set `TZ` for yours.
- **Music:** the game's background music and jukebox discs are left out to keep the image small. `MUSIC=1 docker compose up -d --build` puts them in. Background music is also switched off in the settings, so to hear it, set `mcl_game_music = true` in `data/minetest.conf` and restart.

To keep a setting, put it in a file named `.env` beside `compose.yaml`, one per line, like `WEB_PORT=8443`.

## Join first, as teacher

In the Luanti app choose Join Game, enter the server's address and port 30000, use the name `teacher` and pick a password. Or open `https://SERVER:30000/` in a browser, choose **First time? Choose a password**, and sign in as `teacher`. That account gets every privilege. Do this before any student joins, because whoever takes the name `teacher` first owns the server.

That password is also the dashboard's. To add another teacher, type `/roster add MrSmith t` in the game, then have them join as `MrSmith` and choose a password. They get every privilege too.

## The roster

In the dashboard, open **Class list**, below the students. Choose the class, then type one name and press **Add**, or paste a whole list, one student a line, written like `Eric Brown 7` or `EricB 7`, and press **Add these students**. A student with no computer number gets a free one. To delete one student, press the **...** button on their line, then **Delete**. To delete a whole class, choose it at the top of the dashboard, then use the button under Class list. Deleting takes names off the list; accounts and everything built are kept.

You can also load a file. Put it in `data`, then:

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
| `tls/` | the certificate for the web page and the dashboard |
| `dashboard/` | the dashboard's settings |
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

When you sign in to the web game as `teacher`, the dashboard opens beside the game. The first time, it takes a few seconds, while the game makes your account. It is also at `https://SERVER:30000/dashboard/`, with your `teacher` password from the game. To give the dashboard a second password of its own, set `DASHBOARD_PASSWORD` and run `docker compose up -d`.

It shares the web page's address, so anyone who can open the game page can reach its sign-in. Five wrong passwords lock that computer out for a minute.

## Web players

Students open `https://SERVER:30000/` and sign in with their name and password. The server makes its own certificate on the first start, so each browser warns once: choose Advanced, then continue to the site. If your school has a certificate for the server, put it in `data/tls` as `cert.pem` and `key.pem` and restart.

With the server's own certificate, the browser downloads the page, about 25 MB, at every visit. The game's textures and sounds, about 18 MB, are kept after the first. A certificate that browsers trust should let them keep the page too.

After closing or reloading the page, wait half a minute before signing in again. Until then the server thinks you are still connected.

The server sees every web player as coming from the same address, so the alert for a name arriving from a new address cannot tell web players apart.

## Test it as a student

The [checklist on the Mac page]({{ '/mac/' | relative_url }}#test-it-as-a-student) works here too.

## Licences

The image holds other people's work under several open-source licences, and the licence texts are inside it. [What is in the image](https://github.com/porttack/luanti-classroom/blob/main/docker/THIRD-PARTY.md) lists the parts and where their source is.

## Client versions

The server is Luanti 5.18.1. It does not insist on a matching version, so a 5.15 client can still join.
