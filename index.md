---
layout: page
title: "Luanti Classroom"
permalink: /
---

<!-- DRAFT NOTES (delete before publishing)
The picture on this page is a composite made 2026-12-26: Eric's screenshot of the hub (also in the blog post) beside a render of the dashboard page with invented sample students and no real names. It is not a screenshot of a live session.
Home page text is Claude's. Every claim comes from the pages it links to (hub-world, classroom-mod, server-setup), written and tested on Eric's own Mac with his own classes.
The Play the demo button and its one line are Claude's (2026-12-26). The demo is tested in Chrome on a Mac only.
NOT checked: that anyone but Eric has run this; what a district IT department needs to approve it; privacy or student-data policy questions (the page says nothing about them on purpose);
whether a lawyer agrees that GPL 3 or later is right for mod/ (it was chosen so the mod can run with VoxeLibre, which is GPL, without the derivative-work question); the Luanti and VoxeLibre names and logos (no logo is used here).
Eric decides: the wording of "Who this is for," whether to name Build Lab here, and whether to add a browser-play section once that is looked into. -->

# Luanti Classroom

A classroom layer for [Luanti](https://www.luanti.org/), the open-source voxel game engine, running the VoxeLibre game. It gives a teacher a class roster, a building plot for every student, places with their own rules, and the tools to run a room of students in one world. It runs on one Mac with no Docker. Students need the free Luanti client and nothing else.

I built it for my own middle and high school classes, where it is a brain break, a reward, and a way to teach teamwork and building. The Build Lab class plan is one use of it. Yours may be a different one.

![The hub with five gates on the left, and the teacher dashboard in a narrow pane on the right listing students, their teams and where they are](/assets/img/lab-with-dashboard.jpg)

*The game on the left, the teacher dashboard beside it on the right. The students in the pane are sample names.*

<p class="play"><a class="button" href="https://porttack.github.io/luanti-demo/">Play the demo</a>
<span>Walk the hub with five pretend students. About 52 MB the first time. Use a computer with a keyboard and mouse.</span></p>

## What it does

- **Only your students can join.** A class list decides who gets in. Names on the list get a plot; nobody else gets past the door.
- **One hub, five places.** Students start on neutral ground and walk through a gate to creative building, an ocean floor, survival, survival with PvP, or a museum of good builds. Each place has its own rules, and the rules follow the student.
- **Every student has a plot.** They can build in their own plot and nowhere else, they can invite a friend in, and they can visit a classmate's plot and look.
- **Classes stay apart.** Each class has its own survival and PvP world, so one class cannot steal or wreck another's work.
- **The teacher can see and steer.** One window shows where every student is. Commands close a place, send a student back to the hub, ban a student from a place, freeze or lock the class, and clear mobs.
- **Built to fit one machine.** The edge of each survival world is fixed, and the map inside it is generated ahead of time, so a class walking around does not make the server build ground while they wait.

## Where to start

<div class="cards">
  <div class="card"><h3><a href="{{ '/hub-world/' | relative_url }}">The hub world</a></h3><p>What students see, the five places and their rules, what is tested and what is not.</p></div>
  <div class="card"><h3><a href="{{ '/server-setup/' | relative_url }}">Server setup</a></h3><p>Run it on a Mac, start to finish.</p></div>
  <div class="card"><h3><a href="{{ '/classroom-mod/' | relative_url }}">The classroom mod</a></h3><p>The roster, plots, staff commands and every setting.</p></div>
  <div class="card"><h3><a href="{{ '/commands/' | relative_url }}">Commands</a></h3><p>Teacher commands and server commands to copy and paste.</p></div>
  <div class="card"><h3><a href="{{ '/plan/' | relative_url }}">The class plan</a></h3><p>How I use it to teach teamwork: why a game, the norms, the twenty units in outline.</p></div>
  <div class="card"><h3><a href="{{ '/lessons/' | relative_url }}">Lessons</a></h3><p>The units by phase, with the Day 1 run sheet, slides and exit ticket.</p></div>
  <div class="card"><h3><a href="{{ '/teacher-sheet/' | relative_url }}">Cheat sheets</a></h3><p>One printed page each: <a href="{{ '/teacher-sheet/' | relative_url }}">teacher</a> and <a href="{{ '/student-sheet/' | relative_url }}">student</a>.</p></div>
</div>

## Who this is for

Teachers who want a Luanti server for a class, and the school staff who help set one up. You do not need to write code to run it, but you do need to be comfortable in Terminal on a Mac.

## Status

It runs my classes today. It has been tested with real Luanti clients on macOS, and with a class of about a dozen students online at once. It has not been tested with 100 students on the server together. The [hub world page](/hub-world/) lists what is tested and what is not.

## Source and licence

The mod and scripts are in the [mod folder on GitHub](https://github.com/porttack/luanti-classroom/tree/main/mod). The code is GPL 3 or later. Original pages are CC BY-NC-SA 4.0. See the [licence file](https://github.com/porttack/luanti-classroom/blob/main/LICENSE).
