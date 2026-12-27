-- SPDX-License-Identifier: GPL-3.0-or-later
-- Copyright (C) 2026 Eric Brown

-- Teams: a student can be on one of ten colour teams. The teacher sets them from the
-- dashboard (tap students into a team, or split a class at random), can give a team its
-- own name, and can let teammates build in each other's plots. Kept in
-- <world>/dashboard/teams.json and team_settings.json, so they last across restarts, and a
-- student's name tag is coloured with their team's colour. Capture the flag (ctf.lua) uses them.
--
-- A team is just a number from 1 to 10. 0 or nothing means no team. Students are on the
-- same team only if they are also in the same class.

return function(C)
	C.TEAMS = {
		{ name = "Red", color = "#e03c3c" },
		{ name = "Blue", color = "#3c7be0" },
		{ name = "Green", color = "#38b24a" },
		{ name = "Yellow", color = "#e6c229" },
		{ name = "Purple", color = "#9b4de0" },
		{ name = "Orange", color = "#f08a24" },
		{ name = "Cyan", color = "#2cc7d4" },
		{ name = "Pink", color = "#f06fb2" },
		{ name = "Brown", color = "#9a6a3c" },
		{ name = "White", color = "#e8e8e8" },
	}

	local dir = core.get_worldpath() .. "/dashboard"
	core.mkdir(dir)
	local path = dir .. "/teams.json"
	local teams = {} -- student name -> 1..#C.TEAMS

	do
		local f = io.open(path, "r")
		if f then
			local data = core.parse_json(f:read("*a") or "")
			f:close()
			if type(data) == "table" then
				for name, t in pairs(data) do
					if type(t) == "number" and C.TEAMS[t] then
						teams[name] = t
					end
				end
			end
		end
	end

	local function save()
		local tmp = path .. ".tmp"
		local f = io.open(tmp, "w")
		if not f then
			core.log("warning", "[classroom] teams: could not save teams.json")
			return
		end
		f:write(core.write_json(teams) or "{}")
		f:close()
		os.rename(tmp, path)
	end

	function C.team_of(name)
		return teams[name]
	end

	-- The teacher's own names for teams, and whether teammates share plots.
	local settings_path = dir .. "/team_settings.json"
	local names, share = {}, false -- team number -> name
	do
		local f = io.open(settings_path, "r")
		if f then
			local data = core.parse_json(f:read("*a") or "")
			f:close()
			if type(data) == "table" then
				share = data.share == true
				for _, n in ipairs(type(data.names) == "table" and data.names or {}) do
					if type(n) == "table" and C.TEAMS[n.team] and type(n.name) == "string" then
						names[n.team] = n.name
					end
				end
			end
		end
	end
	local function save_settings()
		local list = {}
		for t, name in pairs(names) do
			list[#list + 1] = { team = t, name = name }
		end
		local f = io.open(settings_path, "w")
		if not f then
			core.log("warning", "[classroom] teams: could not save team_settings.json")
			return
		end
		f:write(core.write_json({ share = share, names = list[1] and list or nil }) or "{}")
		f:close()
	end

	function C.team_name(t)
		return names[t] or (C.TEAMS[t] and C.TEAMS[t].name)
	end
	-- What the dashboard shows: the name in use, the colour, and the colour's own name.
	function C.team_list()
		local out = {}
		for t, def in ipairs(C.TEAMS) do
			out[t] = { name = C.team_name(t), color = def.color, colour = def.name }
		end
		return out
	end
	-- An empty name goes back to the colour.
	function C.set_team_name(t, name)
		name = name:gsub("%c", " "):match("^%s*(.-)%s*$"):sub(1, 20)
		names[t] = name ~= "" and name ~= C.TEAMS[t].name and name or nil
		save_settings()
	end
	function C.team_share()
		return share
	end
	function C.set_team_share(on)
		share = on == true
		save_settings()
	end
	-- The other students on this student's team (same class).
	function C.teammates(name)
		local out, t = {}, teams[name]
		if t then
			for other, ot in pairs(teams) do
				if ot == t and other ~= name and C.class_of(other) == C.class_of(name) then
					out[#out + 1] = other
				end
			end
		end
		return out
	end

	-- The name tag colour. A carried flag changes the text too (ctf.lua), so only the colour here.
	function C.apply_team(player)
		local t = teams[player:get_player_name()]
		local color = t and C.TEAMS[t].color or "#ffffff"
		player:set_nametag_attributes({ color = color })
	end

	-- Set (or with nil or 0, clear) a student's team. Does not save: call C.teams_save after a batch.
	function C.set_team(name, t)
		if t == nil or t == 0 then
			teams[name] = nil
		else
			teams[name] = t
		end
		local player = core.get_player_by_name(name)
		if player then
			C.apply_team(player)
		end
	end
	C.teams_save = save

	core.register_on_joinplayer(function(player)
		C.apply_team(player)
	end)

	-- Split the students (a list of names) into n teams, as even as can be, at random.
	function C.split_teams(names, n)
		local list = {}
		for _, name in ipairs(names) do
			list[#list + 1] = name
		end
		for i = #list, 2, -1 do
			local j = math.random(i)
			list[i], list[j] = list[j], list[i]
		end
		for i, name in ipairs(list) do
			C.set_team(name, ((i - 1) % n) + 1)
		end
		save()
		return #list
	end
end
