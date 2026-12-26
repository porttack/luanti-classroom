-- SPDX-License-Identifier: GPL-3.0-or-later
-- Copyright (C) 2026 Eric Brown

-- classroom telemetry: a line in the server log every 30 seconds, so that a bad class period
-- can be worked out afterwards.
--
--   [classroom] TELEMETRY {"t":..,"players":..,"lag_max":..,"step_avg_ms":..,"step_max_ms":..,
--                          "entities":..,"lua_mb":..,"rtt_ms":{"p50":..,"p90":..,"max":..},"uptime":..}
--
--   lag_max      the server's own report of its worst lag, in seconds
--   step_*       how long the server took per step over the 30 seconds. A step is 0.09 s by default,
--                so an average much above that means the server is behind
--   entities     mobs and other entities the mods have made
--   rtt_ms       round trip from the server to each player's connection. With the browser proxy this is
--                the round trip to the proxy on the same machine, so it stays near zero. The proxy
--                logs the round trip to the browsers (see tools/telemetry).
--
-- It never writes a player's name. The log line is the only output.
--
--   classroom_telemetry_interval = 30    seconds between lines; 0 turns it off

return function(C)
	local INTERVAL = tonumber(core.settings:get("classroom_telemetry_interval")) or 30
	if INTERVAL <= 0 then
		return
	end

	local steps, step_sum, step_max = 0, 0, 0
	core.register_globalstep(function(dtime)
		steps = steps + 1
		step_sum = step_sum + dtime
		if dtime > step_max then step_max = dtime end
	end)

	local function percentile(sorted, p)
		if #sorted == 0 then return 0 end
		return sorted[math.min(#sorted, math.floor(#sorted * p) + 1)]
	end

	local function sample()
		local rtts = {}
		local players = core.get_connected_players()
		for _, player in ipairs(players) do
			local info = core.get_player_information(player:get_player_name())
			if info and info.avg_rtt then
				rtts[#rtts + 1] = math.floor(info.avg_rtt * 1000)
			end
		end
		table.sort(rtts)
		local entities = 0
		for _ in pairs(core.luaentities) do entities = entities + 1 end
		local line = string.format(
			'TELEMETRY {"t":%d,"players":%d,"lag_max":%.3f,"step_avg_ms":%d,"step_max_ms":%d,"entities":%d,"lua_mb":%d,"rtt_ms":{"p50":%d,"p90":%d,"max":%d},"uptime":%d}',
			os.time(), #players, core.get_server_max_lag() or 0,
			steps > 0 and math.floor(step_sum / steps * 1000) or 0, math.floor(step_max * 1000),
			entities, math.floor(collectgarbage("count") / 1024),
			percentile(rtts, 0.5), percentile(rtts, 0.9), rtts[#rtts] or 0,
			math.floor(core.get_server_uptime()))
		steps, step_sum, step_max = 0, 0, 0
		core.log("action", "[classroom] " .. line)
	end

	local function schedule()
		core.after(INTERVAL, function()
			sample()
			schedule()
		end)
	end
	schedule()
end
