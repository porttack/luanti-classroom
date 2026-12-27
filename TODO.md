# TODO

Open work. Things to explore in class are on the
[ideas page](https://luanti-classroom.porttack.com/lessons/ideas/) instead.

This repo is public. No student names, credentials or anything about colleagues here.

## Plans to write

- [ ] **Docker.** The game server image is in `docker/`, on the official Alpine image
  (a terrain benchmark on 2026-12-26 found Ubuntu 26.04 about 7% faster, which did not
  seem worth the size). Still to do: join it with a real client, try it on a Linux
  server, add the dashboard, publish the image to a registry, web players.
- [ ] **Web players in Docker.** Publish builds of the browser game (`luanti-wasm`) and
  the proxy (`lwproxy`) from the forks so the image can fetch them, add the proxy to
  `compose.yaml`, and settle the certificate students' browsers will trust.
- [ ] **Packaging.** A macOS install dmg and a Homebrew recipe. Eventually pull requests upstream (from the `classroom` branches of the
  `luanti-wasm` and `lwproxy` forks). Decide first what goes in the package, and check the
  licences of everything it redistributes.
- [ ] **Caching the playable demo.** It already keeps the engine and game in the browser
  after the first visit, which downloads about 52 MB. Decide what to fix: that first
  download, a whole class arriving at once, or GitHub Pages limits.

## To decide

- [ ] "Build Lab" or "Luanti Lab". Page titles, the server message and the world name
  still say Build Lab.
- [ ] A licence for `luanti-demo`.
- [ ] The standards widget on the plan page, removed for now.
- [ ] Whether the capstone rubric gets an eighth row for how the team worked together.

## To test with real clients

- [ ] Closing and reopening worlds, "Look only", teams and team roles from the dashboard.
- [ ] The notebook (`/notes`) and "Open on their screens".
- [ ] Capture the flag with a class.
- [ ] Walking into each gate by hand.

## To write or update

- [ ] Move Day 1 to the hub world. The run sheet, slides, spot finder and creative task
  still have students join the older server and type `/teleport` with a number worked out
  from their computer number. In the hub they walk through a gate or type `/spot`. The
  plan page also links to the older setup.
- [ ] Step-by-step setup for web players on a Mac.
- [ ] Cheat sheets. They predate notes, teams, roles and the more forgiving web sign-in.
- [ ] Learning goals, materials, facilitator notes and exit tickets for the units after Day 1.
- [ ] Standards alignment for the newer lessons (carrier files live in the learn repo).
- [ ] Reword the draft pages in my own voice, then delete their DRAFT NOTES.
- [ ] Revise the blog post on porttack.com after the first weeks of class.
