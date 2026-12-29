---
layout: page
title: "Luanti Classroom"
permalink: /
---

<h1 class="home-title">Luanti Classroom <span class="aka"><span class="paren">(</span>Luanti Lab<span class="paren">)</span></span></h1>

A Minecraft-like world for your class, built on the free, open-source [Luanti](https://www.luanti.org/) engine and the VoxeLibre game. It gives a teacher a class roster, a building plot for every student, places with their own rules, and the tools to run a room of students in one world.

I built it for my own middle and high school classes, where it is a brain break, a reward, and a way to teach teamwork and building.

![The hub with five gates on the left, and the teacher dashboard in a narrow pane on the right listing students, their teams and where they are](/assets/img/lab-with-dashboard.jpg)

*The game on the left, the teacher dashboard beside it on the right.*

<p class="play"><a class="button" href="https://porttack.github.io/luanti-demo/">Play the teacher demo</a>
<a class="button alt" href="#where-to-start">Set it up</a>
<span>Walk the hub with five pretend students. Use a computer with a keyboard and mouse.</span></p>

<div class="audiences" markdown="1">
<div class="audience" markdown="1">

## For teachers

### A fun activity, or a reward
Offer it as a brain break or as something students earn. A checkbox for each student says who may play.

### Lessons to start from
A [plan in twenty units]({{ '/lessons/' | relative_url }}), with [Day 1]({{ '/day-1/' | relative_url }}) written out, and short challenges for a 15 to 30 minute slot.

### Save student work
Copy a student's build into the museum, where the class can walk through and look.

### Teamwork, and what you make of it
Teach teamwork with teams, roles and capture the flag. You can teach other content standards too, depending on your own creativity.

### Watch and steer
Only your class list gets in. One pane shows who is where, and you can close a place, freeze the class or send a message.

</div>
<div class="audience" markdown="1">

## For students

### A plot of your own
Build there. Other students can't change it unless you invite them.

### Five places to go
Walk through a gate from the hub: creative, ocean, survival, survival with PvP, or the museum of good builds.

### Build with friends
Invite a classmate into your plot, or visit theirs and look.

### Play on teams
Team roles and capture the flag, when your teacher sets them up.

</div>
</div>

## Where to start

<div class="cards">
  <div class="card"><h3><a href="{{ '/hub-world/' | relative_url }}">The hub world</a></h3><p>What students see, the five places and their rules, what is tested and what is not.</p></div>
  <div class="card"><h3>Set it up</h3><p>On <a href="{{ '/mac/' | relative_url }}">a Mac of your own</a>, or on <a href="{{ '/docker/' | relative_url }}">a server with Docker</a>.</p></div>
  <div class="card"><h3><a href="{{ '/classroom-mod/' | relative_url }}">The classroom mod</a></h3><p>The roster, plots, staff commands and every setting.</p></div>
  <div class="card"><h3><a href="{{ '/plan/' | relative_url }}">The class plan</a></h3><p>How I use it to teach teamwork: why a game, the norms, the twenty units in outline.</p></div>
  <div class="card"><h3><a href="{{ '/lessons/' | relative_url }}">Lessons</a></h3><p>The units by phase, with the Day 1 run sheet, slides and exit ticket.</p></div>
  <div class="card"><h3><a href="{{ '/commands/' | relative_url }}">Commands and cheat sheets</a></h3><p>What to type in the game, and one printed page each for <a href="{{ '/teacher-sheet/' | relative_url }}">teacher</a> and <a href="{{ '/student-sheet/' | relative_url }}">student</a>.</p></div>
</div>

## Who this is for

Teachers who want a Luanti server for a class, and the school staff who help set one up. You do not need to write code to run it, but you do need to be comfortable in Terminal on a Mac.

## Status

I developed an earlier version of this in the last 2 weeks of class in December 2026. Students beta tested it and made many suggestions. They did not pine for "real" Minecraft as Luanti seemed fairly complete to them. There's more to learn next semester. The [hub world page](/hub-world/) lists what we tested.

## Source and licence

The mod and scripts are in the [mod folder on GitHub](https://github.com/porttack/luanti-classroom/tree/main/mod). The code is GPL 3 or later. Original pages are CC BY-NC-SA 4.0. See the [licence file](https://github.com/porttack/luanti-classroom/blob/main/LICENSE).

{% include blocky-walker.html %}
