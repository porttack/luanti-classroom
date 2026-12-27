# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Eric Brown
#
# The hub world as a Docker image: Luanti, the VoxeLibre game and the classroom mod.
# Build it from the repo root:
#
#   docker build -f docker/Dockerfile -t luanti-classroom .
#
# The game's download address and checksum, the world file and the server settings
# are all read from mod/hub-local.sh, so the Mac script and this image stay the same.

ARG LUANTI_VERSION=5.18.1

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
      org.opencontainers.image.description="A Luanti server with VoxeLibre and the classroom mod" \
      org.opencontainers.image.source="https://github.com/porttack/luanti-classroom" \
      org.opencontainers.image.licenses="GPL-3.0-or-later"
USER root
# tzdata so that TZ works and the logs show local time
RUN apk add --no-cache tzdata
COPY --from=files /build/mineclone2 /usr/local/share/classroom/games/mineclone2
COPY --from=files /build/minetest.conf /build/world.mt /usr/local/share/classroom/
COPY mod/classroom /usr/local/share/classroom/mods/classroom
COPY mod/make-roster.sh /usr/local/share/classroom/
COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/classroom-server
COPY --chmod=755 docker/make-roster /usr/local/bin/make-roster
ENV LUANTI_GAME_PATH=/usr/local/share/classroom/games \
    LUANTI_MOD_PATH=/usr/local/share/classroom/mods \
    LUANTI_USER_PATH=/tmp/luanti
USER minetest
# the base image already declares this folder as a volume
WORKDIR /var/lib/minetest
EXPOSE 30000/udp
ENTRYPOINT ["classroom-server"]
CMD []
