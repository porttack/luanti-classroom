---
layout: page
title: "Ideas to explore"
permalink: /lessons/ideas/
---

<!-- DRAFT NOTES (delete before publishing)
Written by Claude, 2026-12-26, from a conversation with Eric and material Eric collected. Eric's words: none yet. Cut or reword freely.
None of these has been tried with students.
The first two Coding entries were added by Claude on 2026-12-29.
The plugin notes come from reading package pages and source code, not from running either mod. -->

Part of the [lessons](/lessons/). A parking lot, not a plan. Nothing here has been tried with a class. Sources are on the [references page]({{ '/references/' | relative_url }}).

## Lessons

- **A real place, a real audience.** Model a spot at school or in town, walk it and photograph it, redesign it in teams, and present to someone who can act on it. The Block by Block playbook lays out the steps. A possible capstone.
- **Problems, not objects.** "A crossing that someone who cannot climb can use" instead of "a bridge."
- **The task inside the world.** A sign at each gate that says what to do there.
- **Older students teach younger ones.** A high school pair writes a small mod and the lessons that walk a middle school class through how it works, one thing per lesson.
- **A security system.** Protect a model of a room at school with Mesecons buttons, plates, doors and lights.
- **A city problem with data.** Pick a problem, collect numbers on it, then build an answer and defend it with the numbers.
- **Build an arcade.** Each pair makes one small game in the world, and another class plays it.

## Coding

- **Our own block coding.** Students program things in their plot with blocks, such as "when I punch this block, build a tower", and can read the matching Lua. There is a [plan](https://github.com/porttack/luanti-classroom/blob/main/plans/blocks.md); nothing is built.
- **A micro:bit and the game.** Press a button or tilt the board to make something happen in the world, or step on a block and show a heart on the board. It would come after the block coding.
- **Block-programmed robots.** [LWScratch](https://content.luanti.org/packages/mt-mods/lwscratch/) is a Scratch-style robot, and its code checks plot protection. It is not confirmed to work with VoxeLibre, and one user review reports a bad loop freezing a server. Try it on a scratch server first.
- **A Lua building drone.** [CodeBlock](https://content.luanti.org/packages/giga-turbo/codeblock/) has students write real Lua. A search of its source on 2026-12-26 found no plot protection check, so it stays off the class server unless that changes.
- **Student mods.** Some way for students to write a mod, try it on a throwaway server and submit it. Note for any tutorial: VoxeLibre has no `default` mod, so examples written for Minetest Game need changes (sounds come from `mcl_sounds`, for instance).

## The hub and dashboard

- A limit on block types for the constraint build in unit 8.
- One button that opens or closes survival and PvP for a whole class.
- An ocean world built for ROV missions.
- Once a few lessons have been run, ask to have them listed on Luanti's education page.
