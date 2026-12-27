-- SPDX-License-Identifier: GPL-3.0-or-later
-- Copyright (C) 2026 Eric Brown

-- Capture the flag, in a class's PvP area. The teacher starts it from the dashboard for one
-- class. Each team that has students in the class gets a base with its flag on a pole and a
-- tall coloured beam above it, 60 blocks from the middle of the area, spread in a ring.
--
--   Take a flag: punch another team's flag while it is at its base.
--   Score:       carry it to your own base while your own flag is home.
--   Tag:         hitting a player on another team does no damage. It sends them back to their
--                own base, and if they carry a flag it goes home. Hits on a teammate do nothing.
--   Win:         first team to the goal (3 by default).
--
-- A carrier who dies or leaves also sends the flag home. The game is kept in memory, so a
-- server restart ends it, and the flags that were standing are removed a few seconds after
-- the server starts. Nothing here costs a student health.

return function(C)
	local store = core.get_mod_storage()
	local RING = 60 -- how far each base is from the middle of the area
	local BEAM = 9 -- height of the beam above the flag
	local LAND_SEARCH = 40 -- how far a base may move to find dry ground
	local TAG_SAFE_S = 3 -- a tagged player cannot be tagged again at once

	-- The flag and the beam, one pair of nodes for each team colour.
	for i, t in ipairs(C.TEAMS) do
		local tile = "blank.png^[noalpha^[colorize:" .. t.color .. ":255"
		core.register_node("classroom:flag_" .. i, {
			description = t.name .. " flag",
			drawtype = "nodebox",
			node_box = { type = "fixed", fixed = {
				{ -0.06, -0.5, -0.06, 0.06, 0.5, 0.06 },
				{ 0.06, 0.05, -0.02, 0.5, 0.45, 0.02 },
			} },
			tiles = { tile },
			paramtype = "light",
			light_source = 8,
			sunlight_propagates = true,
			walkable = false,
			diggable = false,
			groups = { not_in_creative_inventory = 1, immortal = 1 },
			on_blast = function() end,
			on_punch = function(pos, node, puncher)
				if puncher and puncher:is_player() then
					C.ctf_punch_flag(puncher, i)
				end
			end,
		})
		core.register_node("classroom:beam_" .. i, {
			description = t.name .. " beam",
			drawtype = "nodebox",
			node_box = { type = "fixed", fixed = { { -0.04, -0.5, -0.04, 0.04, 0.5, 0.04 } } },
			tiles = { tile },
			paramtype = "light",
			light_source = 10,
			sunlight_propagates = true,
			walkable = false,
			pointable = false,
			diggable = false,
			groups = { not_in_creative_inventory = 1, immortal = 1 },
			on_blast = function() end,
		})
	end

	local games = {} -- class number -> game
	local carrying = {} -- player name -> { game = g, flag = team number }
	local huds = {}
	local immune = {} -- player name -> time until which a tag does nothing

	local function dist2(a, b)
		return (a.x - b.x) ^ 2 + (a.z - b.z) ^ 2 + (a.y - b.y) ^ 2
	end

	local function tell(g, text)
		local msg = core.colorize("#ffdd55", "[Capture the flag] ") .. text
		for _, p in ipairs(core.get_connected_players()) do
			local n = p:get_player_name()
			if C.class_of(n) == g.class or C.is_staff(n) then
				core.chat_send_player(n, msg)
			end
		end
	end

	local function team_name(i)
		return C.TEAMS[i].name
	end

	local function nametag(player, flag)
		local name = player:get_player_name()
		player:set_nametag_attributes({ text = flag and (name .. " [" .. team_name(flag) .. " flag]") or name })
	end

	local function show_hud(player, flag)
		local name = player:get_player_name()
		if huds[name] then
			player:hud_remove(huds[name])
			huds[name] = nil
		end
		if flag then
			huds[name] = player:hud_add({
				type = "text", position = { x = 0.5, y = 0.15 }, alignment = { x = 0, y = 0 },
				text = "You have the " .. team_name(flag) .. " flag! Run to your own base.",
				number = 0xffdd55, size = { x = 2, y = 2 },
			})
		end
	end

	local function put_flag(g, i)
		local b = g.base[i]
		core.set_node(b, { name = "classroom:flag_" .. i })
	end

	local function clear_flag(g, i)
		local b = g.base[i]
		core.set_node(b, { name = "air" })
	end

	-- The carrier of a flag loses it and the flag goes back to its pole.
	local function return_flag(g, i, why)
		local carrier = g.carrier[i]
		g.carrier[i] = nil
		if carrier then
			carrying[carrier] = nil
			local p = core.get_player_by_name(carrier)
			if p then
				nametag(p, nil)
				show_hud(p, nil)
			end
		end
		put_flag(g, i)
		if why then
			tell(g, team_name(i) .. " flag is back at its base. " .. why)
		end
	end

	local function scores_text(g)
		local out = {}
		for _, i in ipairs(g.order) do
			out[#out + 1] = team_name(i) .. " " .. g.score[i]
		end
		return table.concat(out, ", ")
	end

	local function remove_all(g)
		for _, i in ipairs(g.order) do
			local b = g.base[i]
			core.load_area(b)
			core.set_node(b, { name = "air" })
			for dy = 1, BEAM do
				core.set_node({ x = b.x, y = b.y + dy, z = b.z }, { name = "air" })
			end
		end
	end

	local function save_bases()
		local data = {}
		for class, g in pairs(games) do
			for _, i in ipairs(g.order) do
				data[#data + 1] = g.base[i]
			end
		end
		store:set_string("bases", core.serialize(data))
	end

	function C.ctf_stop(class, why)
		local g = games[class]
		if not g then
			return false
		end
		for _, i in ipairs(g.order) do
			local carrier = g.carrier[i]
			if carrier then
				carrying[carrier] = nil
				local p = core.get_player_by_name(carrier)
				if p then
					nametag(p, nil)
					show_hud(p, nil)
				end
			end
		end
		remove_all(g)
		games[class] = nil
		save_bases()
		core.log("action", "[classroom] ctf: ended for class " .. class)
		tell(g, (why or "The game is over.") .. " Final score: " .. scores_text(g) .. ".")
		return true
	end

	local function point(g, team)
		g.score[team] = g.score[team] + 1
		tell(g, team_name(team) .. " team scores. " .. scores_text(g) .. ".")
		if g.score[team] >= g.goal then
			C.ctf_stop(g.class, team_name(team) .. " team wins.")
		end
	end

	-- The game a player is playing, and their team, or nil.
	local function game_of(name)
		local t = C.team_of(name)
		if not t then
			return nil
		end
		local g = games[C.class_of(name)]
		if g and g.base[t] then
			return g, t
		end
	end

	function C.ctf_punch_flag(player, i)
		local name = player:get_player_name()
		local g, mine = game_of(name)
		if not g then
			core.chat_send_player(name, "There is no capture the flag game for you right now.")
			return
		end
		if mine == i then
			core.chat_send_player(name, "That is your own flag. Take another team's flag and bring it here.")
			return
		end
		if carrying[name] then
			core.chat_send_player(name, "You already have a flag. Take it to your base first.")
			return
		end
		if g.carrier[i] then
			return
		end
		g.carrier[i] = name
		carrying[name] = { game = g, flag = i }
		clear_flag(g, i)
		nametag(player, i)
		show_hud(player, i)
		tell(g, name .. " took the " .. team_name(i) .. " flag.")
	end

	-- A hit between two players of different teams: no damage, the one hit goes back to
	-- their own base, and a flag they carried goes home.
	local function tag(victim, hitter)
		local vname = victim:get_player_name()
		local g, vt = game_of(vname)
		local g2, ht = game_of(hitter:get_player_name())
		if not g or g ~= g2 then
			return nil
		end
		if vt == ht then
			return 0
		end
		local now = core.get_us_time() / 1e6
		if (immune[vname] or 0) > now then
			return 0
		end
		immune[vname] = now + TAG_SAFE_S
		core.after(0, function()
			local p = core.get_player_by_name(vname)
			if not p or not games[g.class] then
				return
			end
			local c = carrying[vname]
			if c then
				return_flag(g, c.flag, vname .. " was tagged by " .. hitter:get_player_name() .. ".")
			else
				core.chat_send_player(vname, "You were tagged. Back to your base.")
			end
			local b = g.base[vt]
			p:set_pos({ x = b.x + 2, y = b.y + 1, z = b.z })
		end)
		return 0
	end

	function C.ctf_modifier(obj, damage, reason)
		if not obj:is_player() or not reason or not reason.source then
			return
		end
		local src = reason.source
		if src.is_player and src:is_player() and src ~= obj then
			return tag(obj, src)
		end
	end
	if core.global_exists("mcl_damage") then
		mcl_damage.register_modifier(C.ctf_modifier, 50)
	end

	local function lose_flag(player)
		local name = player:get_player_name()
		local c = carrying[name]
		if c then
			return_flag(c.game, c.flag, name .. " is out.")
		end
	end
	function C.ctf_drop(name)
		local c = carrying[name]
		if c then
			return_flag(c.game, c.flag, name .. " is out.")
		end
	end
	core.register_on_dieplayer(lose_flag)
	core.register_on_leaveplayer(function(player)
		lose_flag(player)
		huds[player:get_player_name()] = nil
	end)

	-- Capture: a carrier who reaches their own base while their own flag is home.
	local timer = 0
	core.register_globalstep(function(dtime)
		timer = timer + dtime
		if timer < 0.4 then
			return
		end
		timer = 0
		for name, c in pairs(carrying) do
			local p = core.get_player_by_name(name)
			local g = c.game
			local _, mine = game_of(name)
			if p and mine and games[g.class] == g and g.carrier[mine] == nil then
				if dist2(p:get_pos(), g.base[mine]) <= 9 then
					local flag = c.flag
					g.carrier[flag] = nil
					carrying[name] = nil
					nametag(p, nil)
					show_hud(p, nil)
					put_flag(g, flag)
					tell(g, name .. " captured the " .. team_name(flag) .. " flag for " .. team_name(mine) .. ".")
					point(g, mine)
				end
			end
		end
	end)

	-- The height of the ground at x, z, looking down from y 200 (the part that was made
	-- for the base), or nil if it is water, or not loaded.
	local function land_y(x, z)
		for y = 200, -20, -1 do
			local n = core.get_node_or_nil({ x = x, y = y, z = z })
			if not n then
				return nil
			end
			if n.name ~= "air" and n.name ~= "ignore" then
				local def = core.registered_nodes[n.name]
				if def then
					if def.liquidtype and def.liquidtype ~= "none" then
						return nil
					end
					if def.walkable and (def.groups.leaves or 0) == 0 then
						return y
					end
				end
			end
		end
		return nil
	end

	-- Where a base can stand: the nearest dry ground to the wanted spot.
	local function find_land(x, z)
		for r = 0, LAND_SEARCH, 4 do
			for _, d in ipairs({ { 0, 0 }, { r, 0 }, { -r, 0 }, { 0, r }, { 0, -r }, { r, r }, { -r, -r }, { r, -r }, { -r, r } }) do
				local y = land_y(x + d[1], z + d[2])
				if y then
					return { x = x + d[1], y = y + 1, z = z + d[2] }
				end
			end
		end
	end

	-- Start a game for one class. Returns true and a message, or false and why.
	function C.ctf_start(class, goal)
		if games[class] then
			return false, "A game is already running for that class. Stop it first."
		end
		-- Teams that have students in this class.
		local have, order = {}, {}
		for _, name in ipairs(C.roster_names()) do
			local t = C.team_of(name)
			if t and C.class_of(name) == class and not have[t] then
				have[t] = true
				order[#order + 1] = t
			end
		end
		table.sort(order)
		if #order < 2 then
			return false, "Class " .. class .. " needs students on at least two teams."
		end
		local cx, cz = C.play_centre("pvp", class)
		local wanted = {}
		for k, i in ipairs(order) do
			local a = 2 * math.pi * (k - 1) / #order
			wanted[i] = { x = math.floor(cx + RING * math.cos(a) + 0.5), z = math.floor(cz + RING * math.sin(a) + 0.5) }
		end
		local g = { class = class, goal = goal, order = order, base = {}, score = {}, carrier = {}, pending = true }
		games[class] = g
		local remaining = #order
		for _, i in ipairs(order) do
			g.score[i] = 0
			local w = wanted[i]
			core.emerge_area({ x = w.x - LAND_SEARCH - 4, y = -20, z = w.z - LAND_SEARCH - 4 }, { x = w.x + LAND_SEARCH + 4, y = 200, z = w.z + LAND_SEARCH + 4 }, function(_, _, calls)
				if calls ~= 0 then
					return
				end
				remaining = remaining - 1
				if remaining > 0 then
					return
				end
				if games[class] ~= g then
					return
				end
				for _, j in ipairs(order) do
					local b = find_land(wanted[j].x, wanted[j].z)
					if not b then
						games[class] = nil
						core.log("action", "[classroom] ctf: no dry ground for a base in class " .. class)
						tell({ class = class }, "Could not find dry ground for the " .. team_name(j) .. " base. The game was not started.")
						return
					end
					g.base[j] = b
				end
				for _, j in ipairs(order) do
					local b = g.base[j]
					put_flag(g, j)
					for dy = 1, BEAM do
						core.set_node({ x = b.x, y = b.y + dy, z = b.z }, { name = "classroom:beam_" .. j })
					end
				end
				g.pending = nil
				save_bases()
				core.log("action", "[classroom] ctf: started for class " .. class)
				for _, p in ipairs(core.get_connected_players()) do
					local n = p:get_player_name()
					local t = C.team_of(n)
					if t and g.base[t] and C.class_of(n) == class then
						local b = g.base[t]
						p:set_pos({ x = b.x + 2, y = b.y + 1, z = b.z })
					end
				end
				tell(g, "Capture the flag has started. First team to " .. goal .. " wins. Punch another team's flag, bring it to your own base. Hitting a player on another team sends them back to their base.")
			end)
		end
		return true, "starting"
	end

	function C.ctf_status()
		local out = {}
		for class, g in pairs(games) do
			local carriers = {}
			for _, i in ipairs(g.order) do
				carriers[tostring(i)] = g.carrier[i] or false
			end
			local score = {}
			for _, i in ipairs(g.order) do
				score[tostring(i)] = g.score[i]
			end
			out[#out + 1] = { class = class, goal = g.goal, teams = g.order, score = score, carriers = carriers, starting = g.pending or false }
		end
		table.sort(out, function(a, b) return a.class < b.class end)
		return out
	end

	-- Flags left standing by a server that stopped mid-game.
	core.after(10, function()
		local saved = core.deserialize(store:get_string("bases") or "")
		if type(saved) ~= "table" then
			return
		end
		for _, b in ipairs(saved) do
			core.load_area(b, { x = b.x, y = b.y + BEAM, z = b.z })
			for dy = 0, BEAM do
				core.set_node({ x = b.x, y = b.y + dy, z = b.z }, { name = "air" })
			end
		end
		store:set_string("bases", "")
	end)
end
