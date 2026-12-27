---
layout: page
title: "Luanti Classroom"
permalink: /
---

# Luanti Classroom (Luanti Lab)

A Minecraft-like world for your class, built on the free, open-source [Luanti](https://www.luanti.org/) engine and the VoxeLibre game. It gives a teacher a class roster, a building plot for every student, places with their own rules, and the tools to run a room of students in one world.

I built it for my own middle and high school classes, where it is a brain break, a reward, and a way to teach teamwork and building.

![The hub with five gates on the left, and the teacher dashboard in a narrow pane on the right listing students, their teams and where they are](/assets/img/lab-with-dashboard.jpg)

*The game on the left, the teacher dashboard beside it on the right.*

<p class="play"><a class="button" href="https://porttack.github.io/luanti-demo/">Play the teacher demo</a>
<span>Walk the hub with five pretend students. Use a computer with a keyboard and mouse.</span></p>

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
  <div class="card"><h3><a href="{{ '/mac/' | relative_url }}">Run it on a Mac</a></h3><p>Start to finish, with no Docker.</p></div>
  <div class="card"><h3><a href="{{ '/docker/' | relative_url }}">Run it in Docker</a></h3><p>The same hub, on a server that runs Docker.</p></div>
  <div class="card"><h3><a href="{{ '/classroom-mod/' | relative_url }}">The classroom mod</a></h3><p>The roster, plots, staff commands and every setting.</p></div>
  <div class="card"><h3><a href="{{ '/commands/' | relative_url }}">Commands</a></h3><p>What to type in the game, for you and your students.</p></div>
  <div class="card"><h3><a href="{{ '/plan/' | relative_url }}">The class plan</a></h3><p>How I use it to teach teamwork: why a game, the norms, the twenty units in outline.</p></div>
  <div class="card"><h3><a href="{{ '/lessons/' | relative_url }}">Lessons</a></h3><p>The units by phase, with the Day 1 run sheet, slides and exit ticket.</p></div>
  <div class="card"><h3><a href="{{ '/teacher-sheet/' | relative_url }}">Cheat sheets</a></h3><p>One printed page each: <a href="{{ '/teacher-sheet/' | relative_url }}">teacher</a> and <a href="{{ '/student-sheet/' | relative_url }}">student</a>.</p></div>
</div>

## Who this is for

Teachers who want a Luanti server for a class, and the school staff who help set one up. You do not need to write code to run it, but you do need to be comfortable in Terminal on a Mac.

## Status

I developed an earlier version of this in the last 2 weeks of class in December 2026. Students beta tested it and made many suggestions. They did not pine for "real" Minecraft as Luanti seemed fairly complete to them. There's more to learn next semester. The [hub world page](/hub-world/) lists what we tested.

## Source and licence

The mod and scripts are in the [mod folder on GitHub](https://github.com/porttack/luanti-classroom/tree/main/mod). The code is GPL 3 or later. Original pages are CC BY-NC-SA 4.0. See the [licence file](https://github.com/porttack/luanti-classroom/blob/main/LICENSE).
