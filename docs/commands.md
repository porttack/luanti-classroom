---
layout: page
title: "Luanti Lab: Commands in the Game"
permalink: /commands/
---

<!-- DRAFT NOTES (delete before publishing)
Rewritten by Claude on 2026-12-26 to hold only what is typed in the game. Most descriptions come from the classroom mod and hub world pages;
the lines for the game's own commands are new. Terminal commands for the older setup moved to the server setup page. -->

Everything here is typed in the game chat: press `T`, type, press Enter. Students can use the first list. The rest are for staff, meaning any account with the `server` privilege. Terminal commands are on the pages for [a Mac]({{ '/mac/' | relative_url }}) and [Docker]({{ '/docker/' | relative_url }}).

## Teachers

The server owner gets every privilege on first joining, so there is nothing to type. To add another teacher, type `/roster add MrSmith t`, then have them join as `MrSmith` and choose a password.

## For students

| Command | What it does |
|---|---|
| `/spot` | Go to your plot. |
| `/visit NAME` | Go and look at a classmate's plot. |
| `/invite NAME` | Let a classmate build in your plot. |
| `/uninvite NAME` | Take that back. |
| `/hub` | Go back to the hub. |
| `/notes` | Write or change your answer to the question the teacher asked. |

## Run the class

| Command | What it does |
|---|---|
| `/freeze`, `/unfreeze` | Hold students in place, or let them move. |
| `/lock`, `/unlock` | Stop all student building, or allow it again. |
| `/pause`, `/resume` | Freeze and lock together, with a banner. |
| `/classroom` | Show whether it's frozen or locked, and who is online. |

## Places

The places are creative, ocean, survival, pvp and museum.

| Command | What it does |
|---|---|
| `/hub status` | How many students are in each place. |
| `/area PLACE` | Go to a place without a portal. |
| `/area survival 3`, `/area pvp 3` | Go to class 3's copy. |
| `/world list` | Which places are open. |
| `/world close PLACE`, `/world open PLACE` | Close or open a place, or `all`. Anyone inside a closed place goes back to the hub. |
| `/world send NAME [PLACE]` | Send a student to the hub, or to a place. |
| `/world ban NAME PLACE`, `/world unban NAME PLACE` | Keep a student out of a place, or `all`. `/world unban NAME` lifts all of theirs. |
| `/world bans` | Who is banned from what. |
| `/hub build` | Rebuild the hub platform. |
| `/hub rebuild PLACE` | Erase and rebuild the floor of creative, ocean or the museum, including students' work there. |

## Plots, gallery walks and grading

| Command | What it does |
|---|---|
| `/spot NAME` | Send one student to their plot. |
| `/spotall` | Send every student to their plot. |
| `/gallery` | Send every student to the next classmate's plot. Press again for the next one. |
| `/gallery N` | Shift everyone N plots along. |
| `/gallery stop` | Send everyone back to their own plot. |
| `/grade` | Go to your first student's plot, or the one you were last at. |
| `/grade next`, `/grade prev` | Step through the plots. Wraps at the ends. |
| `/grade NAME` | Go to one student's plot. |
| `/grade list` | The students in order, with their computer and row, and who is online. |
| `/clearinvites` | Forget every invitation. |

## Who is on

| Command | What it does |
|---|---|
| `/who` | Who is online, with addresses and how long. |
| `/where` | A window listing everyone online by place, with buttons to send a student to the hub or go to them. |
| `/logins [n]` | The latest n joins, leaves and problems (10 by default), newest first, as "3 min ago". A `!` marks a refused name or a new address. |
| `/activity [n]` | The same events as raw log lines, with full times. |
| `/resetaddress NAME` | Forget the addresses a name has used. |
| `/status` | The server's version and who is connected. |

## The roster

| Command | What it does |
|---|---|
| `/roster` | Show the class list. |
| `/roster list [CLASS]` | The class list grouped by class number, or just one class. |
| `/roster add NAME [computer] [cN] [t]` | Add a name, with a computer number and a class, for example `/roster add MariaC 12 c3`. Add `t` for a teacher: `/roster add MrBrown t`. |
| `/roster class N NAME ...` | Put one or more students in class N (0 to 10; 0 means no class). |
| `/roster check` | Lists computer numbers used by more than one student. They share a creative plot. |
| `/roster remove NAME` | Take a name off the list. |
| `/roster reload` | Read `roster.txt` again after you edit it by hand. |

## Mobs and the map

| Command | What it does |
|---|---|
| `/mobs` | Whether mobs are spawning, how many are out, and the server lag. |
| `/mobs off`, `/mobs on` | Stop or start natural spawning. |
| `/mobs near` | The students with the most mobs close to them. |
| `/killmobs [PLACE]` | Remove every spawned mob that is loaded, or only those in one place. |
| `/pregen all` | Make the survival and PvP map ahead of time. Run it with no students on. |
| `/pregen survival 1`, `/pregen pvp 0` | Make one class's world. |
| `/pregen status`, `/pregen stop` | Show progress, or stop. |

## The museum

| Command | What it does |
|---|---|
| `/museum add NAME [title]` | Copy a student's creative plot into the next free exhibit. |
| `/museum list` | What is in it. |
| `/museum go [N]` | Go to the entrance, or to exhibit N. |
| `/museum remove N` | Clear exhibit N. |

## The game's own commands

| Command | What it does |
|---|---|
| `/privs NAME` | Show an account's privileges. |
| `/grant NAME teleport`, `/revoke NAME teleport` | Give or take a privilege. |
| `/teleport NAME` | Go to a student. |
| `/teleport NAME 350,150,50` | Send a student to a spot. |
| `/kick NAME` | Disconnect a student. |
| `/setpassword NAME newpassword` | Set a student's password. |
| `/rollback NAME 300` | Undo what that student did in the last 300 seconds. |
| `/time 6000` | Set the time of day. |
| `/clearobjects` | Remove every loose object and animal. It can be slow. |

The [teacher dashboard]({{ '/dashboard/' | relative_url }}) does much of this without typing.
