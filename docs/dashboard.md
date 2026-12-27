---
layout: page
title: "Luanti Lab: Teacher dashboard"
permalink: /dashboard/
---

<!-- DRAFT NOTES (delete before publishing)
The picture was rendered 2026-12-26 from the real page with invented sample students and no real names. It is not a live screenshot.
Written by Claude from the code and one test run, 2026-12-26. Eric's words: none yet.
Tested: the state file, every command (including a blocked student being turned away at the door), the login, and the page's API, against a scratch 5.18.1 server with four simulated students.
Not tested: the page in a browser (Eric looks first), a real class, the paused-student hold with a real client (it reuses the /pause code), HTTPS.
Open: whether new students should start allowed or blocked (the default is allowed; set classroom_default_allowed = false to start every student blocked). Names are shown on this page and written to a file in the world folder. Eric approved that for a page behind his login. One shared password for now. -->

A narrow page for the teacher: who is online, which class and area they are in, how their connection is doing, a checkbox to pause or let each one play, and buttons for a whole class. It runs on its own port, so it works with the browser game, the desktop game, or both, and it needs no commands typed in Luanti.

![The dashboard pane: class buttons, team and flag controls, and one line per student with a team dot, name, computer number, the place they are in and icons for their plot and ocean plot](/assets/img/dashboard.png){: style="max-width: 20rem"}

*The dashboard at its real width, with sample students. You can [try it with pretend students]({{ '/demo/' | relative_url }}).*

## What it shows and does

- Every student online, with computer number and the place they are in (hub, creative, ocean, survival, pvp or museum, each in its own colour). The place turns yellow if they have not moved for a minute, red if their connection is slow, and reads paused if you paused them. Hover for the ping and the idle time. Students on the roster who are not online are listed under "Not online".
- - **Luanti time.** Every student on the roster has a checkbox, whether online or not. Ticked means they may use Luanti. Unticked means they are turned away at the door with a plain message ("Luanti time is not turned on for you right now. Ask your teacher."), and removed if they are online. The choice is saved with the world and survives a restart. This is how Luanti can be an award.
- One line per student. Class buttons choose which classes the list and the buttons use; several can be on at once, and All is the default.
- Three buttons, all limited to the chosen classes: Uncheck offline (turns Luanti time off for students who are not online), Uncheck all (off for everyone, and students online are removed, after a confirmation), and Check all. A filter shows everyone, only students online, or only students who are blocked.
- **Pause.** A separate hold for students who are online. Pause holds a student in place and stops them placing or digging, with a banner that says why. It is the same hold as `/pause`, and it ends when you resume or the server restarts. Pause online and Resume online do it for the chosen classes.
- **Clear password**, in the ... menu on each line, clears that student's password, after a confirmation. They are signed out if online, and choose a new password at their next sign-in. Their plots, builds and privileges stay. Until the student signs in again, anyone who types that name can claim it, so do it with the student standing in front of you.
- **Set password**, beside it, gives the student a password you choose, or **Make one up** suggests two short lowercase words. It works before their first sign-in too. The dashboard turns it into the scrambled form the game keeps before passing it on, so the password itself is not written to disk. Teachers and staff can't be cleared or set from here.
- Two small icons on each student with a computer number take you, the signed-in teacher, to their plot (pin) or their ocean plot (waves). This works only when you signed in through the game page, because it moves your own character.
- A **...** button on each line opens a second line with Pause or Go, Hub, Clear password and Set password for that student.
- **Worlds.** Open **Worlds** and untick creative, ocean, survival, PvP or museum to close it. Everyone inside goes back to the hub within a second, teachers too, and its gate is labelled CLOSED. Tick it to open it again. It is saved with the world. Closing PvP also ends any capture the flag game.
- **Survival and PvP, for one student.** In the ... menu on each line, set each of the two to **Play**, **Look only** or **Banned**. Banned keeps them out, and sends them to the hub if they are inside. Look only lets them in to walk around, but they can't dig, build, fight, use items, open chests, craft or pick things up there, and nothing can hurt them. (It takes away the `interact` privilege while they are in that place and gives it back when they leave.) A line under their name says which limit they have. Both work for students who are not online, and both are saved with the world.
- **Block counts.** Tick it to see how many blocks each student has placed in creative and in the ocean, to check a build assignment before letting them into survival or PvP. It counts blocks placed by hand that are still there, so placing and digging the same block adds nothing. The sea floor doesn't count, and neither does anything built before this was added. A block placed in a classmate's plot counts for the one who placed it.
- **Notes.** Students can write observations in the game. Open **Notes**, type a question and press **Ask**: students are told about it and answer by typing `/notes`, or you press **Open on their screens** and the notebook appears for everyone online in the chosen classes. Each student has one answer per question and can change it. **Show answers under names** reads them in the pane, and **Download all** saves every note as a spreadsheet file. With no question set, `/notes` is a free page. The notes are kept in `<world>/dashboard/notes.json`; they are students' schoolwork, so treat that file and the download as student records.
- **Class list.** Below the students. Add one student (a first and last name, so "Eric Brown" signs in as EricB) or paste a whole class, one a line, written either way: "Eric Brown 7" or "EricB 7". A student with no computer number gets a free one, which gives them a plot. **Delete** is in the ... menu on each student's line, and a button deletes a whole class after you choose it at the top. Deleting takes names off the list and signs those students out; their accounts and builds are kept. If there is no list, anyone can join; once it has a name, only listed students can, and deleting the last one leaves the list closed with just you on it.
- A box to send a line of chat to everyone. (Removing a student is Block.)

Teachers (anyone with the `server` privilege) are never blocked, paused, sent or kicked.

## How it works

A Luanti mod cannot open a port. The `classroom` mod (`dashboard.lua`) writes `<world>/dashboard/state.json` every two seconds and reads commands from `<world>/dashboard/commands.jsonl`. The dashboard program (`tools/dashboard/server.mjs`) serves the page, checks the teacher password, and passes commands along. It never touches the game connection, so the browser proxy is not involved.

The mod accepts only a fixed list of commands: allow and block (one student, or the chosen classes, or only those not online), pause and resume (one student or a class), hub, kick and say, clearing or setting a password, adding students to the class list and deleting them, visiting a plot, teams, team names and roles, the flag game, the notes question, opening and closing a place, and one student's limit in survival or PvP. The allow and block choices are saved in `<world>/dashboard/allowed.json`. A student with no saved choice gets `classroom_default_allowed` (true unless you set it to false in `minetest.conf`).

The program has to run on the same computer as the server, since it reads the world folder.

## Starting it

See [the dashboard on the Mac page]({{ '/mac/' | relative_url }}#the-teacher-dashboard). The [Docker image]({{ '/docker/' | relative_url }}#the-teacher-dashboard) starts it for you.

## Teams and capture the flag

Open **Teams, capture the flag** in the pane.

- **Teams.** There are ten colours. To make your own teams, tap a colour beside **Assign**, then tap students to put them on that team (tap again to take them off), and press **Done**. While a team is picked you can give it your own name. **Make teams** splits the students who are online in the chosen classes into teams at random, and **Clear teams** takes them all off. The dot on each student's line also steps through the teams. **By team**, in the filter box, sorts the list by team. A student's name tag takes their team's colour, and teams are kept across restarts (`<world>/dashboard/teams.json` and `team_settings.json`). Two classes can use the same colour; they are separate teams.
- **Team roles.** Four roles (Architect, Quartermaster, Timekeeper and Presenter; rename them as you like), each with switches for **Place**, **Break** and **Fly** in creative and ocean. Everything starts switched on. Give roles out by tapping them onto students, or **Deal to teams** to give them around each team at random, and **Rotate** to move everyone on by one. A student is told their role and what it can't do. A student with no role can do everything, and teachers are never limited.
- **Teammates can build in each other's plots.** Off unless you tick it. With it on, a student can place and dig in their own plot and in the plots of the others on their team, in creative and in the ocean.
- **Capture the flag.** Choose one class, then **Start flag game**. Each team that has students in the class gets a base in the class's PvP area, 60 blocks out from the middle, with its flag on a pole and a tall coloured beam above it. Team members are sent to their bases. Punch another team's flag to take it, and carry it to your own base while your own flag is home to score. Hitting a player on another team does no damage: it sends them back to their own base, and a flag they carried goes home. A carrier who dies or leaves also sends the flag home. First team to the goal wins, or **Stop** ends it. The scores show under the controls.
- Nothing costs a student health, and the game is kept in memory, so a server restart ends it and removes any flags left standing.

## In the game page: the side pane and the sound switch

Two options connect the dashboard to the browser game page (`luanti-wasm`'s `classroom.html`). How to start it with them is under [web players]({{ '/mac/' | relative_url }}#web-players).

- `--page-origin` is the origin of the game page. When you sign in to the game with a teacher account (a name marked `t` in `roster.txt`, or any account with the `server` privilege), the page signs you in to the dashboard with the same name and password, and opens it as a narrow pane on the right with the game shrunk to fit. You type nothing extra. The page asks the dashboard whether the name is a teacher's before it sends the password, so a student's password never goes to the dashboard. The dashboard checks the password against the world's account file the way the game does, and only reads that file. Without this option, nothing may frame the dashboard and the dashboard keeps its own password.
- **Sound off for everyone** is a checkbox on the dashboard. `--publish` writes a small file next to the game page every four seconds, and every browser client turns its sound off while the box is ticked. The page enforces it, so it does not reach the desktop game, and a student who knows how could get around it in their own browser. If the dashboard stops, the file goes stale and sound returns.

- **Names at sign-in.** On the web sign-in page, capitals, spaces and periods in a name don't matter: `maria c` signs in as `MariaC`, spelled the way `roster.txt` has it. The page asks the dashboard for that spelling, so the dashboard has to be running and reachable from the student's browser. Without it, spaces and periods are still removed, and a student who gets the capitals wrong is told the right spelling and finds it filled in. If two names on the roster differ only in capitals, nothing is guessed.

A teacher's game password signs in there too, so you don't have to remember a second one. Five wrong passwords in a minute lock that address out for a minute, and a sign-in lasts twelve hours.

## What is stored

The state file holds student names and where they are. It lives in the world folder, which is not in the repository. Nothing is written to the server log by the dashboard except the kind of command that ran (for example `dashboard: pause ok`), never a name.
