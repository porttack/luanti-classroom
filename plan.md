---
layout: page
title: "Build Lab: The Full Plan"
permalink: /plan/
---

<!-- DRAFT NOTES (delete before publishing)
2026-12-26: the unit list, "showing off," the session shape, the pilot, the Lua unit and the short format moved to /lessons/ unchanged. The old Appendix D is now Appendix B; the old B and C went with the lessons.
This is the long plan that used to be the blog post. The blog post is now a short summary for administrators and the public, and links here. Both carry the standards widget.
- ADDITIONS that are not from the PDFs, flagged per CLAUDE.md: the "Try it this week" pilot (now in lessons/specification.md) (50-minute pilot, my timings and the describer-sits-beside-the-builder
  rule), the debrief questions, the "why this works" paragraph on referential communication tasks, the reflection prompts, and the "what to watch for in a pilot" list.
- Technical claims (Docker image tag, mod names, minetest.conf keys, menu labels) were checked on the real 5.15.0 server image where the supporting pages say so. Some Appendix A (the technical setup)
  details here (the single-config snippet, the test table) are older than the setup page; the setup page is the one to follow.
- Standards: the widget at the bottom replaces the appendices in the PDFs. Carrier is learn/_standards/carriers/egaming-build-lab.json (source egaming_build_lab).
- Privacy/compliance section is condensed from the PDF and keeps its "not legal advice" caveat. No new legal claims were added.
- No images yet. -->

This is the full plan for a way to teach teamwork inside a Minecraft-style game that we host ourselves on spare hardware. Students work in assigned teams on building challenges, and the building is the hook. The subject is how to work with people you didn't pick. A short version for a general audience is [on the blog](https://porttack.com/2026/12/02/egaming-build-lab.html).

This is a working draft. I'm testing it with my classes now and changing it as I learn what doesn't work.

For running it:

- [Day 1 teacher run sheet](/day-1/), with the rules to announce and what World Ops need
- [Day 1 slides](/day-1-slides/) for the room, covering the norms and how to get on the server
- Printables: [spot finder](/spots/), [creative task](/creative-task/), [exit ticket](/exit-ticket/)
- [Server setup on a Mac](/server-setup/), and [a second world for another class](/second-world/)

## Why a game

Middle schoolers will do a hard collaborative task inside a game that they'd refuse on paper. I don't have to manufacture that engagement. And soft skills need a real task more than they need a lecture. Describing an idea precisely enough that someone else can act on it, disagreeing without making it personal, taking a critique without shutting down, doing your part when nobody's watching. None of those has a worksheet.

These kids also already know each other, which is a problem more than an advantage. They've had years to sort out who's friends, who gets written off, who gets talked over. They have plenty of social information about each other. They need practice using it well.

## Is this just video games?

Fair question. It isn't, for three structural reasons.

1. The building is never open-ended. Every session has a posted objective about a social skill, a constrained challenge, a hard clock, and a written reflection collected at the door.
2. Teams are assigned and reshuffled five times, so students never work only with friends.
3. Every session ends with work shown, critiqued in writing, and defended out loud.

The medium is a game on purpose. Take away the structure and it's a game period. The structure is the course.

## The shape of it

| | |
|---|---|
| Software | [Luanti](https://www.luanti.org/) (formerly Minetest), free and open source, with the VoxeLibre game on top for a Minecraft feel |
| Cost | $0. No licenses, no accounts, no purchase order |
| Student data | Nothing leaves the building |
| Size | 16 to 50 students. Teams of four are the constant |
| Time | A 30 to 60 minute block tail, a 90 to 110 minute block, or occasional full days |
| Biggest risks | Untested, and depending on format it can distort the rhythm of the rest of the week |

### Sizing

| | 16 students | 25 | 40 | 50 |
|---|---|---|---|---|
| Teams | 4 | 6 | 10 | 12 |
| Adults | 1 | 1 | 2 | 2 |
| Rooms | 1 | 1 | 1 to 2 | 2 |
| World Ops | 2 | 2 to 3 | 3 to 4 | 4 |

At the low end, four teams make head-to-head competition thin, and merging rivals gives you capstone teams of eight, which is past the size where everyone has a job. At 16, don't merge. Have each team absorb one member from its rival, or have two teams share one site with a negotiated boundary. The negotiation is the lesson either way.

At the high end, supervision is the real constraint. One adult can't watch 40 screens for quiet unkindness. Above 30 students I'd want two adults.

If teams span two rooms, don't. Chat is off and teams talk out loud, so whole teams sit together. Rebalance rooms at each roster change so nobody gets home turf.

### Time formats

**A. 30 to 60 minutes at the end of a block.** Probably the strongest. The objection is that it's too short, but the planning phase moves earlier in the block, off the machines. Teams sketch on paper during regular class, then build in the tail. The lab is embedded in a normal class instead of being its own day, which dissolves most of the rhythm problem. The cost is less sustained flow, and the coding units get harder because 20 minutes is a short debugging window.

**B. 90 to 110 minutes, weekly.** Best sustained building, best exhibitions, best capstone. But one special day a week distorts the other four. Students count down to it and treat Monday through Wednesday as the days before the good day.

**C. Full days, for events.** Fatigue sets in around hour three, so this isn't a cadence. Use two or three a semester: a launch day that compresses units 1 to 3, and a capstone and showcase day at the end.

My recommendation is A weekly, plus C for launch and showcase.

If you do run B, here are the mitigations in order of usefulness:

1. Run the same opening, closing and attention signal as every other day.
2. Call it a lab, not a treat. Nobody thinks chemistry lab day is special.
3. Thread paper work through the other four days.
4. Never use it as a reward or a punishment. The moment a class earns it for good behavior or loses it for bad, it stops being instruction and becomes a bribe.

## The four norms

Posted, referenced constantly, taught before anyone touches a machine.

1. **You build on your own plot unless you're invited.** Entering uninvited is the offense, not just breaking blocks. Making the boundary the rule means we can address it before anything is destroyed, and it gives quieter kids a line to point to.
2. **Nobody comments on anybody's skill level.** The one with real consequences. There will be kids with a thousand hours next to kids who've barely used a keyboard, and skill shaming is what makes quiet kids stop. It's nearly invisible from the front of the room.
3. **Ask a World Op, not the person next to you.** It protects the asker from feeling stupid and the neighbor from being interrupted.
4. **When the signal sounds, hands off keyboards, eyes up.** Same signal every session, in every room.

**World Ops** are three or four students whose only job is answering how-do-I questions. They don't build for people and they don't touch anyone's mouse. The role covers the fact that I'm not an expert player. It also turns the kid who would otherwise take over a team into an asset, and explaining without taking over is the hardest soft skill on the list. It rotates at every unit boundary so it doesn't harden into a caste. Lanyards, because eleven-year-olds take visible roles seriously.

## Today's rival is April's teammate

Teams reshuffle five times, chosen rather than random. The middle unit is competitive and judged, so there are winners, losers and real rivalry. In the capstone, the two teams that fought hardest against each other get merged into one.

The team they spent a month trying to beat becomes the team they need to finish.

Since these students already know each other, the rosters can do more than shuffle. Students with existing friction can be put together on a task that needs both of them, with a deadline. One sheet of paper tracks who has worked with whom. None of this gets explained until the last session, when I ask them to count how many people in the room they've been on a team with.

California defines the relationship skills competency as establishing, maintaining and restoring healthy relationships, including repairing things after a conflict. This is the restore half, and most SEL instruction never reaches it because it needs a rupture first and most courses can't afford one. I came up with the design first and noticed the match later.

## The twenty units

Five phases, with a new roster at each boundary. The unit-by-unit lessons are on their own pages.

| Phase | Units | Roster |
|---|---|---|
| [Getting in](/lessons/getting-in/) | 1 to 3 | Pairs |
| [Specification](/lessons/specification/) | 4 to 7 | New partner each time |
| [Teams, roles, critique](/lessons/teams/) | 8 to 11 | Teams of four, competitive |
| [Instructing the world](/lessons/instructing/) | 12 to 16 | Coding pairs drawn from rival teams |
| [Capstone](/lessons/capstone/) | 17 to 20 | Merged rivals |

How a session runs and how students show their work are on the [lessons page](/lessons/). A [fifty-minute pilot](/lessons/specification/#pilot-units-4-and-5-in-fifty-minutes) of units 4 and 5 is the cheapest way to find out whether this works.


## The sandbox world

A second world, on a second server instance, with no grades attached. Students sometimes just want time doing something they love. But it can't happen in the graded world, because one bored student with a pickaxe can undo a month of somebody else's capstone.

It's creative mode, no plots, no teams, no roles, no worksheet. It's also the best onboarding tool I can think of, it gives the expert students somewhere to be experts, and it gives a destructive impulse a legitimate outlet. Two rules carry over: no skill commentary, and the attention signal still means hands off keyboards. Chat stays off. Say up front that it gets regenerated at each unit boundary. Anything a student wants kept goes in the Museum District.

The line to protect: the sandbox is where free time happens, and the build lab is never a reward and never withheld. Two worlds with two names is what makes that hold. "You can go build in the sandbox" and "we'll do the build lab if you behave" are different sentences, and only the first one is safe to say.

## Survival mode and mobs

Survival has real teaching value. Scarcity produces cooperation better than instruction does. In creative mode "share your materials" is a nice idea. In survival it's a strategy. A shared threat gets two students who won't talk to each other coordinating about a skeleton.

I'd still hesitate, for four reasons:

1. Skill asymmetry gets brutal. The veteran is fully geared in twenty minutes while the novice is still punching a tree.
2. It gives griefing a payoff, since there's finally something worth stealing.
3. Progression wants continuity, and a weekly session means ten minutes of re-orienting every time.
4. In a short block, gathering eats the building.

So I'd put survival in the sandbox and keep the lab in creative. If that goes well, I'd try a budget version for units 8 to 11 only: creative off, but a shared chest holds a fixed material budget. You get the negotiation without the mining. If I enable mobs at all, passive animals only. Farming rewards long-term planning. Hostile mobs generate excitement and then a debrief I can't run because everyone is yelling.

## Safety and supervision

The risk isn't the software. It's middle schoolers finding a place to be unkind where an adult can't see.

- In-game text chat is off. Everyone is in one room talking out loud, which is the only channel I can actually supervise.
- Every student has a protected plot that nobody can build in or destroy without an invitation.
- Block placement and removal are logged, so "someone wrecked my build" becomes a norms conversation instead of a mystery.
- Roster-only access with passwords. The server isn't published anywhere and can't be reached from outside the room.
- Teams are assigned, never chosen, because exclusion is the failure mode nobody can see.
- Above 30 students, two adults.

### Privacy

Not legal advice. Confirm with the district's records officer before relying on any of this.

Self-hosting removes most of the analysis rather than passing it along. There's no vendor, so there's nothing to review and no Data Privacy Agreement to sign. The software is open source and transmits nothing off the local network. FERPA applies normally: worksheets, grades and any logs about identified students are education records under district control. Self-hosting also means the district owns the breach risk, which is the real argument for keeping identifiable information out of the system. Usernames are first name plus last initial or a pseudonym. No emails, no student ID numbers. Logs and the world database stay on district hardware and get wiped at semester's end.

## What I'm not sure about

- Whether this holds attention for twenty units or six.
- Whether the rivalry-to-alliance design lands as insight or just reads as the teacher shuffling groups again.
- Whether the supervision holds. Above 30 students the quiet unkindness is the failure I care about most and the one I'm least confident I'd catch.
- Which time format is right. I've argued for the block tail, but I've never run any of them.
- Whether the weekly special day does more damage than the course is worth, if I end up in format B. That objection has the least satisfying answer.
- Units 13 to 16 are the most likely to get cut. There's no drag-and-drop coding interface, so it's typed commands and a little real code, and in a 30-minute format the debugging window may be too short to be anything but frustrating.
- Whether I'm talking myself into this because the technical side is fun to build.

A plan isn't evidence. It's a better place to argue from than an empty page.

## Appendix A: Technical setup

For IT, or for a capable student administrator. If you just want a server running on a Mac, start with the [step-by-step Mac setup](/server-setup/). A second class can have its own world on the same Mac; see [a second world for another class](/second-world/) (optional).

**Hardware.** Any spare desktop with a multi-core x86 CPU, an SSD and wired Ethernet. Published guidance for a stable server is 4 GB RAM and a dual-core CPU. For 16 to 25 students, a retired desktop with 8 GB. For 25 to 50, a retired gaming PC with 8 to 16 GB and a quad-core. A second box as a cold spare with a nightly copy of the world. A Raspberry Pi 4 on an SD card won't hold 25 or more players, because the limits are single-threaded map generation and SD write speed. Load scales with map generation more than headcount, so a pre-generated, bounded world with a fixed plot grid is why 50 students on modest hardware is realistic.

**Network.** UDP only. No port forwarding, no inbound internet, no DNS entry. Clients connect to the server's LAN IP.

| Port | Instance |
|---|---|
| 30000/udp | Build Lab: the graded world, plot grid, Museum District |
| 30001/udp | Sandbox: free build, regenerated periodically |
| 30002/udp | Dev world, if high school students are writing mods |

Run these as separate containers with separate world directories, so a crashed mod or a griefing spree in one can't touch another.

**Docker.**

```yaml
services:
  luanti:
    image: lscr.io/linuxserver/luanti:5.15.0   # PIN. Must match clients exactly.
    container_name: luanti
    environment: [PUID=1000, PGID=1000, TZ=America/Los_Angeles, "CLI_ARGS=--gameid mineclone2"]
    volumes:
      - /srv/luanti/data:/config/.minetest
    ports:
      - 30000:30000/udp
    restart: unless-stopped

  sandbox:
    image: lscr.io/linuxserver/luanti:5.15.0   # same pin
    container_name: luanti-sandbox
    environment: [PUID=1000, PGID=1000, TZ=America/Los_Angeles]
    volumes:
      - /srv/luanti/sandbox:/config/.minetest
    ports:
      - 30001:30001/udp
    restart: unless-stopped
```

Set `port = 30001` in the sandbox's own config (in this image that's `main-config/minetest.conf` inside the data folder). The compose file's `CLI_ARGS` selects VoxeLibre, which you download into the data folder's `games/` directory; the Mac page has the commands. Version parity between client and server is the number one failure mode, so pin the image tag, then pin the client and exclude it from auto-update.

**Mods**, all from ContentDB: `areas` (per-student plot protection, load-bearing for the whole design), `whitelist` (roster-only access), `xban2`, `worldedit` (builds the plot grid and becomes unit 13 and 14 content), and the Luacontroller module from Jeija's Mesecons (for units 15 and 16). VoxeLibre already includes its own cut-down copy of Mesecons, so don't install the whole Mesecons package from ContentDB, which would clash with it. Install only the `mesecons_luacontroller` and `mesecons_gamecompat` folders; the [setup page](/server-setup/#lua-coding-blocks-optional) has the commands. Minetest Game is no longer bundled, so install VoxeLibre.

**minetest.conf** for the lab:

```
server_announce = false
max_users = 60                    # set above your largest roster
motd = Build Lab. Your plot is your plot.
disallow_empty_password = true
default_privs = interact          # no "shout", so chat is off
creative_mode = true
enable_damage = false
enable_pvp = false
enable_rollback_recording = true
strict_protocol_version_checking = true
max_block_send_distance = 10      # drop to 8 if 40+ clients rubber-band
active_block_range = 3            # drop to 2 under load
server_map_save_interval = 10.3
```

`enable_rollback_recording` makes griefing traceable, but engine rollback can't undo mod-made changes, so back up the world too.

**Setup tasks.** Pre-generate a bounded flat world and build a numbered plot grid with WorldEdit, one plot per student on the largest roster. Protect each plot to a named player with `areas`. Register the roster and issue passwords on paper. Add a nightly cron: `tar czf /srv/backups/luanti-$(date +\%F).tgz /srv/luanti/data/worlds`.

**Test before committing.**

| Test | Pass |
|---|---|
| Version parity, server logs against client About screen | Identical |
| Unregistered name tries to join | Rejected |
| Player A digs in Player B's plot | Denied |
| Student account tries to chat | No shout privilege |
| Full roster joins within 60 seconds and builds for 20 minutes | No disconnects, dig response under about 250 ms |
| Grief a test plot, then roll it back | Restored, player identified |
| `docker compose down` mid-session, then `up -d` | World intact |
| Restore last night's tarball to a scratch directory and boot it | Yesterday's builds load |
| Reboot the host | Server returns unattended in under 2 minutes |
| Update one client past the server version | Fails to connect |

The full-roster load test is the one not to skip, and it has to run at the largest headcount the room will ever see.

**Multiple classes.** One Luanti server process serves one world, and class periods don't overlap, so one lab instance can serve every class in the building. Give each class a district with numbered plots, and make the Museum District a protected district in the same world. A sixth grader walks past a high schooler's build on the way to their plot. Save the plot grid as a WorldEdit schematic the first time, and adding a class later is one paste: a flat pad, the schematic, `areas` protection, the roster on the whitelist, and a sign at spawn.

Backups: lab nightly, kept 30 days, plus before each unit boundary. Sandbox weekly, best effort. Dev none.

**If the server dies mid-session.** Every session has a paper-planning phase that works with the computers off. On a dead-server day, run planning and critique on paper and build the following week, announced as the plan, not a disaster.

## Appendix B: Why not Minecraft Education

I'd give up a lot. It has a large, good lesson library, an official esports playbook with rubrics, and instant recognition from every kid in the building. I'm not using it anyway:

1. We're a Google district. It needs Microsoft accounts, so IT would have to stand up a separate identity system and wire it to Google sign-in before one kid logs in.
2. It costs about $5 per student per year. Small, but a recurring purchase order to defend.
3. The Mac build is built for older Intel processors and runs through a compatibility layer Apple has announced it is phasing out. Microsoft hasn't committed to a replacement.
4. They keep removing things. In three years Microsoft dropped the tool that connected its coding editor to regular Minecraft, removed the Python environment and dropped two other editors. Anything I build a unit on might not exist next year.
5. It didn't work. I installed the current version and it wouldn't load its content library, on the school network and off it, on hardware that exceeds the requirements. I do backend engineering for a living and I couldn't get past the front door. If I can't make it run, I'm not putting fifty kids in front of it at 9am.

The trade is a lesson library somebody else wrote, in exchange for software that's free permanently, needs no student accounts, sends no student data anywhere, works when the internet doesn't, can't have its terms changed on me, and that I can fix myself.

Writing the curriculum is the work.

