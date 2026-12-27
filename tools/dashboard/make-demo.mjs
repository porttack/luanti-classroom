#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
//
// Builds the demo of the teacher dashboard for the static site: the real page
// (public/index.html) plus a pretend server (demo-sim.js), written to assets/demo/.
//
//   node make-demo.mjs          write assets/demo/pane.html and sim.js
//   node make-demo.mjs --check  fail if those files are out of date (the test uses this)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../../assets/demo');

export function build() {
  let page = fs.readFileSync(path.join(here, 'public/index.html'), 'utf8');
  const sim = fs.readFileSync(path.join(here, 'demo-sim.js'), 'utf8');
  const swap = (from, to) => {
    if (page.split(from).length !== 2) throw new Error('make-demo: expected exactly one ' + JSON.stringify(from));
    page = page.replace(from, () => to);
  };
  swap('<title>Luanti Lab dashboard</title>', '<title>Luanti Lab dashboard (demo)</title>');
  swap('</style>', '  #demo { padding: 4px 10px; background: #3b3320; color: #f0d27a; font-size: 12px; border-bottom: 1px solid #5a4d2b; }\n  #logout { display: none; }\n</style>');
  swap('<div id="app" hidden>', '<div id="demo">Demo. Five invented students, no game behind them. Reload to start over.</div>\n<div id="app" hidden>');
  swap('<script>\nconst $ =', '<script src="sim.js"></script>\n<script>\nconst $ =');
  return { 'pane.html': page, 'sim.js': sim };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = build();
  if (process.argv.includes('--check')) {
    let bad = false;
    for (const [name, text] of Object.entries(files)) {
      let have = '';
      try { have = fs.readFileSync(path.join(outDir, name), 'utf8'); } catch {}
      if (have !== text) { console.error('out of date: assets/demo/' + name + ' (run node tools/dashboard/make-demo.mjs)'); bad = true; }
    }
    process.exit(bad ? 1 : 0);
  }
  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(outDir, name), text);
  console.log('wrote', Object.keys(files).map((n) => 'assets/demo/' + n).join(', '));
}
