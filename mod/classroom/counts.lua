-- SPDX-License-Identifier: GPL-3.0-or-later
-- Copyright (C) 2026 Eric Brown

-- Block counts: how many blocks each student has placed, and that are still there, in the
-- creative area and in the ocean. The teacher dashboard shows them, to check that a build
-- assignment was done.
--
-- Each placed position is remembered with who placed it. Digging it takes it off that
-- student's count, whoever digs, so placing and digging the same block over and over adds
-- nothing. A block placed in a classmate's plot (/invite) counts for the one who placed it.
-- Only blocks placed by hand are counted: not the sea floor, and not anything built before
-- this file was added. Saved with the world.

return function(C)
	if not C.hub_mode then
		return
	end

	local storage = core.get_mod_storage()
	local AREAS = { "creative", "ocean" }
	local counted = { creative = true, ocean = true }
	local owner = {} -- position hash -> student name
	local placed = {} -- student -> { creative = { [hash] = true }, ocean = ... }
	local count = {} -- student -> { creative = n, ocean = n }
	local dirty = {}

	local function remove(hash)
		local name = owner[hash]
		if not name then
			return
		end
		owner[hash] = nil
		for _, area in ipairs(AREAS) do
			if placed[name][area][hash] then
				placed[name][area][hash] = nil
				count[name][area] = count[name][area] - 1
				dirty[name] = true
			end
		end
	end

	local function add(name, area, hash)
		remove(hash) -- whoever was remembered here before, that block is gone
		if not placed[name] then
			placed[name] = { creative = {}, ocean = {} }
			count[name] = { creative = 0, ocean = 0 }
		end
		placed[name][area][hash] = true
		count[name][area] = count[name][area] + 1
		owner[hash] = name
		dirty[name] = true
	end

	-- Stored as one entry per student: { creative = { hash, ... }, ocean = { ... } }
	for key, value in pairs(storage:to_table().fields) do
		local name = key:match("^placed:(.+)$")
		local data = name and core.deserialize(value)
		if data then
			for _, area in ipairs(AREAS) do
				for _, hash in ipairs(data[area] or {}) do
					add(name, area, hash)
				end
			end
		end
	end
	dirty = {}

	local function save()
		for name in pairs(dirty) do
			local data = {}
			for _, area in ipairs(AREAS) do
				local list = {}
				for hash in pairs(placed[name][area]) do
					list[#list + 1] = hash
				end
				data[area] = list
			end
			storage:set_string("placed:" .. name, core.serialize(data))
		end
		dirty = {}
	end

	local timer = 0
	core.register_globalstep(function(dt)
		timer = timer + dt
		if timer >= 5 then
			timer = 0
			save()
		end
	end)
	core.register_on_shutdown(save)

	core.register_on_placenode(function(pos, newnode, placer)
		if not placer or not placer.is_player or not placer:is_player() then
			return
		end
		local name = placer:get_player_name()
		local area = C.region_of(pos)
		local hash = core.hash_node_position(pos)
		if not counted[area] or C.is_staff(name) then
			remove(hash)
			return
		end
		add(name, area, hash)
		-- Sand and gravel can fall away as soon as they are placed. Those do not count.
		if core.get_item_group(newnode.name, "falling_node") > 0 then
			local at, what = vector.copy(pos), newnode.name
			core.after(1, function()
				local n = core.get_node_or_nil(at)
				if n and n.name ~= what and owner[hash] == name then
					remove(hash)
				end
			end)
		end
	end)

	core.register_on_dignode(function(pos)
		remove(core.hash_node_position(pos))
	end)

	function C.placed_count(name, area)
		return count[name] and count[name][area] or 0
	end

	-- A floor was rebuilt, so everything placed in it is gone.
	function C.counts_clear(area)
		if not counted[area] then
			return
		end
		for name, p in pairs(placed) do
			for hash in pairs(p[area]) do
				owner[hash] = nil
			end
			p[area] = {}
			count[name][area] = 0
			dirty[name] = true
		end
		save()
	end
end
