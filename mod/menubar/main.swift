// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Eric Brown
// Luanti Lab menu bar switch: turns the hub's background jobs on and off.
// Build and install with: bash build.sh
import AppKit

let env = ProcessInfo.processInfo.environment
let home = NSHomeDirectory()
// overridable so the switch can be tried on stand-in jobs
let prefix = env["HUB_LABEL"] ?? "com.porttack.buildlab"
let agents = env["HUB_AGENTS"] ?? home + "/Library/LaunchAgents"
// The game job comes from "hub-local.sh autostart". A web proxy and a dashboard are
// optional jobs of their own: use whichever are installed.
func installed(_ label: String) -> Bool { FileManager.default.fileExists(atPath: "\(agents)/\(label).plist") }
var labels: [String] { [prefix, prefix + "-lwproxy", prefix + "-dashboard"].filter(installed) }
let domain = "gui/\(getuid())"

@discardableResult
func launchctl(_ args: [String]) -> Int32 {
    let p = Process()
    p.executableURL = URL(fileURLWithPath: "/bin/launchctl")
    p.arguments = args
    p.standardOutput = FileHandle.nullDevice
    p.standardError = FileHandle.nullDevice
    do { try p.run() } catch { return -1 }
    p.waitUntilExit()
    return p.terminationStatus
}

func loaded(_ label: String) -> Bool { launchctl(["print", "\(domain)/\(label)"]) == 0 }
func running() -> Int { labels.filter(loaded).count }

// Disabled as well as stopped, so that "off" is still off after the next login.
func turnOff() {
    for label in labels.reversed() {
        launchctl(["disable", "\(domain)/\(label)"])
        launchctl(["bootout", "\(domain)/\(label)"])
    }
}

func turnOn() {
    for label in labels where !loaded(label) {
        launchctl(["enable", "\(domain)/\(label)"])
        // a job that was just stopped can take a few seconds to let go
        for _ in 0..<30 {
            if launchctl(["bootstrap", domain, "\(agents)/\(label).plist"]) == 0 { break }
            Thread.sleep(forTimeInterval: 1)
        }
    }
}

// the player count from the server's latest report, if it is recent
func players() -> Int? {
    let path = home + "/luanti-hub/server.log"
    guard let file = FileHandle(forReadingAtPath: path),
          let size = try? file.seekToEnd() else { return nil }
    try? file.seek(toOffset: size > 20000 ? size - 20000 : 0)
    let text = String(decoding: (try? file.readToEnd()) ?? Data(), as: UTF8.self)
    guard let line = text.split(separator: "\n").last(where: { $0.contains("TELEMETRY") }),
          let r = line.range(of: "\"players\":") else { return nil }
    let changed = (try? FileManager.default.attributesOfItem(atPath: path)[.modificationDate]) as? Date
    if let changed, Date().timeIntervalSince(changed) > 120 { return nil }
    return Int(line[r.upperBound...].prefix { $0.isNumber })
}

switch CommandLine.arguments.dropFirst().first {
case "--status": print("\(running()) of \(labels.count) running"); exit(0)
case "--on": turnOn(); exit(0)
case "--off": turnOff(); exit(0)
default: break
}

final class Menu: NSObject, NSApplicationDelegate, NSMenuDelegate {
    let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
    var busy = false

    func applicationDidFinishLaunching(_ n: Notification) {
        let menu = NSMenu()
        menu.delegate = self
        item.menu = menu
        refresh()
        Timer.scheduledTimer(withTimeInterval: 10, repeats: true) { _ in self.refresh() }
    }

    func refresh() {
        let n = running()
        let mark = busy || (n > 0 && n < labels.count) ? "◐" : n == 0 ? "○" : "●"
        item.button?.title = "\(mark) Lab"
    }

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()
        let n = running()
        let all = labels.count
        var state = all == 0 ? "Not set up: run hub-local.sh autostart"
            : n == 0 ? "Hub is off" : n == all ? "Hub is on" : "Hub is partly on"
        if n > 0, let p = players() { state += ", \(p) playing" }
        if busy { state = "Working..." }
        menu.addItem(NSMenuItem(title: state, action: nil, keyEquivalent: ""))
        menu.addItem(.separator())
        if !busy {
            if n < labels.count { add(menu, "Turn On", #selector(on)) }
            if n > 0 { add(menu, "Turn Off", #selector(off)) }
        }
        let web = installed(prefix + "-lwproxy"), dash = installed(prefix + "-dashboard")
        if n > 0, n == all, web || dash {
            menu.addItem(.separator())
            if web { add(menu, "Open Game", #selector(game)) }
            if dash { add(menu, "Open Dashboard", #selector(dashboard)) }
        }
        menu.addItem(.separator())
        add(menu, "Quit This Menu (hub keeps its setting)", #selector(quit))
    }

    func add(_ menu: NSMenu, _ title: String, _ action: Selector) {
        let i = NSMenuItem(title: title, action: action, keyEquivalent: "")
        i.target = self
        menu.addItem(i)
    }

    func work(_ job: @escaping () -> Void) {
        busy = true
        refresh()
        DispatchQueue.global().async {
            job()
            DispatchQueue.main.async { self.busy = false; self.refresh() }
        }
    }

    @objc func on() { work(turnOn) }
    @objc func off() {
        if let p = players(), p > 0 {
            let a = NSAlert()
            a.messageText = "Turn the hub off?"
            a.informativeText = "\(p) playing now. They will be disconnected."
            a.addButton(withTitle: "Cancel")
            a.addButton(withTitle: "Turn Off")
            NSApp.activate(ignoringOtherApps: true)
            if a.runModal() != .alertSecondButtonReturn { return }
        }
        work(turnOff)
    }
    @objc func game() { NSWorkspace.shared.open(URL(string: "https://127.0.0.1:30000/")!) }
    @objc func dashboard() { NSWorkspace.shared.open(URL(string: "https://127.0.0.1:30067/")!) }
    @objc func quit() { NSApp.terminate(nil) }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let delegate = Menu()
app.delegate = delegate
app.run()
