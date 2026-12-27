# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Eric Brown
#
# The whole classroom in one Docker image: the Luanti server, the VoxeLibre game, the
# classroom mod, the browser game, the proxy that lets web players in, and the teacher
# dashboard.
# Build it from the repo root:
#
#   docker build -f docker/Dockerfile -t luanti-classroom .
#
# The browser game and the proxy are compiled from forks, at the commits named below.
# The first build takes a while because of that.
#
# The game's download address and checksum, the world file and the server settings
# are all read from mod/hub-local.sh, so the Mac script and this image stay the same.

ARG LUANTI_VERSION=5.18.1

# ---- the browser game (porttack/luanti-wasm, a fork of paradust7/minetest-wasm)
# WebAssembly is the same on every computer, so it is built once, on the building machine.
FROM --platform=$BUILDPLATFORM ubuntu:22.04 AS web
ARG WASM_REPO=https://github.com/porttack/luanti-wasm.git
ARG WASM_REF=127a23f5d9412b28b73b2a4841f3ec3c0ae46634
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive TZ=Etc/UTC apt-get install -y \
      wget python3 git build-essential cmake tclsh zip unzip zstd gettext ca-certificates \
 && rm -rf /var/lib/apt/lists/*
RUN git clone -q "$WASM_REPO" /w && git -C /w checkout -q "$WASM_REF"
WORKDIR /w
RUN ./install_emsdk.sh
# the classroom patch changes the game itself: one plain Exit, and the teacher's sound switch
RUN bash -c 'source common.sh && emcc --clear-cache --clear-ports' \
 && ./fetch_sources.sh \
 && git -C sources/luanti apply ../../classroom-engine.patch
RUN ./build_zstd.sh && ./build_libarchive.sh && ./build_webshims.sh
RUN ./build_openssl.sh && ./build_curl.sh && ./build_libzip.sh
RUN ./build_luanti.sh
# index.html is the whole game with a launcher of its own; the class only needs classroom.html
RUN ./build_fsroot.sh && ./build_www.sh && rm -f www/index.html www/preview.png

# ---- the proxy (porttack/lwproxy, a fork of paradust7/lwproxy)
FROM rust:1.95-alpine AS proxy
ARG PROXY_REPO=https://github.com/porttack/lwproxy.git
ARG PROXY_REF=7b2ea9f0c2a6f64a34d1f21d29def3eeb4a49181
RUN apk add --no-cache build-base cmake perl git
RUN git clone -q "$PROXY_REPO" /p && git -C /p checkout -q "$PROXY_REF"
WORKDIR /p
RUN cargo build --release --locked


# ---- licence texts, gathered from the sources the two programs were built from
FROM web AS web-notices
RUN set -eu; out=/notices/browser-game; mkdir -p $out; \
    l=sources/luanti; \
    mkdir $out/luanti; cp $l/LICENSE.txt $l/COPYING.LESSER $l/doc/lgpl-2.1.txt $out/luanti/; \
    cp $l/irr/LICENSE $out/luanti/irrlicht-LICENSE; \
    cp $l/lib/lua/COPYRIGHT $out/luanti/lua-COPYRIGHT; \
    cp $l/lib/lstrpack/LICENSE.txt $out/luanti/lstrpack-LICENSE; \
    cp $l/fonts/*LICENSE.txt $out/luanti/; \
    for t in openssl-3.5.10.tar.gz:LICENSE.txt curl-7.82.0.tar.bz2:COPYING libarchive-3.6.1.tar.xz:COPYING libzip-1.11.4.tar.xz:LICENSE; do \
      name=${t%%.tar*}; file=${t##*:}; tar -xOf sources/${t%:*} $name/$file > $out/$name-$file; \
    done; \
    cp sources/zstd/LICENSE $out/zstd-LICENSE; \
    cp sources/webshims/LICENSE $out/webshims-LICENSE; \
    cp sources/xterm/LICENSE.* $out/; \
    cp emsdk/upstream/emscripten/LICENSE $out/emscripten-LICENSE; \
    p=emsdk/upstream/emscripten/cache/ports; \
    cp $p/freetype/*/docs/FTL.TXT $out/freetype-FTL.TXT; \
    cp $p/libjpeg/*/README $out/libjpeg-README; \
    cp $p/libpng/*/LICENSE $out/libpng-LICENSE; \
    cp $p/ogg/*/COPYING $out/libogg-COPYING; \
    cp $p/vorbis/*/COPYING $out/libvorbis-COPYING; \
    cp $p/sdl2/*/LICENSE.txt $out/SDL2-LICENSE.txt; \
    cp $p/zlib/*/LICENSE $out/zlib-LICENSE

FROM proxy AS proxy-notices
RUN set -eu; out=/notices/rust; mkdir -p $out; \
    for d in $CARGO_HOME/registry/src/*/*/; do \
      name=$(basename $d); \
      for f in $d/LICENSE* $d/COPYING* $d/NOTICE* $d/COPYRIGHT*; do \
        if [ -f "$f" ]; then mkdir -p $out/$name; cp "$f" $out/$name/; fi; \
      done; \
      if [ ! -d $out/$name ]; then \
        mkdir -p $out/$name; grep -m1 '^license' $d/Cargo.toml > $out/$name/LICENCE-NAMED-IN-CARGO.toml; \
      fi; \
    done

# ---- the source of the LGPL parts, to publish beside an image. Built only when asked for:
#   docker build -f docker/Dockerfile --target sources --output type=local,dest=sources .
FROM web AS source-pack
RUN set -eu; mkdir /out; \
    tar -czf /out/browser-game-sources.tar.gz --exclude=.git --exclude=./emsdk --exclude=./build --exclude=./www -C /w .; \
    wget -q -O /out/luanti-5.18.1.tar.gz https://github.com/luanti-org/luanti/archive/refs/tags/5.18.1.tar.gz

FROM scratch AS sources
COPY --from=source-pack /out/ /


FROM ghcr.io/luanti-org/luanti:${LUANTI_VERSION} AS files
USER root
# MUSIC=1 keeps the game's background music and jukebox discs, about 47 MB.
ARG MUSIC=0
WORKDIR /build
COPY mod/hub-local.sh .
RUN set -eu; \
    url=$(sed -n 's/^game_url="\(.*\)"$/\1/p' hub-local.sh); \
    sha=$(sed -n 's/^game_sha="\(.*\)"$/\1/p' hub-local.sh); \
    wget -q -O game.zip "$url"; \
    echo "$sha  game.zip" | sha256sum -c -; \
    unzip -q game.zip; \
    rm game.zip; \
    if [ "$MUSIC" != 1 ]; then \
      rm -rf mineclone2/menu/theme.ogg mineclone2/mods/PLAYER/mcl_music/sounds mineclone2/mods/ITEMS/mcl_jukebox/sounds; \
    fi; \
    sed -n "/minetest.conf\" <<'EOF'\$/,/^EOF\$/p" hub-local.sh | sed '1d;$d' > minetest.conf; \
    sed -n "/world.mt\" <<'EOF'\$/,/^EOF\$/p" hub-local.sh | sed '1d;$d' > world.mt; \
    grep -q '^classroom_hub = true$' minetest.conf; \
    grep -q '^gameid = mineclone2$' world.mt; \
    mkdir luanti-licences; \
    for f in LICENSE.txt COPYING.LESSER; do \
      wget -q -O luanti-licences/$f https://raw.githubusercontent.com/luanti-org/luanti/5.18.1/$f; \
    done

FROM ghcr.io/luanti-org/luanti:${LUANTI_VERSION}
LABEL org.opencontainers.image.title="Luanti Classroom" \
      org.opencontainers.image.description="A Luanti classroom: server, VoxeLibre, classroom mod, browser game and teacher dashboard" \
      org.opencontainers.image.source="https://github.com/porttack/luanti-classroom"
USER root
# tzdata so that TZ works and the logs show local time, node for the dashboard,
# openssl to make a certificate on the first start
RUN apk add --no-cache tzdata nodejs openssl
COPY --from=files /build/mineclone2 /usr/local/share/classroom/games/mineclone2
COPY --from=files /build/minetest.conf /build/world.mt /usr/local/share/classroom/
COPY mod/classroom /usr/local/share/classroom/mods/classroom
COPY mod/make-roster.sh /usr/local/share/classroom/
COPY --from=proxy /p/target/release/lwproxy /usr/local/bin/lwproxy
COPY --from=proxy /p/LICENSE /usr/local/share/classroom/licenses/lwproxy.txt
COPY --from=web /w/LICENSE /usr/local/share/classroom/licenses/luanti-wasm.txt
COPY --from=files /build/luanti-licences /usr/local/share/classroom/licenses/luanti-server
COPY --from=web-notices /notices/ /usr/local/share/classroom/licenses/
COPY --from=proxy-notices /notices/ /usr/local/share/classroom/licenses/
COPY mod/LICENSE.txt /usr/local/share/classroom/licenses/classroom-GPL-3.0.txt
COPY docker/THIRD-PARTY.md /usr/local/share/classroom/licenses/
RUN apk list --installed 2>/dev/null | sort > /usr/local/share/classroom/licenses/alpine-packages.txt
# the server writes the page's settings here when it starts
COPY --from=web --chown=minetest:minetest /w/www /usr/local/share/classroom/web
# web players receive the game's art from this server, so the credits are there too
COPY docker/THIRD-PARTY.md /usr/local/share/classroom/web/credits.txt
COPY tools/dashboard/server.mjs tools/dashboard/auth.mjs tools/dashboard/commands.mjs \
     tools/dashboard/gameauth.mjs tools/dashboard/notes.mjs tools/dashboard/srp_n2048.hex \
     /usr/local/share/classroom/dashboard/
COPY tools/dashboard/public/index.html /usr/local/share/classroom/dashboard/public/
COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/classroom-server
COPY --chmod=755 docker/make-roster /usr/local/bin/make-roster
ENV LUANTI_GAME_PATH=/usr/local/share/classroom/games \
    LUANTI_MOD_PATH=/usr/local/share/classroom/mods \
    LUANTI_USER_PATH=/tmp/luanti
USER minetest
# the base image already declares this folder as a volume
WORKDIR /var/lib/minetest
# app players (UDP), web players (TCP), teacher dashboard
EXPOSE 30000/udp 30000/tcp 30067/tcp
ENTRYPOINT ["classroom-server"]
CMD []
