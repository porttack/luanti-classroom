// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
//
// The students' notes (mod/classroom/notes.lua) as a spreadsheet file.

// Every cell quoted. A cell that starts like a formula gets a leading ' so a spreadsheet shows
// it as the words a student typed instead of running it.
export function csvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

// data is notes.json: { question, students: { Name: [ { q, a, t } ] } }
export function notesCsv(data) {
  const rows = [['Name', 'Question', 'Answer', 'Saved']];
  for (const name of Object.keys(data?.students || {}).sort()) {
    for (const n of data.students[name] || []) {
      rows.push([name, n.q || '', n.a || '', Number.isFinite(n.t) ? new Date(n.t * 1000).toISOString() : '']);
    }
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
