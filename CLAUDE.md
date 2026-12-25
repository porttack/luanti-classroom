# luanti-classroom

Jekyll site and source for a classroom layer on the Luanti game engine (VoxeLibre
game): the `classroom` mod, the Mac setup scripts, the docs and the printable cheat
sheets. Readers are teachers and school IT staff who want a Luanti server for a class.
The author is the classroom teacher who runs it for his own classes. Students use only
the cheat sheet and the game.

Shared rules (voice, working rules, ports, keys, school filter) are in
`~/.claude/CLAUDE.md`. This file adds what is specific here.

## The family of sites

| Repo | Address | What it holds |
|---|---|---|
| `porttack/luanti-classroom` (this) | luanti-classroom.porttack.com | The mod, scripts, docs, cheat sheets |
| `porttack/porttack.com` | porttack.com | The blog. The Build Lab post is a draft there that links here |
| `learn` (`../learn`) | learn.porttack.com | CS pathways. The standards carrier `egaming_build_lab` lives there |
| `rov` (`../rov`) | rov.porttack.com | ROV material. A later ocean and ROV world may link to it |

Link between sites by address, never by copying.

## Status and what is planned

Moved from `porttack.com/build-lab/` on 2026-12-25 with its history. **Not yet
published:** the domain is added in GitHub Pages only after DNS settles. Do not add a
`CNAME` file before the author says so.

Still to do at cutover: change the hard-coded `https://porttack.com/build-lab/...`
addresses in the docs and in `mod/hub-local.sh` and `mod/new-world.sh` (grep for
`porttack.com/build-lab`); leave redirect pages at the old paths on porttack.com; the
standards widget was removed from the plan page and needs a decision.

Planned, not done: a browser option (a proxy so students need no client), possibly a
Luanti client fork, a submarine and ROV world. Each fork or proxy gets its own repo
beside this one. Not checked: whether MIT on `mod/` is compatible with VoxeLibre's
licence when they run together.

## The live server (read before touching it)

The hub runs on the author's Mac from `~/luanti-hub`, as a launchd agent
(`com.porttack.buildlab`). `hub-local.sh` copies the mod from this repo into the world.

- A restart disconnects every student. Never restart or deploy during class. Run
  `date` and check `~/luanti-hub/server.log` for players first.
- Test on a scratch server on port 30040 with a copy of the world before deploying.
  Real clients are the only way to see rules working. A UI window opens, so ask first.
- Floors hold student work and are built once. `/hub rebuild NAME` erases one.
- The roster (`~/luanti-hub/world/roster.txt`) holds student names. It is not in this repo.
  Keep real names out of examples and commits.

## Licensing

- Code (`mod/`) is MIT. Original pages are CC BY-NC-SA 4.0. Pages adapted from other
  sources keep that source's licence. Each page declares `source:` if it is adapted.
- Competition manuals (MATE) are CC BY-NC-ND: never published here, only paraphrased
  with citations. Source documents live in a gitignored `attic/`.
- No ads, sponsor logos or donation links on teaching pages. No Luanti or VoxeLibre
  logo or textures until their licences have been checked.

## Local development

```
bundle exec jekyll build
bundle exec jekyll serve --port 4020
```

Use port 4020 here (learn uses 4010, never 4000). Never `pkill` a blanket
"jekyll serve".

## Conventions

- Pages carry an HTML `DRAFT NOTES (delete before publishing)` comment saying which
  words are the author's, which are Claude's, and what was not checked.
- Page titles still say "Build Lab". That is the class that uses this. Renaming is the
  author's call.
- Do not push without being asked. Commit only the files for the task at hand.
