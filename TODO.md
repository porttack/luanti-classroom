# TODO

Open work. Things to explore in class are on the
[ideas page](https://luanti-classroom.porttack.com/lessons/ideas/) instead.

This repo is public. No student names, credentials or anything about colleagues here.

## Plans to write

- [ ] **Docker.** `docker/` builds one image with everything, on the official Alpine image
  (a terrain benchmark on 2026-12-26 found Ubuntu 26.04 about 7% faster, which did not
  seem worth the size). Still to do: try it with a class, on a Linux server and with a
  real certificate, publish the image to a registry, and perhaps offer smaller images of
  the parts back upstream.
- [ ] **Roster in the dashboard.** Upload a class list, and add and delete students there.
  A teacher should never have to see or edit `roster.txt`, or know about `class.txt`
  (on a Mac, a `class.txt` left in place rebuilds the roster on every run).
- [ ] **One command for Docker.** Bringing up the server should be a single short command:
  no clone, no build, no folder to prepare. It needs a published image, so the licence
  question below comes first.
- [ ] **Stopping during the first floor build.** A server told to stop while it is still
  building the floors for the first time hangs until it is killed. The next start finishes
  the job. Seen in Docker; check the Mac script too, and find out whether it is the mod or
  Luanti.
- [ ] **The teacher pane on a first sign-in.** In the browser game it does not open the very
  first time a teacher signs in, because the page asks about the account before the game has
  made it. The page (in the `luanti-wasm` fork) should ask again a few times.
- [ ] **One address for the page and the dashboard.** Have the proxy (`lwproxy`) pass
  `/dashboard/` through to the dashboard, so there is one port, one certificate warning
  and nothing extra to open. It needs a change in the proxy fork, and the proxy has to
  pass on each visitor's address so the wrong-password lockout stays per person.
- [ ] **Publish the image.** The workflow is written (Actions, "Classroom image", run by
  hand). Rehearse it with "publish" unticked, run it for real, make the package public on
  GitHub (that cannot be undone), then put the one-line `docker run` on the Docker page.
- [ ] **Credits on the sign-in page.** Web players can read them at `/credits.txt`; add a
  link on the page (in the `luanti-wasm` fork).
- [ ] **Licence notices for `luanti-demo`.** It serves the same browser game and game art, with
  short credits and no licence texts, and the repo has no licence for its own files.
- [ ] **OpenSSL in the browser game** is 1.1.1n, which no longer gets updates.
- [ ] **Textures and sounds over HTTPS.** They now come over the game's own connection,
  which for a browser player is UDP carried through the proxy. Fetching them as ordinary
  files might make a first join much quicker, and porttack.com or a CDN could serve them.
  Luanti's `remote_media` setting does this for app players. In the browser game those
  requests still go through the proxy, so the page (in the `luanti-wasm` fork) would have
  to fetch the files itself. Time a first join before building anything.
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
