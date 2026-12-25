# Luanti and e-gaming: middle school CS

Context handoff from a planning conversation, December 2026. Written for another Claude to pick up.

**How to read this:** "Eric" sections are what Eric said or decided. "Suggested" items came from Claude and are not commitments. "Unverified" items need checking before anyone builds on them.

## Background (Eric)

- Eric teaches high school and middle school computer science and robotics. School resumes Tuesday, January 5, 2027, with 18 weeks left.
- This work is for his two middle school CS elective sections: mixed 6th to 8th graders, different skill levels, some repeating from last semester.
- Last fall he had about 17 students in one section and 15 to 16 in the other (spring is unknown).
- Middle schoolers use MacBooks from a classroom cart, not Chromebooks.

## Goals (Eric)

- Build an e-gaming environment where students work in **teams**. The original goal was getting 7th graders who don't like each other to work on the same team.
- Actually teach something. He does not want 18 weeks of kids just playing Minecraft.
- Avoid too much free rein at the start, since that sets up a difficult semester.
- Reset behavioral standards and create a rubric, because there will be new students.
- Use stations, with groups on different stations at different times and everyone completing all of them by the end.
- He is not a fan of esports, but sees it as the most sensible low-effort option for such a mixed group.

## Current setup (Eric)

- Luanti (formerly Minetest) server runs on his M2 teacher laptop, 32 GB. It sometimes slows down.
- In the last two weeks of fall, students had PvP, survival and creative areas.
- Students must log in with their own names. He can allow or block logins by name, and can take the server up or down.
- No teams have been set up yet.

## Hardware plan (Eric)

- The server stays on his laptop for now. A dedicated Mac is planned later.

Suggested: when it moves, run the server over ethernet rather than wifi. The cause of the slowdown has not been diagnosed.

## Classroom structure

Two models were discussed. **Eric has not settled on one.**

1. **Luanti as a reward (suggested; Eric said it "could work").** Teach Code.org's game unit (he called it Unit 3) from the front with everyone on the same lesson. Luanti time is earned through behavior and work. The unit won't fill 18 weeks, so Luanti modding could follow.
2. **Luanti as one of several stations.** Groups rotate and must complete every station. Eric first described Luanti as the default activity with other stations for well-behaved students; Claude suggested making it just one station.

Constraints from Eric:

- He prefers teaching from the front with slides and exemplars, and dislikes students being at different places in Code.org.
- Code.org has worked for him before. Last time it broke down over behavior.
- Code.org's music unit needs headphones, which he doesn't have.

Other ideas:

- **Passwords:** Eric wants to add Luanti passwords and teach password practice with them.
- **Modding (suggested):** Luanti mods are written in Lua, so stronger students could code blocks or tools while others build.

## Teams and e-gaming

Eric plans to look into Capture the Flag and review his existing e-gaming content to judge what is realistic.

Suggested:

- **Capture the Flag:** an existing Luanti game built for teams.
- **Team build challenges:** same theme, timed and judged. Probably calmer than PvP.
- **Team formation:** teacher picks teams, each student gets a role (builder, defender, flag runner), and teams reshuffle every few weeks.

**Leaderboard:** Eric wants classroom monitors showing Gantt charts and progress, and would like a Luanti leaderboard but isn't sure what it would show. Suggested options are Luanti time earned through classwork, or team scores.

## Controlling single player

Eric wants a Luanti build that cannot play a game on its own, only connect to his server.

- **To check:** open the client on a student MacBook on the school network. See whether single player shows any installed game and whether the in-app content browser can download one.
- Unverified: recent Luanti versions ship without a bundled game, and in-app downloads come from ContentDB.

## Browser-based Luanti (background project)

**Why Eric wants it:** students would need only a web page, GoGuardian would work as the control again, and he would decide exactly what they download. He is comfortable running servers and using AI to update the code. He is interested but not fully committed.

**What we found**

- There is no official web version. A community port exists: https://github.com/paradust7/luanti-wasm. It describes itself as experimental.
- At least one fork reportedly bundles the web client with a WebSocket proxy. The specific fork was not recorded.

**Architecture**

```
Browser (Luanti client compiled to WebAssembly)
   -> WebSocket
Proxy
   -> UDP
Luanti server
```

- Luanti uses its own protocol over UDP, and ordinary web pages can't open raw UDP or TCP sockets. The proxy is therefore required.
- Standard websockify handles TCP only, so it won't work here.

**Requirements for Eric's build**

- Self-hosted client, proxy and server.
- Single player removed. Some browser builds run it locally, which would bypass his server on/off control.
- Connects only to his server.

**Unverified**

- How current the port and proxy are, and which Luanti versions they support.
- Client and server version compatibility.
- Performance with a full class.
- Whether the school network and GoGuardian allow the page and WebSocket traffic.

## Open questions

1. Reward model, station model, or a mix?
2. What are the stations, and what must every student finish?
3. What goes in the behavior rubric, and how does it connect to Luanti access?
4. Is Capture the Flag workable for this group, or are build challenges better?
5. What should the leaderboard measure?
6. Is the browser version worth pursuing this semester?

## Next steps

**Before or around January 5**

- [ ] Write behavioral standards and rubric
- [ ] Choose the classroom structure and draft the stations
- [ ] Decide what is open on the server at first (PvP, survival, creative)
- [ ] Review existing e-gaming content and look into Capture the Flag
- [ ] Set up passwords and the list of allowed names

**Once school is back**

- [ ] Test single player and downloads on a student MacBook
- [ ] Move the server to a dedicated Mac

**Background**

- [ ] Evaluate the browser port and proxy
