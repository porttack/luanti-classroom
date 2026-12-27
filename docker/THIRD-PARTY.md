# What is in the Luanti Classroom image

The image puts other people's work together with the classroom mod and teacher
dashboard. Each part keeps its own licence. The licence texts are in the image under
`/usr/local/share/classroom/licenses/`, and the game carries its own in its folder.

## This project

| Part | Licence | Source |
|---|---|---|
| Classroom mod, teacher dashboard, Docker files. Copyright (C) 2026 Eric Brown | GPL 3.0 or later | <https://github.com/porttack/luanti-classroom> |

## The server and the game

| Part | Version | Licence | Source |
|---|---|---|---|
| Luanti | 5.18.1 | LGPL 2.1 or later. Textures and sounds CC BY-SA 3.0 and 4.0, with a few others named in its `LICENSE.txt` | <https://github.com/luanti-org/luanti/tree/5.18.1> |
| VoxeLibre | 0.92.4 | Code GPL 3.0 or later. Textures and sounds mostly CC BY-SA 3.0 and 4.0. See `LEGAL.md`, `CREDITS.md` and each mod's folder | <https://content.luanti.org/packages/Wuzzy/mineclone2/> |

VoxeLibre is by Lizzy Fleckenstein, Wuzzy, davedevils and many others. Its textures are
based on the Pixel Perfection resource pack by XSSheep (CC BY-SA 4.0).

The image built with `MUSIC=1` also carries the game's music, by Dark Reaven Music
(CC BY-SA 3.0), Jester, Exhale and Tim Unwin, Diminixed and Herowl (CC BY-SA 4.0), and
jukebox tracks by SoundHelix, Jordach and HeroOfTheWinds (CC0), mactonite (CC BY) and
Tom Peter (CC BY-SA 3.0).

## The browser game

A fork of paradust7's `minetest-wasm`, compiled from the commits named in the
`Dockerfile`, with `classroom-engine.patch` applied to the engine.

| Part | Licence |
|---|---|
| Launcher and build scripts (porttack/luanti-wasm) | MIT |
| Luanti engine (paradust7/luanti) | LGPL 2.1 or later |
| IrrlichtMt | zlib style |
| Lua, lua-bitop, lstrpack | MIT |
| mini-gmp | LGPL 3.0 or GPL 2.0 |
| OpenSSL 1.1.1n | OpenSSL and SSLeay licences |
| curl 7.82.0 | curl licence (MIT style) |
| libarchive 3.6.1, libzip 1.11.4, zstd | BSD |
| webshims | see its licence file |
| Emscripten runtime | MIT or University of Illinois |
| SDL2, zlib | zlib |
| libpng | libpng licence |
| libjpeg | Independent JPEG Group licence |
| FreeType | FreeType licence |
| libogg, libvorbis | BSD |
| SQLite | public domain |
| xterm.js | MIT |
| Arimo, Cousine and Droid Sans Fallback fonts | Apache 2.0 |

Source: <https://github.com/porttack/luanti-wasm>. `fetch_sources.sh` there names every
library and engine commit.

Acknowledgements that these licences ask for:

- This product includes software developed by the OpenSSL Project for use in the
  OpenSSL Toolkit (<http://www.openssl.org/>).
- This product includes cryptographic software written by Eric Young
  (eay@cryptsoft.com).
- This software is based in part on the work of the Independent JPEG Group.
- Portions of this software are copyright (c) The FreeType Project
  (<https://www.freetype.org>). All rights reserved.

## The web proxy

lwproxy, by paradust7 (MIT), from <https://github.com/porttack/lwproxy>. The Rust
libraries compiled into it are under permissive licences, mostly MIT or Apache 2.0.
Their texts are in `licenses/rust/`.

## The system underneath

The image is built on the official Luanti image, which is Alpine Linux, plus `tzdata`,
`nodejs` and `openssl`. `licenses/alpine-packages.txt` lists every package and its
licence. Some are GPL, BusyBox among them. Alpine publishes the source and build recipe
for each at <https://gitlab.alpinelinux.org/alpine/aports>, branch `3.24-stable`.

## Getting the source

```
docker build -f docker/Dockerfile --target sources --output type=local,dest=sources .
```

That writes the Luanti server source and the browser game's source, with every library
it was built from, into a `sources/` folder.
