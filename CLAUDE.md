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

Moved from `porttack.com/build-lab/` on 2026-12-25 with its history. Live at
luanti-classroom.porttack.com (GitHub commits the `CNAME` file; do not edit it). The
docs and `mod/*.sh` download the mod from that address. The old porttack.com/build-lab
pages are redirect pages that point here. The mod files that used to be served from
porttack.com/build-lab/mod no longer are.

Open: the standards widget was removed from the plan page and needs a decision.

Planned, not done: a browser option (a proxy so students need no client), possibly a
Luanti client fork, a submarine and ROV world. Each fork or proxy gets its own repo
beside this one.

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

## notes/

Eric keeps background here: handoff documents and context exported from other Claude
sessions (earlier chats, other accounts, other tools), and similar working material.
It is for Claude to read when a task needs the history behind a decision, such as why
something was built a certain way, what happened in class, or what he decided and why.

- It is background, not documentation and not a source of truth. A note is a snapshot
  from the day it was written, and its own "(verify)" marks are real. Check a claim
  against the code and the live pages before relying on it, and say so when a note and
  the code disagree.
- Do not edit these files, and do not copy their text into the site. If a note holds
  something worth publishing, write it fresh, in his voice, as a page.
- The folder is excluded from the Jekyll build (`exclude:` in `_config.yml`), so it is
  not served on the site. It is still in a public GitHub repo. Keep out of it:
  credentials, student information, and anything about named colleagues (names, drafted
  emails, who agreed to what). Read a new file in full before committing it. A file that
  has to stay local is listed in `.gitignore`: `BuildLabProjectHandoff26-12-21.md` is one,
  and an earlier version of it was pushed by mistake and removed from the history.
- Files are named by topic and date. Read the newest relevant one first.

## Licensing

- Code (`mod/`) is GPL 3 or later (changed from MIT on 2026-12-25, the day the repo went public: the mod calls VoxeLibre's GPL code at runtime, and GPL removes the derivative-work question). Every file in `mod/` carries an SPDX header. Original pages are CC BY-NC-SA 4.0. Pages adapted from other
  sources keep that source's licence. Each page declares `source:` if it is adapted.
- Competition manuals (MATE) are CC BY-NC-ND: never published here, only paraphrased
  with citations. Source documents live in a gitignored `attic/`.
- No ads, sponsor logos or donation links on teaching pages. No Luanti or VoxeLibre
  logo or textures until their licences have been checked.

## Local development

```
bundle exec jekyll build
bundle exec jekyll serve
```

`_config.yml` sets `port: 4020`, so serve needs no `--port` (learn uses 4010, never
4000). Never `pkill` a blanket "jekyll serve".

## Conventions

- Pages carry an HTML `DRAFT NOTES (delete before publishing)` comment saying which
  words are the author's, which are Claude's, and what was not checked.
- New pages go in `lessons/`, `docs/` or `materials/`, not the root, and every page sets a
  `permalink:`. The address comes from that, not from the folder.
- The name is "Luanti Lab". "Build Lab" survives only in identifiers that existing
  machines depend on (the `com.porttack.buildlab` service, marker lines in `new-world.sh`).
- Do not push without being asked. Commit only the files for the task at hand.
