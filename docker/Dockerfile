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
ARG WASM_REF=6009cc2496b86eef62e5a7e70c7c823cd218c69f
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
ARG PROXY_REF=61e99ff54c56bbee39bb313ed32cb1f7ee6be5fe
RUN apk add --no-cache build-base cmake perl git
RUN git clone -q "$PROXY_REPO" /p && git -C /p checkout -q "$PROXY_REF"
WORKDIR /p
RUN cargo build --release --locked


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
    grep -q '^gameid = mineclone2$' world.mt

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
# the server writes the page's settings here when it starts
COPY --from=web --chown=minetest:minetest /w/www /usr/local/share/classroom/web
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
