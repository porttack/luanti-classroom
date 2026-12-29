#!/bin/bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Eric Brown
# Build "Luanti Lab.app" into ~/Applications, start it, and have it open at login.
# Needs Apple's command line tools: xcode-select --install
set -e
cd "$(dirname "$0")"
app="$HOME/Applications/Luanti Lab.app"
mkdir -p "$app/Contents/MacOS"
swiftc -O main.swift -o "$app/Contents/MacOS/luantilab"
cat > "$app/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Luanti Lab</string>
  <key>CFBundleIdentifier</key><string>com.porttack.luantilab.menu</string>
  <key>CFBundleExecutable</key><string>luantilab</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>LSUIElement</key><true/>
</dict></plist>
PLIST
codesign --force -s - "$app" 2>/dev/null
echo "Built $app"

label="com.porttack.luantilab.menu"
plist="$HOME/Library/LaunchAgents/$label.plist"
mkdir -p "$HOME/Library/LaunchAgents"
cat > "$plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key><array><string>$app/Contents/MacOS/luantilab</string></array>
  <key>RunAtLoad</key><true/>
  <key>LimitLoadToSessionType</key><string>Aqua</string>
</dict></plist>
PLIST
launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
for i in 1 2 3 4 5; do
  launchctl bootstrap "gui/$(id -u)" "$plist" 2>/dev/null && break
  sleep 1
done
echo "Look for Lab in the menu bar."
