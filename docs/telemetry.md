---
layout: page
title: "Luanti Lab: Telemetry"
permalink: /telemetry/
---

<!-- DRAFT NOTES (delete before publishing)
Written by Claude from the code and one test run, 2026-12-25. Eric's words: none yet.
Not checked: a real class. The numbers in the example come from 40 simulated students on one Mac.
Open: the browser side (what the student's own page sees) is not logged; the link to the browser proxy is a draft. -->

When a class goes badly, "it was slow" is not enough to fix anything. The server and the browser proxy each write one line to their log every 30 seconds, and a small script turns the two logs into a table with one row per minute. Neither log holds a student's name.

## What gets written

**The server** (the `classroom` mod, `telemetry.lua`) adds a `TELEMETRY` line to the Luanti log, normally `~/luanti-hub/server.log`:

| Field | Meaning |
|---|---|
| `players` | students online |
| `lag_max` | the server's own report of its worst lag, in seconds |
| `step_avg_ms`, `step_max_ms` | how long the server took per step. The target is 90 ms. An average well above that means the server is behind |
| `entities` | mobs and other entities the mods have made |
| `lua_mb` | memory used by the mods |
| `rtt_ms` | round trip from the server to each connection. With the browser proxy on the same machine this stays near zero |

Set `classroom_telemetry_interval` in `minetest.conf` to change the 30 seconds. `0` turns it off.

**The browser proxy** ([lwproxy](https://github.com/porttack/lwproxy), `classroom` branch) adds `STATS` lines to its own log, and a `LINK` line for each student's connection when it closes:

| Field | Meaning |
|---|---|
| `links` | browser connections open |
| `to_browser_kb`, `from_browser_kb` | data sent to the browsers and received from them, since the last line |
| `rtt_avg_ms` | round trip to the browsers: the median, the 90th percentile and the worst of the connections' running averages. It is the time from sending a packet to the browser's acknowledgement, so it includes time spent waiting in the proxy's queue |
| `queue_peak_kb` | the most data waiting for one browser's link since the last line |
| `dups` | repeated packets dropped (only with `local_acks`) |
| `acks_held`, `unreliable_dropped` | what the proxy did when a link fell behind (only with `local_acks`) |
| `worst` | the three connections with the highest round trip, by address |

`stats_interval_secs` in the proxy's settings file changes the interval. `0` turns it off. The `LINK` line has the address of the student's device and the connection's totals, so a single slow Chromebook shows up by its address.

## Reading the logs

    cd tools/telemetry
    node summarize.mjs --server ~/luanti-hub/server.log --proxy ~/lwproxy/proxy.log --from 10:05 --to 10:55

It needs Node. It prints a table like this one, from a test with 40 simulated students on 600 kbit/s links:

     time  players    links    lag s step avg ms step max ms   Lua MB   MB out      dup     held  dropped queue KB  rtt p50  rtt p90  rtt max
    21:53       40       40     1.47       72      208      298       38        0        0        0       32     2770     4550     5137
    21:54       40       40     0.73       53      132      154       36        0        0        0        2       26       26       27

Under the table it lists anything worth a look, and the slowest connections by address. The first row is the class arriving: everyone downloads the world at once, so the round trip is seconds. The second row is the class settled.

## What the patterns mean

- **Lag and step time high, round trip low.** The server is the problem. Check the mobs (`/mobs`) and the Mac's load.
- **Lag low, round trip high for a few connections, queue high.** Those students' connections cannot keep up. The addresses at the bottom of the summary say whose.
- **Round trip high for everyone, only in the first minute or two.** The class downloaded the world together. Expected. If it lasts all period, the Wi-Fi is the limit.
- **Many connections that last under a minute.** Students are reloading the page or losing the network.
- **Everything looks fine and students still complain.** The logs only see the server and the proxy. They do not see the browser's own frame rate, which is what a slow Chromebook usually suffers from.

## What it does not record

- Anything inside the student's browser: frame rate, memory, a page that crashed.
- The Mac's own CPU and memory. Check Activity Monitor during the period, or run `top -l 1` once a minute alongside.
- Player names. The logs hold addresses of the students' devices, which are on the school network. They stay on the server Mac. Do not post them.
