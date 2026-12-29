# Block coding in Luanti Lab: plan

Written by Claude on 2026-12-29 from a conversation with Eric. Nothing here is built.

## Goal

Students program things in the game with blocks. Later, the same editor works with a micro:bit.

## Decision: a runner, not real mods

A Luanti mod has the run of the server, and one endless loop would freeze it for everyone.
So blocks are not compiled into mods. The editor saves a small program (JSON), and the
classroom mod runs it, a few steps at a time, under its own limits. Students can read the
matching Lua.

    Blockly editor -> saved program -> runner in the classroom mod -> their plot
                           |                    ^
                       Lua view           events in

## What a program can do

- **Events:** I punch this block, someone steps here, a chat word, a timer.
- **Actions:** place, remove, say, play a sound, wait, move a helper robot.
- **Logic:** variables, repeat, forever, if.

New kinds of blocks cannot be added while the server runs. A few blank "custom blocks",
set up at start, could take student behavior later.

## Limits, enforced by the mod and not the editor

- Actions only in the student's own or team's plot.
- A cap on steps and actions per second, per student and for the whole server.
- A cap on program size.
- Stop for the student, stop-all for the teacher.
- The program is checked when it arrives. Unknown blocks are refused.

## Editor

A web page beside the game, where the teacher pane is now. App players open it in a
browser. Students sign in with their game name and password. Today only teachers can sign
in to the dashboard, so this is new work, and it needs care: a student must not reach
anything of the teacher's.

## Keeping the micro:bit in mind

- Every trigger is a named event, whatever its source. "Button A pressed" arrives like
  "block punched".
- Every output is an action. "Show a heart" sits beside "say".
- The browser reads the board over USB serial and passes events on.
- Events need to arrive much faster than the dashboard's current 2 second cycle.

## Steps

1. **One slice:** "when I punch this block, build a tower", from the editor to my plot.
2. Stop buttons and limits, tried with a deliberately endless program.
3. The rest of the blocks, saving, the Lua view.
4. Try it with a few students.
5. Micro:bit: a fixed program on the board that reports buttons and sensors.
6. Later: the same blocks written to the board as MicroPython.

## Not checked

- How many programs a server can run with a full class.
- Whether school Chromebooks allow a web page to use USB serial.
- Whether an existing Luanti mod already does enough of this to start from. Look first at
  [LWScratch](https://content.luanti.org/packages/mt-mods/lwscratch/), a Scratch-style robot
  whose code checks plot protection. Not confirmed with VoxeLibre, and one user review
  reports a bad loop freezing a server.

## For Eric to decide

- Which plots programs may run in: creative only, or team areas too.
- Whether programs keep running after their author leaves.
- This repo, or a separate one for the editor.
