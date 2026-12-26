-- SPDX-License-Identifier: GPL-3.0-or-later
-- Copyright (C) 2026 Eric Brown

-- Teams: a student can be on one of six colour teams. The teacher sets them from the
-- dashboard (one student, or a whole class split at random). They are kept in
-- <world>/dashboard/teams.json, so they last across restarts, and a student's name tag
-- is coloured with their team's colour. Capture the flag (ctf.lua) uses them.
--
-- A team is just a number from 1 to 6. 0 or nothing means no team.

return function(C)
	C.TEAMS = {
		{ name = "Red", color = "#e03c3c" },
		{ name = "Blue", color = "#3c7be0" },
		{ name = "Green", color = "#38b24a" },
		{ name = "Yellow", color = "#e6c229" },
		{ name = "Purple", color = "#9b4de0" },
		{ name = "Orange", color = "#f08a24" },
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
