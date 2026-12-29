# TODO

Open work. Things to explore in class are on the
[ideas page](https://luanti-classroom.porttack.com/lessons/ideas/) instead.

This repo is public. No student names, credentials or anything about colleagues here.

## Plans to write

- [ ] **Block coding for students.** Plan in `plans/blocks.md`. Nothing built.
- [ ] **Docker.** `docker/` builds one image with everything, on the official Alpine image
  (a terrain benchmark on 2026-12-26 found Ubuntu 26.04 about 7% faster, which did not
  seem worth the size). Still to do: try it with a class, on a Linux server and with a
  real certificate, publish the image to a registry, and perhaps offer smaller images of
  the parts back upstream.
- [ ] **One command for Docker.** Written: `docker/published.yaml`, a publish step in the
  image workflow, and the command on the Docker page, marked "Not published yet". It works
  from a temporary registry. It needs the image published.
- [ ] **Restore a Docker backup.** For the one-command start, write up and test how to put
  a copied data folder back. The files have to belong to the server's account again.
- [ ] **Stopping during the first floor build.** A server told to stop while it is still
  building the floors for the first time hangs until it is killed. The next start finishes
  the job. Seen in Docker; check the Mac script too, and find out whether it is the mod or
  Luanti.
- [ ] **Publish the image.** The workflow is written (Actions, "Classroom image", run by
  hand). Rehearse it with "publish" unticked, run it for real, make the package public on
  GitHub (that cannot be undone), try the one command on a Mac and on Windows, then delete
  the "Not published yet" line on the Docker page.
- [ ] **Licence notices for `luanti-demo`.** It serves the same browser game and game art, with
  short credits and no licence texts, and the repo has no licence for its own files.
- [ ] **Textures and sounds over HTTPS.** They now come over the game's own connection,
  which for a browser player is UDP carried through the proxy. Fetching them as ordinary
  files might make a first join much quicker, and porttack.com or a CDN could serve them.
  Luanti's `remote_media` setting does this for app players. In the browser game those
  requests still go through the proxy, so the page (in the `luanti-wasm` fork) would have
  to fetch the files itself. Time a first join before building anything. The browser game
  also does not check certificates (a setting in the upstream web port), which would need
  looking at first.
- [ ] **Packaging.** A macOS install dmg and a Homebrew recipe. Eventually pull requests upstream (from the `classroom` branches of the
  `luanti-wasm` and `lwproxy` forks). Decide first what goes in the package, and check the
  licences of everything it redistributes.
- [ ] **Caching the playable demo.** It already keeps the engine and game in the browser
  after the first visit, which downloads about 52 MB. Decide what to fix: that first
  download, a whole class arriving at once, or GitHub Pages limits.

## To decide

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
