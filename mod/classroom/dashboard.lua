-- SPDX-License-Identifier: GPL-3.0-or-later
-- Copyright (C) 2026 Eric Brown

-- classroom dashboard: the server side of the teacher dashboard (tools/dashboard).
--
-- A mod cannot open a port, so it talks to the dashboard program through two files in
-- <world>/dashboard/:
--
--   state.json      written here every few seconds: who is online, where, how they are doing,
--                   and the roster names who are not online
--   commands.jsonl  written by the dashboard, one JSON object per line, read here
--
-- The state file holds student names. It stays in the world folder, which is not in a repo,
-- and the dashboard shows it only to a teacher who has signed in.
--
-- Only these commands are accepted. Anything else is ignored and logged. Staff are never
-- the target of one.
--
--   {"id":"..","cmd":"pause",    "name":"NAME"}    hold one student and lock building (the /pause banner)
--   {"id":"..","cmd":"resume",   "name":"NAME"}
--   {"id":"..","cmd":"pause_class",  "class":N}    N = 0..10, or "all"
--   {"id":"..","cmd":"resume_class", "class":N}
--   {"id":"..","cmd":"allow",    "name":"NAME"}    Luanti time on for one student (see below)
--   {"id":"..","cmd":"block",    "name":"NAME"}    off: they cannot join, and are removed if online
--   {"id":"..","cmd":"reset_password", "name":"X"}  forget X's password (X chooses a new one at the next sign-in)
--   {"id":"..","cmd":"visit", "name":"X", "place":"plot"|"ocean", "who":"Teacher"}  move that teacher to X's plot
--   {"id":"..","cmd":"team_set", "name":"X", "team":0..6}   team 0 = none
--   {"id":"..","cmd":"team_split", "class":N, "count":2..6}  split the students online into teams
--   {"id":"..","cmd":"team_clear", "class":N}
--   {"id":"..","cmd":"ctf_start", "class":N, "goal":3} / ctf_stop   capture the flag for one class
--   {"id":"..","cmd":"allow_class", "class":N}     N = 0..10, or "all": every roster student in it
--   {"id":"..","cmd":"block_class", "class":N}
--   {"id":"..","cmd":"block_offline_class", "class":N}   block the ones not online
--
--   "class" is "all", a number, or a list of numbers, for every command that takes one.
--   {"id":"..","cmd":"hub",      "name":"NAME"}    send one student to the hub
--   {"id":"..","cmd":"kick",     "name":"NAME"}
--   {"id":"..","cmd":"say",      "text":"..."}     a line of chat to everyone, from the teacher
--
-- Paused students stay paused until resumed or the server restarts, as with /pause.
--
-- "Allowed" is separate from "paused": it is whether a student may be on the server at all,
-- for using Luanti as an award. A student who is not allowed is turned away at the door with
-- a plain message. It is saved in <world>/dashboard/allowed.json and survives a restart.
--
--   classroom_default_allowed = true    what a student with no saved choice gets
--
--   classroom_dashboard_interval = 2    seconds between state files; 0 turns the dashboard off

return function(C)
	local INTERVAL = tonumber(core.settings:get("classroom_dashboard_interval")) or 2
	if INTERVAL <= 0 then
		return
	end

	local dir = core.get_worldpath() .. "/dashboard"
	core.mkdir(dir)
	local state_path = dir .. "/state.json"
	local commands_path = dir .. "/commands.jsonl"

	-- Who may use Luanti at all. Only explicit choices are saved: name -> true or false. A name
	-- with no entry gets the default.
	local allowed_path = dir .. "/allowed.json"
	local default_allowed = core.settings:get_bool("classroom_default_allowed", true)
	local choices = {}
	do
		local f = io.open(allowed_path, "r")
		if f then
			local data = core.parse_json(f:read("*a") or "")
			f:close()
			if type(data) == "table" then
				for name, v in pairs(data) do
					if type(v) == "boolean" then choices[name] = v end
				end
			end
		end
	end

	local store = core.get_mod_storage()
	-- A student whose password was cleared gets their privileges back when they sign in again.
	core.register_on_joinplayer(function(player)
		local name = player:get_player_name()
		local saved = store:get_string("privs_" .. name)
		if saved ~= "" then
			local privs = core.deserialize(saved)
			if type(privs) == "table" then
				core.set_player_privs(name, privs)
			end
			store:set_string("privs_" .. name, "")
		end
	end)

	local function is_allowed(name)
		local v = choices[name]
		if v == nil then return default_allowed end
		return v
	end
	C.is_allowed = is_allowed

	local function save_choices()
		local text = core.write_json(choices)
		local tmp = allowed_path .. ".tmp"
		local f = io.open(tmp, "w")
		if not f then
			core.log("warning", "[classroom] dashboard: could not save allowed.json")
			return
		end
		f:write(text or "{}")
		f:close()
		os.rename(tmp, allowed_path)
	end

	-- Staff, the server owner and teachers marked "t" in roster.txt: never a target.
	local function untargeted(name)
		return C.is_staff(name) or (C.is_teacher ~= nil and C.is_teacher(name))
	end

	-- Staff and the server owner always get in. Everyone else needs to be allowed.
	core.register_on_prejoinplayer(function(name)
		if name == core.settings:get("name") or untargeted(name) then
			return
		end
		if not is_allowed(name) then
			C.log("REFUSED", name, "Luanti time is not turned on for this student")
			return "Luanti time is not turned on for you right now. Ask your teacher."
		end
	end)

	-- When each student last did something: moved, or pressed a control.
	local last_pos, last_active = {}, {}
	local function note_activity(player, now)
		local name = player:get_player_name()
		local pos = player:get_pos()
		local ctl = player:get_player_control()
		local moved = not last_pos[name] or vector.distance(pos, last_pos[name]) > 0.2
		local pressed = ctl.up or ctl.down or ctl.left or ctl.right or ctl.jump
			or ctl.aux1 or ctl.sneak or ctl.dig or ctl.place
		if moved or pressed or not last_active[name] then
			last_active[name] = now
		end
		last_pos[name] = pos
	end

	core.register_on_leaveplayer(function(player)
		local name = player:get_player_name()
		last_pos[name], last_active[name] = nil, nil
	end)

	-- The results of recent commands, so the page can say what happened. Newest last.
	local results = {}
	local function result(id, ok, text)
		results[#results + 1] = { id = id, ok = ok, text = text }
		while #results > 20 do
			table.remove(results, 1)
		end
	end

	-- Block counts and per-student limits, added only where there is something to say.
	local function add_student_details(entry, name)
		if not C.hub_mode then return end
		entry.built_creative = C.placed_count(name, "creative")
		entry.built_ocean = C.placed_count(name, "ocean")
		entry.role = C.role_of(name)
		local s, p = C.limit_of(name, "survival"), C.limit_of(name, "pvp")
		if s or p then entry.limits = { survival = s, pvp = p } end
	end

	-- A student's answer to the question now being asked, cut short for the pane.
	local function add_note(entry, name)
		local a = C.note_answer(name)
		if a then entry.note = #a > 300 and (a:sub(1, 300):gsub("[\128-\255]+$", "") .. "...") or a end
	end

	local function snapshot()
		local now = os.time()
		local players, online = {}, {}
		for _, player in ipairs(core.get_connected_players()) do
			local name = player:get_player_name()
			note_activity(player, now)
			online[name] = true
			local e = C.roster_get(name)
			local pos = player:get_pos()
			local area = C.region_of and C.region_of(pos) or nil
			local info = core.get_player_information(name)
			players[#players + 1] = {
				name = name,
				staff = untargeted(name),
				class = C.class_of(name),
				computer = e and e.computer or nil,
				area = area or "elsewhere",
				ping_ms = info and info.avg_rtt and math.floor(info.avg_rtt * 1000) or nil,
				idle_s = now - (last_active[name] or now),
				paused = C.state.paused[name] == true,
				allowed = is_allowed(name),
				team = C.team_of(name) or 0,
			}
			add_student_details(players[#players], name)
			add_note(players[#players], name)
		end
		table.sort(players, function(a, b)
			if a.staff ~= b.staff then return a.staff end
			if a.class ~= b.class then return a.class < b.class end
			if (a.computer or 1e9) ~= (b.computer or 1e9) then return (a.computer or 1e9) < (b.computer or 1e9) end
			return a.name < b.name
		end)
		-- Is there a class list at all, and who online is on it?
		for _, p in ipairs(players) do
			p.listed = C.roster_get(p.name) ~= nil
		end
		local not_online = {}
		for _, name in ipairs(C.roster_names and C.roster_names() or {}) do
			if not online[name] and not untargeted(name) then
				local e = C.roster_get(name)
				not_online[#not_online + 1] = { name = name, class = e.class or 0, computer = e.computer, allowed = is_allowed(name), team = C.team_of(name) or 0 }
				add_student_details(not_online[#not_online], name)
				add_note(not_online[#not_online], name)
			end
		end
		return {
			t = now,
			server = {
				players = #players,
				lag_max = core.get_server_max_lag() or 0,
				uptime = math.floor(core.get_server_uptime()),
				frozen = C.state.frozen,
				locked = C.state.locked,
			},
			max_class = C.max_class,
			roster_on = C.roster_active(),
			default_allowed = default_allowed,
			team_defs = C.team_list(),
			team_share = C.team_share(),
			note_question = C.note_question(),
			role_defs = C.hub_mode and C.role_list() or nil,
			places = C.hub_mode and C.places_status() or nil,
			ctf = C.ctf_status(),
			players = players,
			not_online = not_online,
			results = results,
		}
	end

	local function write_state()
		local text = core.write_json(snapshot())
		if not text then
			return
		end
		-- Write beside it and rename, so the dashboard never reads half a file.
		local tmp = state_path .. ".tmp"
		local f = io.open(tmp, "w")
		if not f then
			return
		end
		f:write(text)
		f:close()
		os.rename(tmp, state_path)
	end

	-- A student who may be the target of a command: online and not staff.
	local function student(name)
		if type(name) ~= "string" then
			return nil, "no name"
		end
		local player = core.get_player_by_name(name)
		if not player then
			return nil, name .. " is not online"
		end
		if untargeted(name) then
			return nil, name .. " is staff"
		end
		return player
	end

	-- Which classes a command means: "all", one number 0..10, or a list of them. Returns
	-- "all" or a set { [n] = true }, or nil if it makes no sense.
	local function class_arg(c)
		if c == "all" then
			return "all"
		end
		local function ok(n)
			return type(n) == "number" and n % 1 == 0 and n >= 0 and n <= C.max_class
		end
		if ok(c) then
			return { [c] = true }
		end
		if type(c) == "table" and #c > 0 and #c <= C.max_class + 1 then
			local set = {}
			for _, n in ipairs(c) do
				if not ok(n) then
					return nil
				end
				set[n] = true
			end
			return set
		end
		return nil
	end

	local function in_classes(sel, name)
		return sel == "all" or sel[C.class_of(name)] == true
	end

	-- Students online in the chosen classes. Staff are never included.
	local function each_in_class(sel, fn)
		local n = 0
		for _, player in ipairs(core.get_connected_players()) do
			local name = player:get_player_name()
			if not untargeted(name) and in_classes(sel, name) then
				fn(player, name)
				n = n + 1
			end
		end
		return n
	end

	local function set_paused(player, name, on)
		C.state.paused[name] = on or nil
		C.apply_player(player)
	end

	-- Forget what the dashboard had set for names that have been taken off the list, and
	-- sign them out.
	local function after_removal(names)
		for _, name in ipairs(names) do
			choices[name] = nil
			C.state.paused[name] = nil
			if core.get_player_by_name(name) then
				core.kick_player(name, "You are no longer on the class list.")
			end
		end
		save_choices()
	end

	local function one_class(c)
		return type(c) == "number" and c % 1 == 0 and c >= 0 and c <= C.max_class
	end

	local handlers = {
		roster_add = function(cmd)
			if not one_class(cmd.class) then return false, "bad class" end
			if type(cmd.students) ~= "table" or #cmd.students == 0 or #cmd.students > 200 then return false, "no students" end
			local list, staff = {}, {}
			for _, s in ipairs(cmd.students) do
				local name = type(s) == "table" and s.name
				local n = type(s) == "table" and s.computer or nil
				if type(name) ~= "string" or #name > 20 or not name:match("^[%w_-]+$")
						or (n ~= nil and (type(n) ~= "number" or n % 1 ~= 0 or n < 1)) then
					return false, "bad student"
				end
				if untargeted(name) then
					staff[#staff + 1] = name .. " (staff)"
				else
					list[#list + 1] = { name = name, computer = n }
				end
			end
			local out, why = C.roster_add(list, cmd.class)
			if not out then return false, why end
			for _, x in ipairs(staff) do out.skipped[#out.skipped + 1] = x end
			local where = cmd.class == 0 and "" or (" to class " .. cmd.class)
			local parts = {}
			if #out.added == 1 then
				parts[#parts + 1] = "Added " .. out.added[1] .. where .. "."
			elseif #out.added > 1 then
				parts[#parts + 1] = "Added " .. #out.added .. " students" .. where .. "."
			end
			if #out.updated > 0 then parts[#parts + 1] = "New computer number: " .. table.concat(out.updated, ", ") .. "." end
			if #out.skipped > 0 then parts[#parts + 1] = "Skipped: " .. table.concat(out.skipped, ", ") .. "." end
			-- Two on one computer number share a plot: say so if it involves anyone just given one.
			local new = {}
			for _, n in ipairs(out.names) do new[n] = true end
			for _, n in ipairs(out.updated) do new[n] = true end
			local shared = {}
			for _, d in ipairs(C.roster_duplicates()) do
				for _, n in ipairs(d.names) do
					if new[n] then
						shared[#shared + 1] = "computer " .. d.computer .. " (" .. table.concat(d.names, ", ") .. ")"
						break
					end
				end
			end
			if #shared > 0 then
				local more = #shared > 5 and (" and " .. (#shared - 5) .. " more") or ""
				while #shared > 5 do table.remove(shared) end
				parts[#parts + 1] = "Sharing a plot: " .. table.concat(shared, "; ") .. more .. "."
			end
			return #out.added + #out.updated > 0, table.concat(parts, " ")
		end,
		roster_remove = function(cmd)
			local name = cmd.name
			if type(name) ~= "string" or not name:match("^[%w_-]+$") then return false, "bad name" end
			if untargeted(name) then return false, name .. " is staff" end
			local removed, why = C.roster_remove({ name })
			if not removed then return false, why end
			if #removed == 0 then return false, name .. " is not on the list" end
			after_removal(removed)
			return true, name .. " deleted from the list"
		end,
		roster_remove_class = function(cmd)
			if not one_class(cmd.class) then return false, "pick one class" end
			C.roster_load()
			local names = {}
			for _, name in ipairs(C.roster_names()) do
				if C.class_of(name) == cmd.class and not untargeted(name) then
					names[#names + 1] = name
				end
			end
			local removed, why = C.roster_remove(names)
			if not removed then return false, why end
			if #removed == 0 then return false, "Nobody is in that class" end
			after_removal(removed)
			return true, #removed .. " deleted from the list"
		end,
		area_open = function(cmd)
			if not C.hub_mode then return false, "This world has no places to close" end
			local known = false
			for _, k in ipairs(C.PLACES) do known = known or k == cmd.place end
			if not known or type(cmd.open) ~= "boolean" then return false, "bad request" end
			C.set_area_open(cmd.place, cmd.open)
			return true, cmd.place .. (cmd.open and " opened" or " closed")
		end,
		-- What one student may do in survival or pvp: play, look only, or kept out.
		limit = function(cmd)
			local name, place, level = cmd.name, cmd.place, cmd.level
			if not C.hub_mode then return false, "This world has no places" end
			if type(name) ~= "string" or not name:match("^[%w_-]+$") then return false, "bad name" end
			if untargeted(name) then return false, name .. " is staff" end
			if not C.roster_get(name) then return false, name .. " is not on the roster" end
			if place ~= "survival" and place ~= "pvp" then return false, "bad place" end
			if level ~= "play" and level ~= "look" and level ~= "ban" then return false, "bad level" end
			C.set_limit(name, place, level)
			return true, name .. ": " .. place .. " " .. (level == "play" and "can play" or level == "look" and "look only" or "banned")
		end,
		pause = function(cmd)
			local player, err = student(cmd.name)
			if not player then return false, err end
			set_paused(player, cmd.name, true)
			return true, cmd.name .. " paused"
		end,
		resume = function(cmd)
			-- A student who left stays in the table until resumed, so allow offline names here.
			local name = cmd.name
			if type(name) ~= "string" then return false, "no name" end
			C.state.paused[name] = nil
			local player = core.get_player_by_name(name)
			if player then C.apply_player(player) end
			return true, name .. " resumed"
		end,
		pause_class = function(cmd)
			local class = class_arg(cmd.class)
			if class == nil then return false, "bad class" end
			local n = each_in_class(class, function(p, name) set_paused(p, name, true) end)
			return true, n .. " paused"
		end,
		resume_class = function(cmd)
			local class = class_arg(cmd.class)
			if class == nil then return false, "bad class" end
			local n = each_in_class(class, function(p, name) set_paused(p, name, false) end)
			-- Also clear students who are paused but offline, in this class.
			for name in pairs(C.state.paused) do
				if not core.get_player_by_name(name) and in_classes(class, name) then
					C.state.paused[name] = nil
				end
			end
			return true, n .. " resumed"
		end,
		allow = function(cmd)
			local name = cmd.name
			if type(name) ~= "string" or not name:match("^[%w_-]+$") then return false, "bad name" end
			if untargeted(name) then return false, name .. " is staff" end
			choices[name] = true
			save_choices()
			return true, name .. " allowed"
		end,
		block = function(cmd)
			local name = cmd.name
			if type(name) ~= "string" or not name:match("^[%w_-]+$") then return false, "bad name" end
			if untargeted(name) then return false, name .. " is staff" end
			choices[name] = false
			save_choices()
			C.state.paused[name] = nil
			if core.get_player_by_name(name) then
				core.kick_player(name, "Your Luanti time is over for now.")
			end
			return true, name .. " blocked"
		end,
		allow_class = function(cmd)
			local class = class_arg(cmd.class)
			if class == nil then return false, "bad class" end
			local n = 0
			for _, name in ipairs(C.roster_names()) do
				if in_classes(class, name) and not untargeted(name) then
					choices[name] = true
					n = n + 1
				end
			end
			save_choices()
			return true, n .. " allowed"
		end,
		block_class = function(cmd)
			local class = class_arg(cmd.class)
			if class == nil then return false, "bad class" end
			local n = 0
			for _, name in ipairs(C.roster_names()) do
				if in_classes(class, name) and not untargeted(name) then
					choices[name] = false
					C.state.paused[name] = nil
					if core.get_player_by_name(name) then
						core.kick_player(name, "Your Luanti time is over for now.")
					end
					n = n + 1
				end
			end
			save_choices()
			return true, n .. " blocked"
		end,
		block_offline_class = function(cmd)
			local class = class_arg(cmd.class)
			if class == nil then return false, "bad class" end
			local n = 0
			for _, name in ipairs(C.roster_names()) do
				if in_classes(class, name) and not untargeted(name) and not core.get_player_by_name(name) then
					choices[name] = false
					C.state.paused[name] = nil
					n = n + 1
				end
			end
			save_choices()
			return true, n .. " offline blocked"
		end,
		-- Forget a student's password. They choose a new one the next time they sign in.
		-- Only roster students, never staff or teachers. Their plots and builds stay.
		reset_password = function(cmd)
			local name = cmd.name
			if type(name) ~= "string" or not name:match("^[%w_-]+$") then return false, "bad name" end
			if untargeted(name) then return false, name .. " is staff" end
			if not C.roster_get(name) then return false, name .. " is not on the roster" end
			local auth = core.get_auth_handler().get_auth(name)
			if not auth then
				return false, name .. " has not signed in yet"
			end
			-- Removing the account entry is what lets the next sign-in choose a password
			-- (a blank password hash is not accepted by the game). It also drops the
			-- privileges, so keep them and put them back at the next join.
			store:set_string("privs_" .. name, core.serialize(auth.privileges or {}))
			if core.get_player_by_name(name) then
				core.kick_player(name, "Your password was cleared. Sign in again and choose a new one.")
			end
			core.remove_player_auth(name)
			return true, name .. " password cleared"
		end,
		-- Give a student a password the teacher chose. The dashboard program sends it already in
		-- the game's scrambled form (cmd.hash), so the password itself is never written down.
		set_password = function(cmd)
			local name, hash = cmd.name, cmd.hash
			if type(name) ~= "string" or not name:match("^[%w_-]+$") then return false, "bad name" end
			if untargeted(name) then return false, name .. " is staff" end
			if not C.roster_get(name) then return false, name .. " is not on the roster" end
			if type(hash) ~= "string" or not hash:match("^#1#[A-Za-z0-9+/]+#[A-Za-z0-9+/]+$") then
				return false, "bad password"
			end
			if core.get_player_by_name(name) then
				core.kick_player(name, "Your teacher set a new password for you. Sign in with it.")
			end
			core.set_player_password(name, hash)
			return true, name .. " has a new password"
		end,
		-- Take the teacher who is signed in to the dashboard (cmd.who, added by the dashboard
		-- program from the session, never from the page) to a student's plot or ocean plot.
		visit = function(cmd)
			local who, name = cmd.who, cmd.name
			if type(who) ~= "string" or type(name) ~= "string" or not name:match("^[%w_-]+$") then
				return false, "bad request"
			end
			if not untargeted(who) then return false, who .. " is not a teacher" end
			local teacher = core.get_player_by_name(who)
			if not teacher then return false, "You are not in the game" end
			if teacher:get_attach() then return false, "You can't move right now" end
			local place = cmd.place == "ocean" and "ocean" or "creative"
			local why = C.hub_mode and C.area_block(who, place)
			if why then return false, why .. " Open it first." end
			local pos = C.spot_pos and C.spot_pos(name, cmd.place == "ocean" and "ocean" or nil)
			if not pos then return false, name .. " has no plot" end
			teacher:set_pos(pos)
			return true, "at " .. name .. (cmd.place == "ocean" and "'s ocean plot" or "'s plot")
		end,
		-- Teams. team 0 clears. "team_split" makes n teams at random from the students online in
		-- the chosen classes; everyone else in those classes loses their team.
		team_set = function(cmd)
			local name, t = cmd.name, cmd.team
			if type(name) ~= "string" or not name:match("^[%w_-]+$") then return false, "bad name" end
			if untargeted(name) then return false, name .. " is staff" end
			if type(t) ~= "number" or t % 1 ~= 0 or t < 0 or t > #C.TEAMS then return false, "bad team" end
			C.set_team(name, t)
			C.teams_save()
			return true, name .. (t == 0 and " has no team" or (" is on the " .. C.team_name(t) .. " team"))
		end,
		note_question = function(cmd)
			if type(cmd.text) ~= "string" then return false, "no question" end
			C.set_note_question(cmd.text)
			return true, C.note_question() == "" and "Question cleared" or "Question set"
		end,
		-- Open the notebook on the screens of the students online in these classes.
		note_open = function(cmd)
			local class = class_arg(cmd.class)
			if class == nil then return false, "bad class" end
			local n = each_in_class(class, function(_, name) C.open_notes(name) end)
			return true, "Notebook opened for " .. n
		end,
		role_set = function(cmd)
			local name, r = cmd.name, cmd.role
			if not C.hub_mode then return false, "This world has no roles" end
			if type(name) ~= "string" or not name:match("^[%w_-]+$") then return false, "bad name" end
			if untargeted(name) then return false, name .. " is staff" end
			if not C.roster_get(name) then return false, name .. " is not on the roster" end
			if type(r) ~= "number" or (r ~= 0 and not C.role_list()[r]) then return false, "bad role" end
			C.set_role(name, r)
			C.roles_save()
			return true, name .. (r == 0 and " has no role" or (" is the " .. C.role_list()[r].name))
		end,
		role_def = function(cmd)
			if not C.hub_mode or type(cmd.role) ~= "number" or not C.role_list()[cmd.role] or type(cmd.name) ~= "string" then
				return false, "bad request"
			end
			C.set_role_def(cmd.role, cmd.name, cmd)
			return true, C.role_list()[cmd.role].name .. " updated"
		end,
		-- "deal" gives the roles around each team at random; "rotate" moves everyone on by one;
		-- "clear" takes them away.
		role_all = function(cmd)
			local class, how = class_arg(cmd.class), cmd.how
			if not C.hub_mode or class == nil or (how ~= "deal" and how ~= "rotate" and how ~= "clear") then
				return false, "bad request"
			end
			local roles, k = #C.role_list(), 0
			local teams = {}
			for _, name in ipairs(C.roster_names()) do
				if in_classes(class, name) and not untargeted(name) then
					if how == "rotate" then
						local r = C.role_of(name)
						if r then C.set_role(name, r % roles + 1) k = k + 1 end
					else
						if how == "clear" then C.set_role(name, 0) k = k + 1 end
						local t = C.team_of(name)
						if how == "deal" and t then
							local key = C.class_of(name) * 100 + t
							teams[key] = teams[key] or {}
							table.insert(teams[key], name)
						elseif how == "deal" then
							C.set_role(name, 0)
						end
					end
				end
			end
			for _, members in pairs(teams) do
				for i = #members, 2, -1 do
					local j = math.random(i)
					members[i], members[j] = members[j], members[i]
				end
				for i, name in ipairs(members) do
					C.set_role(name, (i - 1) % roles + 1)
					k = k + 1
				end
			end
			if how == "deal" and k == 0 then return false, "Put students on teams first" end
			C.roles_save()
			return true, k .. " roles " .. (how == "deal" and "given" or how == "rotate" and "rotated" or "cleared")
		end,
		team_name = function(cmd)
			local t = cmd.team
			if type(t) ~= "number" or not C.TEAMS[t] or type(cmd.name) ~= "string" then return false, "bad request" end
			C.set_team_name(t, cmd.name)
			return true, C.TEAMS[t].name .. " team is now called " .. C.team_name(t)
		end,
		team_share = function(cmd)
			if type(cmd.on) ~= "boolean" then return false, "bad request" end
			C.set_team_share(cmd.on)
			return true, cmd.on and "Teammates share plots" or "Plots are each student's own"
		end,
		team_split = function(cmd)
			local class = class_arg(cmd.class)
			local n = cmd.count
			if class == nil then return false, "bad class" end
			if type(n) ~= "number" or n % 1 ~= 0 or n < 2 or n > #C.TEAMS then return false, "bad team count" end
			local online = {}
			for _, name in ipairs(C.roster_names()) do
				if in_classes(class, name) and not untargeted(name) then
					C.set_team(name, 0)
					if core.get_player_by_name(name) then online[#online + 1] = name end
				end
			end
			local made = C.split_teams(online, n)
			return true, made .. " students in " .. n .. " teams"
		end,
		team_clear = function(cmd)
			local class = class_arg(cmd.class)
			if class == nil then return false, "bad class" end
			local k = 0
			for _, name in ipairs(C.roster_names()) do
				if in_classes(class, name) and not untargeted(name) then
					C.set_team(name, 0)
					k = k + 1
				end
			end
			C.teams_save()
			return true, "teams cleared"
		end,
		ctf_start = function(cmd)
			local class, goal = cmd.class, cmd.goal or 3
			if type(class) ~= "number" or class % 1 ~= 0 or class < 0 or class > C.max_class then return false, "pick one class" end
			if type(goal) ~= "number" or goal % 1 ~= 0 or goal < 1 or goal > 20 then return false, "bad goal" end
			return C.ctf_start(class, goal)
		end,
		ctf_stop = function(cmd)
			local class = cmd.class
			if type(class) ~= "number" or class % 1 ~= 0 then return false, "pick one class" end
			if not C.ctf_stop(class, "The teacher ended the game.") then return false, "no game running" end
			return true, "stopped"
		end,
		hub = function(cmd)
			local player, err = student(cmd.name)
			if not player then return false, err end
			C.go_home(player, "The teacher sent you to the hub.")
			return true, cmd.name .. " sent to the hub"
		end,
		kick = function(cmd)
			local player, err = student(cmd.name)
			if not player then return false, err end
			core.kick_player(cmd.name, "The teacher removed you from the server.")
			return true, cmd.name .. " removed"
		end,
		say = function(cmd)
			local text = cmd.text
			if type(text) ~= "string" or text:match("^%s*$") then return false, "no text" end
			text = text:sub(1, 200):gsub("[%c]", " ")
			core.chat_send_all(core.colorize("#ffdd55", "Teacher: " .. text))
			return true, "sent"
		end,
	}

	-- Read what the dashboard has added since last time. The first read after the server
	-- starts skips what is already there, so old commands are never run again.
	local offset
	local function read_commands()
		local f = io.open(commands_path, "r")
		if not f then
			offset = offset or 0
			return
		end
		local size = f:seek("end")
		if offset == nil or offset > size then
			offset = size
			f:close()
			return
		end
		f:seek("set", offset)
		local chunk = f:read("*a") or ""
		f:close()
		-- Only whole lines. A partly written last line waits for next time.
		local whole = chunk:match("^(.*\n)") or ""
		offset = offset + #whole
		for line in whole:gmatch("[^\n]+") do
			local cmd = core.parse_json(line)
			if type(cmd) ~= "table" or type(cmd.id) ~= "string" then
				core.log("warning", "[classroom] dashboard: ignored a line that is not a command")
			else
				local h = handlers[cmd.cmd]
				if not h then
					core.log("warning", "[classroom] dashboard: ignored an unknown command")
					result(cmd.id, false, "unknown command")
				else
					local ok, did, text = pcall(h, cmd)
					if not ok then
						core.log("warning", "[classroom] dashboard: command failed: " .. tostring(did))
						result(cmd.id, false, "failed")
					else
						core.log("action", string.format("[classroom] dashboard: %s %s", cmd.cmd,
							did and "ok" or "refused"))
						result(cmd.id, did, text)
					end
				end
			end
		end
	end

	-- Commands are looked for twice a second so a button feels immediate. The state is written
	-- every INTERVAL seconds.
	local cmd_timer, state_timer = 0, INTERVAL
	core.register_globalstep(function(dt)
		cmd_timer = cmd_timer + dt
		state_timer = state_timer + dt
		if cmd_timer >= 0.5 then
			cmd_timer = 0
			read_commands()
		end
		if state_timer >= INTERVAL then
			state_timer = 0
			write_state()
		end
	end)

	core.log("action", "[classroom] dashboard files in " .. dir)
end
