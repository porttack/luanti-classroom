-- SPDX-License-Identifier: GPL-3.0-or-later
-- Copyright (C) 2026 Eric Brown

-- Roles: jobs within a team (lesson units 8 to 11), each with its own abilities. The
-- teacher names four roles, ticks what each may do, and gives them out from the dashboard:
-- by hand, dealt around each team, and rotated. Abilities apply in creative and ocean, where
-- teams build. A student with no role can do everything. Teachers are never limited.
--
--   place   put blocks down
--   dig     break blocks
--   fly     fly, in the creative places
--
-- Kept in <world>/dashboard/roles.json.

return function(C)
	if not C.hub_mode then
		return
	end

	local dir = core.get_worldpath() .. "/dashboard"
	core.mkdir(dir)
	local path = dir .. "/roles.json"
	local ABILITIES = { "place", "dig", "fly" }
	local defs = {}
	for i, name in ipairs({ "Architect", "Quartermaster", "Timekeeper", "Presenter" }) do
		defs[i] = { name = name, place = true, dig = true, fly = true }
	end
	local assigned = {} -- student -> 1..#defs

	do
		local f = io.open(path, "r")
		if f then
			local data = core.parse_json(f:read("*a") or "")
			f:close()
			if type(data) == "table" then
				for i, d in ipairs(type(data.roles) == "table" and data.roles or {}) do
					if defs[i] and type(d) == "table" and type(d.name) == "string" then
						defs[i].name = d.name
						for _, a in ipairs(ABILITIES) do
							defs[i][a] = d[a] ~= false
						end
					end
				end
				for name, r in pairs(type(data.students) == "table" and data.students or {}) do
					if defs[r] then
						assigned[name] = r
					end
				end
			end
		end
	end

	local function save()
		local tmp = path .. ".tmp"
		local f = io.open(tmp, "w")
		if not f then
			core.log("warning", "[classroom] roles: could not save roles.json")
			return
		end
		f:write(core.write_json({ roles = defs, students = next(assigned) and assigned or nil }) or "{}")
		f:close()
		os.rename(tmp, path)
	end

	function C.role_of(name)
		return assigned[name]
	end
	function C.role_list()
		return defs
	end

	local counts = { creative = true, ocean = true }
	-- May this player do this (place, dig or fly) in this area?
	function C.role_allows(name, ability, area)
		local r = assigned[name]
		return not r or not counts[area] or C.is_staff(name) or defs[r][ability]
	end

	local function describe(name)
		local d = defs[assigned[name] or 0]
		if not d then
			return "You have no team role now."
		end
		local no = {}
		if not d.place then no[#no + 1] = "place blocks" end
		if not d.dig then no[#no + 1] = "break blocks" end
		if not d.fly then no[#no + 1] = "fly" end
		return "Your team role: " .. d.name .. "."
			.. (#no > 0 and (" In creative and ocean you can't " .. table.concat(no, " or ") .. ".") or "")
	end

	-- A student's role or their role's abilities changed: tell them and set flying.
	local function changed(name)
		local player = core.get_player_by_name(name)
		if not player then
			return
		end
		core.chat_send_player(name, core.colorize("#9fd8ff", describe(name)))
		if C.refresh_fly then
			C.refresh_fly(player)
		end
	end

	-- Set (or with 0, clear) a student's role. Does not save: call C.roles_save after a batch.
	function C.set_role(name, r)
		local new = defs[r] and r or nil
		if assigned[name] ~= new then
			assigned[name] = new
			changed(name)
		end
	end
	C.roles_save = save

	function C.set_role_def(r, name, abilities)
		local d = defs[r]
		name = name:gsub("%c", " "):match("^%s*(.-)%s*$"):sub(1, 20)
		if name ~= "" then
			d.name = name
		end
		for _, a in ipairs(ABILITIES) do
			d[a] = abilities[a] == true
		end
		save()
		for student, mine in pairs(assigned) do
			if mine == r then
				changed(student)
			end
		end
	end

	core.register_on_joinplayer(function(player)
		local name = player:get_player_name()
		if assigned[name] then
			core.after(3, function()
				if core.get_player_by_name(name) then
					core.chat_send_player(name, core.colorize("#9fd8ff", describe(name)))
				end
			end)
		end
	end)

	local last_told = {}
	local function refused(player, ability)
		if not player or not player.is_player or not player:is_player() then
			return false
		end
		local name = player:get_player_name()
		if C.role_allows(name, ability, C.region_of(player:get_pos())) then
			return false
		end
		local now = core.get_us_time()
		if not last_told[name] or now - last_told[name] > 3000000 then
			last_told[name] = now
			core.chat_send_player(name, core.colorize("#ffdd55", "Your role (" .. defs[assigned[name]].name
				.. ") can't " .. (ability == "dig" and "break" or "place") .. " blocks. Ask a teammate."))
		end
		return true
	end

	-- The engine has one "protected" check for both placing and breaking, so tell them apart
	-- here, on every block's own place and dig handlers.
	core.register_on_mods_loaded(function()
		for node, def in pairs(core.registered_nodes) do
			local place = def.on_place or core.item_place
			local dig = def.on_dig or core.node_dig
			core.override_item(node, {
				on_place = function(itemstack, placer, ...)
					if refused(placer, "place") then
						return itemstack
					end
					return place(itemstack, placer, ...)
				end,
				on_dig = function(pos, oldnode, digger)
					if refused(digger, "dig") then
						return false
					end
					return dig(pos, oldnode, digger)
				end,
			})
		end
	end)
end
