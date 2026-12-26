---
layout: page
title: "Lessons: Instructing the World (Units 12 to 16)"
permalink: /lessons/instructing/
---

<!-- DRAFT NOTES (delete before publishing)
Moved out of the full plan (plan.md) on 2026-12-26. The unit text is unchanged. Still to write for each unit, in your words: learning goals, materials, a facilitator section and an exit ticket (Day 1 has them; nothing else does yet). Nothing past Day 1 has been run with students.
The Lua unit is the plan's old Appendix B, moved here unchanged apart from heading levels. -->

Part of the [lessons](/lessons/). Roster 4: coding pairs drawn from rival teams.


12. Flex. Held for a break, an assembly, or the week something runs long.
13. Commands instead of hands. WorldEdit, a real command language with no syntax errors to fight yet. Driver and navigator pairs, with a mandatory swap every eight minutes, because the swap is the skill and the code is the excuse.
14. Composing commands. Write a sequence on paper, then run it. A callback to unit 7, with a machine as a far less forgiving reader.
15. The seeded bug. First real Lua. Everyone gets the same starter script with the same deliberate bug, so failure is nobody's fault and the pair has to debug together.
16. Explain it, then exhibition three. Each pair explains a working device to another pair, who must modify it. Ends with live demos.

## The Lua unit

The middle school version is four sessions inside a game. The high school version is a real software project. Both need only Lua, a text editor and a server students can break. No compiler, no Gradle, no SDK. A mod is a folder with a `.lua` file in it, and deploying is restarting the server. That's the strongest argument for Luanti over Java modding as a teaching platform: the same concepts without the setup attrition that kills a Java mod unit in week two.

### Middle school: the Mesecons Luacontroller

Mesecons is Luanti's redstone equivalent, and VoxeLibre already has a version of it for buttons, pressure plates, doors, pistons and note blocks. The Luacontroller, a placeable block you program in Lua through an in-game window, is a separate module you add. It has `pin` (inputs), `port` (outputs), `event`, `mem` and `interrupt`, and it runs in a sandbox with limits on execution time and memory. It has four ports (A, B, C, D), an event model and a small persistent memory table, and it's sandboxed so a student can't crash the server with it. It's event-driven rather than top-to-bottom, which is closer to how most real code behaves. Feedback is physical, since a lamp lights or it doesn't. And the programs are three to eight lines, so a sixth grader can find a bug.

Before any Lua, two sessions of WorldEdit as a command language (`//pos1`, `//pos2`, `//set stone`, `//sphere 8 glass`, `//copy`, `//paste`). It has arguments, coordinates and composition, with no syntax errors yet. Grant WorldEdit only inside team plots.

Four sessions:

1. **Turn something on.** `port.a = true`. Wire a lamp to port A and watch it light.
2. **Respond to something.** Wire a button to port B.
   ```lua
   if event.type == "on" then port.a = true end
   if event.type == "off" then port.a = false end
   ```
3. **Do something on your own.** A blinking light, using `interrupt(2)` and `port.a = not port.a`. The first program that never stops.
4. **Remember something.** A door that opens on the third press.
   ```lua
   if event.type == "on" then
     mem.count = (mem.count or 0) + 1
     port.a = mem.count >= 3
   end
   ```

Each pair builds one working device (a gate, a lock, a light show) and explains it to another pair who must modify it. The explanation is the assessment. Seed the same deliberate bug in a shared starter script, so when it fails it's nobody's fault. It's the cheapest way I know to teach debugging without it getting personal.

Expect these failures, and put them on the board before session 3: `port.A` for `port.a`, `=` where `==` belongs, a missing `end`, and expecting `mem` to survive a server restart. In a short block, cut sessions 1 and 3 and keep 2 and 4. Events and persistent state are the two ideas worth having.

### High school: real Luanti mods

Server-side Lua against the actual mod API, under version control, deployed to a dev server on port 30002. A mod is a directory: `mod.conf`, `init.lua`, `textures/`, a README and a LICENSE. An eight to twelve session arc:

1. Change one thing in an existing mod and restart.
2. Register a node with your own 16x16 texture (a natural hand-off to a graphic arts class).
3. Craft recipes and tables.
4. Behavior over time with ABMs or node timers.
5. Player events.
6. Chat commands and privileges, which is where security thinking starts.
7. Split the mod into multiple files.
8. Code review round, against a posted checklist.
9. Test cases, then another team tries to break it.
10. Publish: choose a license, write the README, credit anything borrowed.
11 to 12. Demo day on a shared server, played by the middle school class. Better audience than a teacher.

Rotate roles at each milestone: Maintainer, API, Behavior, QA and docs. Git is the collaborative tool, and merge conflicts are a soft-skills lesson in a technical costume. Never deploy to the world the younger class uses without a review. That gatekeeping is the lesson about shipping to real users.

A capable student can also own the server: Docker, version pinning, backups, an incident when it goes down mid-class. Pair that with a moderation policy they draft themselves, covering what counts as griefing, the consequences and how appeals work. It will be better than one I'd write for them.

Previous: [Teams, roles, critique](/lessons/teams/). Next: [Capstone](/lessons/capstone/).
