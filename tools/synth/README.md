# Synthetic Luanti clients for load testing

A client that speaks the real Luanti network protocol and draws nothing, so one Node process
can stand in for a hundred students. It joins a server, loads the definitions, acknowledges map
blocks, sends its position, and types chat commands. It needs Node 24 or later (it uses the
built-in zstd, WebSocket and UDP modules) and has no other dependencies.

| File | What it is |
|---|---|
| `synthclient.mjs` | The client: reliable packets, registration, the join sequence, media, map-block acks |
| `synth-one.mjs` | One client with a running commentary, for trying it against a server |
| `loadsynth.mjs` | Many clients at once, with the server's CPU and lag sampled and a summary at the end |
| `linkemu.mjs` | A TCP link emulator that sits between the clients and the proxy and caps bandwidth per player, adds delay, and models stalls |
| `srp_n2048.hex` | The 2048-bit prime for the password exchange (RFC 5054), copied from the engine's `util/srp.cpp` |

## Run it

Never against the server a class is using. Use a copy of the world on its own port.

    node synth-one.mjs Sy001 --port 30040                  # one client, 40 seconds
    node synth-one.mjs Sy002 --media                       # download every announced media file, like an empty cache
    node synth-one.mjs Sy003 --ws ws://127.0.0.1:7777/ --dial 30000    # through the lwproxy bridge

    node loadsynth.mjs --server-log PATH/server.log --first 11 --count 50 --stagger 150 --hold 20 --active 30
    node loadsynth.mjs ... --active 0        # only log in and stand in the hub
    node loadsynth.mjs ... --media           # every client starts with an empty media cache

Every client **creates a new account** (`SyNNN`, password `pw-SyNNN`), so:

- Put the names on the server's roster first (for example `Sy001 12` for each, with a computer number
  if you want `/spot` to work), and restart the server so it reads the roster.
- Use a different `--first` for every run. A name that already exists is refused. To reuse names,
  delete the accounts from the scratch world's `auth.sqlite` and `players.sqlite`.
- Set `max_users` above the number of clients. Clients send a disconnect when they finish, so the
  server does not keep them as ghosts.

For the lag column, the server needs a logging mod that prints `DIAG LOAD players=N lag=X` every
few seconds (`core.get_server_max_lag()`); without it the lag line is empty.

## What it measures, and what it does not

It measures how the **server and the proxy** hold up: CPU, memory, lag, how long each client takes to
become ready, how much data goes out, and how much of the reliable traffic is retransmission.

It does not measure the browser. A real browser client uses about 1 GB of memory and a lot of CPU, which
is a property of the student's device and not of the server. It does not decode map blocks, does not
run the game, cannot log in to an account that already exists (that needs the full SRP-6a exchange),
and wanders only roughly. All clients share one machine and one event loop, so at very high rates the
clients themselves could be slow to answer; `loadsynth.mjs` prints how late its own event loop ran so
you can tell. The numbers from the same machine as the server are pessimistic, because the clients take
CPU from it.

The protocol version it announces (min 37, max 54) matches the 5.18 engine. A server with
`strict_protocol_version_checking = true` refuses anything lower than its own latest version.

## Through the proxy, one connection or three

    node loadsynth.mjs ... --ws  ws://127.0.0.1:7777/ --dial 30000    # one WebSocket per client
    node loadsynth.mjs ... --ws3 ws://127.0.0.1:7777/ --dial 30000    # three, one per Luanti channel (needs the DIALCH proxy)
    node loadsynth.mjs ... --ping 1000                                # time a /status reply every second

To test a slow link, start the emulator and point the clients at it instead of the proxy:

    node linkemu.mjs --listen 7790 --target 127.0.0.1:7777 --kbps 1000 --delay 20 --mode fair
    node loadsynth.mjs ... --ws ws://127.0.0.1:7790/ --dial 30000

`--ping` reports the median and tail of the chat round trip, and the bytes received on each Luanti channel.
The emulator is a model: it caps bandwidth and can freeze a connection to stand in for loss and recovery.
It does not reproduce a real Wi-Fi network.

