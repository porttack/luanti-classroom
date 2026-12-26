---
layout: page
title: "Build Lab: Teacher dashboard"
permalink: /dashboard/
---

<!-- DRAFT NOTES (delete before publishing)
Written by Claude from the code and one test run, 2026-12-26. Eric's words: none yet.
Tested: the state file, every command, the login, and the page's API, against a scratch 5.18.1 server with four simulated students.
Not tested: the page in a browser (Eric looks first), a real class, the paused-student hold with a real client (it reuses the /pause code), HTTPS.
Open: names are shown on this page and written to a file in the world folder. Eric approved that for a page behind his login. One shared password for now. -->

A narrow page for the teacher: who is online, which class and area they are in, how their connection is doing, a checkbox to pause or let each one play, and buttons for a whole class. It runs on its own port, so it works with the browser game, the desktop game, or both, and it needs no commands typed in Luanti.

## What it shows and does

- Every student online, with computer number, area (hub, creative, survival and so on), ping and how long since they moved. Students on the roster who are not online are listed under "Not online".
- A class chooser. Class numbers come from the roster (`c1`, `c2` and so on).
- A checkbox for each student. Ticked means playing. Unticked pauses that student: they are held in place and cannot place or dig blocks, and a banner tells them why. This is the same hold as `/pause`.
- Pause class and Resume class for the chosen class, or for all classes.
- Hub and Kick buttons for one student, and a box to send a line of chat to everyone.

Teachers (anyone with the `server` privilege) are never paused, sent or kicked.

## How it works

A Luanti mod cannot open a port. The `classroom` mod (`dashboard.lua`) writes `<world>/dashboard/state.json` every two seconds and reads commands from `<world>/dashboard/commands.jsonl`. The dashboard program (`tools/dashboard/server.mjs`) serves the page, checks the teacher password, and passes commands along. It never touches the game connection, so the browser proxy is not involved.

The mod accepts only a fixed list of commands: pause and resume (one student or a class), hub, kick and say. Paused students stay paused until resumed or until the server restarts.

The program has to run on the same computer as the server, since it reads the world folder.

## Starting it

Choose the teacher password once. It is stored as a salted hash in `~/.config/luanti-dashboard.json`, outside every repository:

    cd tools/dashboard
    node server.mjs --set-password

Then run it:

    node server.mjs --world ~/luanti-hub/world

It listens on `127.0.0.1:30067`. Open `http://127.0.0.1:30067/` in a narrow window beside the game. `--port` changes the port.

Any other `--host` exposes the login page to that network, so give it `--cert` and `--key` and use `https`. Keep student devices off that network or firewalled from the port. Five wrong passwords in a minute lock that address out for a minute, and a sign-in lasts twelve hours.

## What is stored

The state file holds student names and where they are. It lives in the world folder, which is not in the repository. Nothing is written to the server log by the dashboard except the kind of command that ran (for example `dashboard: pause ok`), never a name.
