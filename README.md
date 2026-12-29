# luanti-classroom

A Minecraft-like world for your class, built on the free, open-source
[Luanti](https://www.luanti.org/) engine and the VoxeLibre game: a class
roster, a building plot for each student, places with their own rules (creative,
ocean, survival, PvP, museum) reached from a hub, and staff tools. It runs on one
Mac with no Docker, or in a Docker container. Published at
[luanti-classroom.porttack.com](https://luanti-classroom.porttack.com).

| Folder | What it holds |
|---|---|
| `mod/classroom/` | The Lua mod: roster, plots, areas, portals, ocean, mobs, `/pregen` |
| `mod/*.sh` | `hub-local.sh` (run the hub on a Mac), `make-roster.sh`, `new-world.sh` |
| `mod/menubar/` | A Mac menu bar switch for the background server |
| `docker/` | The whole classroom in one Docker image, web players and dashboard included: `docker compose up -d --build` |
| `lessons/` | The plan, the units and the reference list |
| `docs/` | How the hub and dashboard work, and how to set up a server |
| `materials/` | Things used in class: run sheet, slides, handouts, rubric, cheat sheets |
| `tools/` | The teacher dashboard and telemetry |
| `index.md`, `assets/`, `_layouts/`, `_includes/` | The rest of the website |

Each page sets its own web address with `permalink:`, so a page can move between folders
without breaking a link. Open work is in [TODO.md](TODO.md). To try the hub without
installing anything, there is a [playable demo](https://porttack.github.io/luanti-demo/)
([its repo](https://github.com/porttack/luanti-demo)).

Moved here from [porttack.com](https://porttack.com) on 2026-12-25, with its history.

## Run it locally

```
bundle exec jekyll serve
```

Then open http://localhost:4020 (the port is set in `_config.yml`).

## Licence

The code in `mod/`, `tools/` and `docker/` is GPL 3 or later (full text in [mod/LICENSE.txt](mod/LICENSE.txt)). Original pages are CC BY-NC-SA 4.0. See [LICENSE](LICENSE).
