-- SPDX-License-Identifier: GPL-3.0-or-later
-- Copyright (C) 2026 Eric Brown

-- Notes: students write observations in the game. The teacher sets a question from the
-- dashboard and can open the notebook on everyone's screen; a student can also open it at
-- any time with /notes. There is one answer per student per question, which they can change.
-- With no question set it is a free notebook page. The dashboard shows the answers and
-- downloads them all as a spreadsheet file.
--
-- Kept in <world>/dashboard/notes.json. These are students' words about their schoolwork:
-- treat the file as a student record.

return function(C)
	local dir = core.get_worldpath() .. "/dashboard"
	core.mkdir(dir)
	local path = dir .. "/notes.json"
	local MAX_ANSWER, MAX_QUESTION = 2000, 300
	local question = ""
	local notes = {} -- student -> list of { q = question, a = answer, t = os.time() }
	local open = {} -- student -> the question their open notebook is showing

	do
		local f = io.open(path, "r")
		if f then
			local data = core.parse_json(f:read("*a") or "")
			f:close()
			if type(data) == "table" then
				question = type(data.question) == "string" and data.question or ""
				for name, list in pairs(type(data.students) == "table" and data.students or {}) do
					notes[name] = {}
					for _, n in ipairs(type(list) == "table" and list or {}) do
						if type(n) == "table" and type(n.a) == "string" then
							table.insert(notes[name], { q = type(n.q) == "string" and n.q or "", a = n.a, t = n.t })
						end
					end
				end
			end
		end
	end

	local function save()
		local tmp = path .. ".tmp"
		local f = io.open(tmp, "w")
		if not f then
			core.log("warning", "[classroom] notes: could not save notes.json")
			return false
		end
		f:write(core.write_json({ question = question, students = next(notes) and notes or nil }) or "{}")
		f:close()
		return os.rename(tmp, path)
	end

	local function find(name, q)
		for i, n in ipairs(notes[name] or {}) do
			if n.q == q then
				return n, i
			end
		end
	end

	function C.note_question()
		return question
	end
	-- This student's answer to the question now being asked, or nil.
	function C.note_answer(name)
		local n = find(name, question)
		return n and n.a
	end

	local function show(name)
		open[name] = question
		local n = find(name, question)
		local esc = core.formspec_escape
		core.show_formspec(name, "classroom:notes", table.concat({
			"formspec_version[4]size[11,8]",
			"textarea[0.5,0.4;10,1.6;;;", esc(question ~= "" and question or "My notes"), "]",
			"textarea[0.5,2.2;10,4.4;answer;Your answer;", esc(n and n.a or ""), "]",
			"button[0.5,6.9;3,0.8;save;Save]",
			"button_exit[7.5,6.9;3,0.8;close;Close]",
		}))
	end

	local function tidy(s, max)
		s = s:gsub("\r\n?", "\n"):gsub("[%z\1-\9\11-\31\127]", " ")
		s = s:match("^%s*(.-)%s*$"):sub(1, max)
		-- Do not leave half a character at the cut.
		return (s:gsub("[\194-\244][\128-\191]*$", function(tail)
			local b = tail:byte(1)
			local need = b >= 240 and 4 or b >= 224 and 3 or 2
			return #tail < need and "" or tail
		end))
	end

	core.register_on_player_receive_fields(function(player, formname, fields)
		if formname ~= "classroom:notes" then
			return
		end
		local name = player:get_player_name()
		local q = open[name]
		if q and fields.answer then
			local a = tidy(fields.answer, MAX_ANSWER)
			local n, i = find(name, q)
			local changed = false
			if a ~= "" and (not n or n.a ~= a) then
				if n then
					n.a, n.t = a, os.time()
				else
					notes[name] = notes[name] or {}
					table.insert(notes[name], { q = q, a = a, t = os.time() })
				end
				changed = true
			elseif a == "" and n and fields.save then
				table.remove(notes[name], i) -- cleared on purpose
				changed = true
			end
			if changed and save() then
				core.chat_send_player(name, core.colorize("#9fd8a0", "Your note is saved."))
			end
		end
		if fields.quit then
			open[name] = nil
		end
		return true
	end)

	core.register_chatcommand("notes", {
		description = "Write or change your note",
		func = function(name)
			if not core.get_player_by_name(name) then
				return false, "You are not online."
			end
			show(name)
			return true
		end,
	})

	local function ask_line()
		return core.colorize("#9fd8ff", "Question from your teacher: " .. question .. "  Type /notes to answer.")
	end

	function C.set_note_question(text)
		question = tidy(text, MAX_QUESTION):gsub("\n", " ")
		save()
		if question ~= "" then
			core.chat_send_all(ask_line())
		end
	end

	function C.open_notes(name)
		if core.get_player_by_name(name) then
			show(name)
		end
	end

	core.register_on_joinplayer(function(player)
		local name = player:get_player_name()
		core.after(4, function()
			if question ~= "" and core.get_player_by_name(name) and not C.is_staff(name) and not find(name, question) then
				core.chat_send_player(name, ask_line())
			end
		end)
	end)
	core.register_on_leaveplayer(function(player)
		open[player:get_player_name()] = nil
	end)
end
