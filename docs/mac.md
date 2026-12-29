---
layout: page
title: "Luanti Lab: Run It on a Mac"
permalink: /mac/
---

<!-- DRAFT NOTES (delete before publishing)
Collected by Claude on 2026-12-26 from the hub world, dashboard and commands pages. Most sentences are moved from those pages.
New: the address and check commands, the background-server notes, the update and back-up steps, and the web players section.
The menu bar section is Claude's, added 2026-12-28. Built and tried only on Eric's Mac.
NOT tested: the back-up and update steps as written here, a second Mac joining, and setting up web players on another machine. -->

The [hub world]({{ '/hub-world/' | relative_url }}) on your own Mac, with no Docker. The Luanti app you already have is the server. Everything here is typed in Terminal on that Mac. To use Docker instead, see [Run it in Docker]({{ '/docker/' | relative_url }}).

## Start it

```
mkdir -p ~/luanti-hub && cd ~/luanti-hub
curl -fsSL -o hub-local.sh https://luanti-classroom.porttack.com/mod/hub-local.sh
bash hub-local.sh
```

The first time it downloads what it needs (the Luanti app if you don't have one, and the VoxeLibre game, checked against a known checksum), builds the world, and starts the server in that Terminal window. It takes a minute or two, and the hub, the museum and the creative floor are built on the first start. Everything lives in the folder `~/luanti-hub`, and your normal Luanti data isn't touched. Press Control-C, or close the window, to stop it.

- **A different port:** `PORT=30001 bash hub-local.sh`. The default is 30000.
- **A class list for the roster:** put `class.txt` in the folder you run it from, one student per line, like `Eric Brown 7`. The script builds the roster, so only your students can join, and the computer number decides each plot. Without one, anyone who can reach the server can join.
- **A text console:** `TERMINAL=1 bash hub-local.sh`. That console isn't tested here.

## Join first, as teacher

1. Open the Luanti app. Go to Join Game, enter `localhost` and the port (or the Mac's network address, from other computers), and the name `teacher`. Choose a password. Do this before any student joins, because whoever takes the name `teacher` first owns the server.
2. That account gets every privilege. To add another teacher, type `/roster add MrSmith t` in the game, then have them join as `MrSmith` and choose a password.

`ipconfig getifaddr en0` prints the address students type. If macOS asks whether to accept incoming connections, click Allow.

## The roster

Only names on the roster can join (`~/luanti-hub/world/roster.txt`). Put `class.txt` in `~/luanti-hub` before you start, or add students later under **Class list** in the [dashboard]({{ '/dashboard/' | relative_url }}). The script builds the roster from the file again only when the file has changed, so students you add or delete in the dashboard stay that way. Rebuilding replaces the whole roster, and keeps the old one as `roster.txt.bak`.

To add another class later, one student per line like `Eric Brown 7`:

```
cd ~/luanti-hub
curl -fsSL -o make-roster.sh https://luanti-classroom.porttack.com/mod/make-roster.sh
CLASSNUM=3 ADD=1 bash make-roster.sh period3.txt data ~/luanti-hub/world
```

`CLASSNUM=3` puts everyone in class 3. `ADD=1` keeps the names already on the roster, so you can load one class at a time. The old roster is saved as `roster.txt.bak`. What the classes do is on the [hub world page]({{ '/hub-world/' | relative_url }}#adding-students-and-classes).

## Settings and files

| | |
|---|---|
| `~/luanti-hub/minetest.conf` | the settings. Restart the server after you change one |
| `~/luanti-hub/world/` | the world, the accounts and the roster |
| `~/luanti-hub/server.log` | the server's log |

The script sets `classroom_max_computer = 100`, which makes room for 100 plots. All the settings are listed on the [classroom mod page]({{ '/classroom-mod/' | relative_url }}#settings).

To make the survival and PvP map ahead of time without being in the game, add `classroom_pregen_on_start = true` to `minetest.conf`, start the server, and take the line out again afterward.

## Keep it running

- **Keep the Mac awake** while it runs, or the server stops: `caffeinate -i bash hub-local.sh`.
- **In the background:** `bash hub-local.sh autostart` starts the server when you log in and restarts it if it stops. `bash hub-local.sh stop-autostart` turns that off.
- **Restart it** while it runs in the background: `launchctl kickstart -k gui/$(id -u)/com.porttack.buildlab`. This disconnects everyone.
- **A closed lid** still puts the Mac to sleep. Use `sudo pmset -a disablesleep 1`, or clamshell mode.
- **Check it:** `tail -20 ~/luanti-hub/server.log`

## A switch in the menu bar

With the server running in the background (`autostart`, above), a **Lab** item in the menu bar turns it off and on. ● means on, ○ means off. Off stays off after a restart, and it asks first if anyone is playing. It needs Apple's command line tools (`xcode-select --install`).

```
mkdir -p ~/luanti-hub/menubar && cd ~/luanti-hub/menubar
curl -fsSL -O https://luanti-classroom.porttack.com/mod/menubar/main.swift -O https://luanti-classroom.porttack.com/mod/menubar/build.sh
bash build.sh
```

To remove it: `launchctl bootout gui/$(id -u)/com.porttack.luantilab.menu`, then delete `~/Library/LaunchAgents/com.porttack.luantilab.menu.plist` and `~/Applications/Luanti Lab.app`.

## Update

After a change on this site, get the latest files and run the script again. Your world and settings are kept. It disconnects everyone, so do it outside class.

```
cd ~/luanti-hub
curl -fsSL -o hub-local.sh https://luanti-classroom.porttack.com/mod/hub-local.sh
bash hub-local.sh autostart
```

If you run it in a window instead, press Control-C there first, then end with `bash hub-local.sh`. If the hub layout changed, it rebuilds the hub by itself.

## Back up and start over

To back up, stop the server first. In a window, press Control-C there and skip the first and last lines.

```
cd ~/luanti-hub
bash hub-local.sh stop-autostart
tar czf ~/luanti-hub-backup-$(date +%F).tgz world minetest.conf
bash hub-local.sh autostart
```

To start over with an empty world:

```
cd ~/luanti-hub
bash hub-local.sh stop-autostart
bash hub-local.sh reset
```

`reset` saves a backup in your home folder, wipes the world and the settings, and sets it up again in that window. Keep `class.txt` in the folder, or the new world has no roster.

## The teacher dashboard

The [dashboard]({{ '/dashboard/' | relative_url }}) runs on the same Mac as the server. It needs [Node](https://nodejs.org/) and a copy of the repository:

```
git clone https://github.com/porttack/luanti-classroom.git
cd luanti-classroom/tools/dashboard
node server.mjs --set-password
node server.mjs --world ~/luanti-hub/world
```

The password is chosen once and stored as a salted hash in `~/.config/luanti-dashboard.json`, outside every repository. It listens on `127.0.0.1:30067`. Open `http://127.0.0.1:30067/` in a narrow window beside the game. `--port` changes the port.

Any other `--host` exposes the login page to that network, so give it `--cert` and `--key` and use `https`. Keep student devices off that network or firewalled from the port. Five wrong passwords in a minute lock that address out for a minute, and a sign-in lasts twelve hours.

## Web players

Web players reach the same world as players in the app, and both can be on at once. It takes two more pieces from my forks: the browser game ([luanti-wasm](https://github.com/porttack/luanti-wasm/tree/classroom), `classroom` branch) and a proxy ([lwproxy](https://github.com/porttack/lwproxy/tree/classroom), `classroom` branch) that passes web players to the server.

From any computer but the server itself, the browser game needs `https` with a certificate that computer trusts. Mine only reaches the server Mac so far, and no class has used it. Step-by-step setup isn't written yet.

To show the dashboard beside the game page, and to let it switch sound off, start the dashboard with the game page's address:

```
node server.mjs --world ~/luanti-hub/world --cert ... --key ... \
    --page-origin https://127.0.0.1:30000 --publish ~/src/luanti-wasm/www
```

## Test it as a student

Staff aren't limited, so to see the building and item rules you need a non-staff account. The easiest is a second Luanti window on the same Mac with its own settings, so it doesn't disturb your teacher window:

```
mkdir -p ~/luanti-hub/testclient
HOME=~/luanti-hub/testclient ~/Applications/luanti.app/Contents/MacOS/luanti
```

(Use the path to your Luanti app if it isn't in `~/Applications`.) A second Luanti opens. Join as a name that isn't `teacher`, such as `TestS`. If you made a roster, the server will refuse the name until you add it, so in your teacher window type `/roster add TestS 1`.

Then walk the student through this list:

1. **Hub.** You start on the platform, in creative mode. You can fly. You can't place or break anything. Try a sword or a potion: it says "That item is not allowed here." Look for the five text labels.
2. **Creative portal.** You land on the grass floor, in the middle of your plot. You can place building blocks in your plot only, and not outside it.
   **Ocean portal.** You land on the sea floor under water, in the middle of your plot. Place some blocks. They replace the water. You can swim up to the surface, and you can't drown.
3. **`/hub`, then the survival portal.** You land on land somewhere in the survival area, after a moment while the map is made. You're in survival mode: no flying, an empty inventory, and the creative items are not with you.
4. Dig and place something. Check that a sword and food work. Spawn eggs and TNT shouldn't.
5. **`/hub` again.** Your creative inventory is back, and the survival things are gone.
6. **The PvP portal.** Same as survival, with a separate inventory. With a second student account in this area, you should be able to hurt each other. In the survival area you shouldn't.
7. **The museum portal.** You can look and fly, and nothing can be changed. After you've copied a plot in with `/museum add`, its exhibit and label are there.
8. Fly or walk out of an area's edge. You should be sent back to the hub.
