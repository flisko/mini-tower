// Mini Tower.app: shows the tower over the whole screen and gets out of the way as soon as somebody uses the Mac.
// Stopping it (SIGTERM) gives the Mac its volume back first. kill -USR1 <pid> saves shot.png, what the screen shows right now; kill -USR2 <pid> plays the order show.
import AppKit
import AudioToolbox
import CoreAudio
import WebKit
let folder = Bundle.main.bundleURL.deletingLastPathComponent()   // the app lives in the folder of the project
let config = (try? Data(contentsOf: folder.appendingPathComponent("config.json"))).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } ?? [:]
let url = URL(string: "http://127.0.0.1:\(ProcessInfo.processInfo.environment["PORT"] ?? "8484")/")!
let comeBackAfter = config["comeBackAfter"] as? Double ?? 180   // seconds without mouse and keyboard
let wanted = config["screen"] as? String ?? "wokyis"            // a part of the screen's name in System Settings

// How loud the Mac is, 0 to 1. nil = this output has no volume of its own (some screens)
func loudness(_ device: AudioDeviceID) -> Float32? { var d = device, a = volume, v = Float32(0), n = UInt32(MemoryLayout<Float32>.size); return AudioObjectGetPropertyData(d, &a, 0, nil, &n, &v) == noErr ? v : nil }
func setLoudness(_ device: AudioDeviceID, _ to: Float32) { var a = volume, v = to; AudioObjectSetPropertyData(device, &a, 0, nil, UInt32(MemoryLayout<Float32>.size), &v) }
let volume = AudioObjectPropertyAddress(mSelector: kAudioHardwareServiceDeviceProperty_VirtualMainVolume, mScope: kAudioDevicePropertyScopeOutput, mElement: kAudioObjectPropertyElementMain)
func speaker() -> AudioDeviceID {
    var id = AudioDeviceID(0), n = UInt32(MemoryLayout<AudioDeviceID>.size), a = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyDefaultOutputDevice, mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
    AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &a, 0, nil, &n, &id)
    return id
}

final class App: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    var win: NSWindow!, web: WKWebView!, item: NSStatusItem!, awayUntil = Date.distantPast, shownAt = Date(), quietAgain: Timer?, sigs: [DispatchSourceSignal] = []
    var sound: Bool { get { UserDefaults.standard.object(forKey: "sound") as? Bool ?? true } set { UserDefaults.standard.set(newValue, forKey: "sound") } }
    func applicationDidFinishLaunching(_ n: Notification) {
        let c = WKWebViewConfiguration(); c.mediaTypesRequiringUserActionForPlayback = []; c.userContentController.add(self, name: "volume"); c.userContentController.add(self, name: "log")   // page errors end up in the log
        c.userContentController.addUserScript(WKUserScript(source: "addEventListener('error', e => webkit.messageHandlers.log.postMessage(e.message + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno))", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        putBack()   // in case the last run ended in the middle of a show
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1280, height: 720), configuration: c); web.navigationDelegate = self
        win = NSWindow(contentRect: .zero, styleMask: .borderless, backing: .buffered, defer: false)
        win.level = NSWindow.Level(rawValue: NSWindow.Level.statusBar.rawValue + 1)          // over the menu bar and the Dock
        win.collectionBehavior = [.canJoinAllSpaces, .stationary, .fullScreenAuxiliary, .ignoresCycle]
        win.backgroundColor = .black; win.contentView = web; win.isReleasedWhenClosed = false
        item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        item.button?.image = NSImage(systemSymbolName: "building.2", accessibilityDescription: "Mini Tower")
        let m = NSMenu()
        for (t, a) in [("Show the tower now", #selector(showNow)), ("Play a show", #selector(play)), ("Sound", #selector(toggleSound)), ("Leave me alone for 1 hour", #selector(anHour)), ("Quit Mini Tower", #selector(quit))] { let i = NSMenuItem(title: t, action: a, keyEquivalent: ""); i.target = self; i.state = a == #selector(toggleSound) && sound ? .on : .off; m.addItem(i) }
        item.menu = m
        NotificationCenter.default.addObserver(forName: NSApplication.didChangeScreenParametersNotification, object: nil, queue: .main) { _ in self.fit() }
        web.load(URLRequest(url: url)); show()
        Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { _ in self.tick() }
        for (n, run) in [(SIGUSR1, { self.snapshot() }), (SIGUSR2, { self.rehearse() }), (SIGTERM, { NSApp.terminate(nil) })] as [(Int32, () -> Void)] { signal(n, SIG_IGN); let s = DispatchSource.makeSignalSource(signal: n, queue: .main); s.setEventHandler(handler: run); s.resume(); sigs.append(s) }
    }
    // The screen from the config; without one a Wokyis dock, then the smallest screen that is not the main one, then the main one
    func fit() {
        let named = NSScreen.screens.first { $0.localizedName.localizedCaseInsensitiveContains(wanted) }, others = NSScreen.screens.dropFirst().sorted { $0.frame.width * $0.frame.height < $1.frame.width * $1.frame.height }
        if let s = named ?? others.first ?? NSScreen.screens.first { win.setFrame(s.frame, display: true) }
    }
    func since(_ t: [CGEventType]) -> Double { t.map { CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: $0) }.min() ?? 1e9 }
    func tick() {
        if win.isVisible {
            if Date().timeIntervalSince(shownAt) > 1, since([.leftMouseDown, .rightMouseDown, .keyDown]) < 0.4 { hide() }   // a click or a key; moving the mouse is not enough
        } else if Date() > awayUntil, since([.leftMouseDown, .rightMouseDown, .keyDown, .mouseMoved, .scrollWheel, .leftMouseDragged]) > comeBackAfter { show() }
    }
    func show() { fit(); shownAt = Date(); win.orderFrontRegardless(); NSCursor.setHiddenUntilMouseMoves(true) }
    func hide() { win.orderOut(nil) }
    @objc func showNow() { awayUntil = .distantPast; DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { self.show() } }
    func rehearse() { web.evaluateJavaScript("tower.play('order')") }   // also kill -USR2 <pid>
    @objc func play() { showNow(); DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.rehearse() } }
    @objc func toggleSound(_ i: NSMenuItem) { sound.toggle(); i.state = sound ? .on : .off; web.evaluateJavaScript("tower.sound(\(sound))") }
    // This window shows the tower and nothing else
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) { decisionHandler(a.request.url?.host == url.host && a.request.url?.port == url.port ? .allow : .cancel) }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) { DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.web.evaluateJavaScript("tower.sound(\(self.sound))") } }   // the page is a module, it is ready a moment later
    @objc func anHour() { awayUntil = Date().addingTimeInterval(3600); hide() }
    @objc func quit() { NSApp.terminate(nil) }
    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) { guard m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.host == url.host else { return }; if m.name == "volume" { if let n = m.body as? Double { louder(Float32(min(100, max(0, n)) / 100)) } } else { print("page:", m.body); fflush(stdout) } }
    // For a show the Mac gets the volume of the config, 20 s after its last sound the old one comes back, unless somebody changed it in between
    func louder(_ to: Float32) {
        let d = speaker(); guard let was = loudness(d) else { return }
        let u = UserDefaults.standard; if u.object(forKey: "volumeBefore") == nil { u.set(was, forKey: "volumeBefore"); u.set(Int(d), forKey: "volumeDevice"); setLoudness(d, to); u.set(loudness(d) ?? to, forKey: "volumeShow"); print("volume: \(Int((was * 100).rounded())) to \(Int((to * 100).rounded()))"); fflush(stdout) }
        quietAgain?.invalidate(); quietAgain = Timer.scheduledTimer(withTimeInterval: 20, repeats: false) { _ in self.putBack() }
    }
    func putBack() {
        let u = UserDefaults.standard; guard u.object(forKey: "volumeBefore") != nil else { return }
        let d = AudioDeviceID(u.integer(forKey: "volumeDevice"))   // the one that was made louder, also when another one is in use by now
        if let v = loudness(d), abs(v - u.float(forKey: "volumeShow")) < 0.02 { setLoudness(d, u.float(forKey: "volumeBefore")); print("volume: back to \(Int((u.float(forKey: "volumeBefore") * 100).rounded()))") } else { print("volume: changed by hand, left alone") }
        fflush(stdout); u.removeObject(forKey: "volumeBefore"); u.removeObject(forKey: "volumeShow")
    }
    func applicationWillTerminate(_ n: Notification) { putBack() }
    func retry() { DispatchQueue.main.asyncAfter(deadline: .now() + 2) { self.web.load(URLRequest(url: url)) } }
    func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { retry() }
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { retry() }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { retry() }
    func snapshot() { // kill -USR1 <pid> saves what the screen shows, for checking from another computer
        web.evaluateJavaScript("tower.status()") { r, e in print("snapshot:", r ?? e ?? "-", "window visible:", self.win.isVisible, "on screen:", self.win.occlusionState.contains(.visible)); fflush(stdout) }
        web.takeSnapshot(with: nil) { img, _ in
            guard let t = img?.tiffRepresentation, let b = NSBitmapImageRep(data: t)?.representation(using: .png, properties: [:]) else { return }
            try? b.write(to: folder.appendingPathComponent("shot.png"))
        }
    }
}
let app = NSApplication.shared, delegate = App()
app.setActivationPolicy(.accessory); app.delegate = delegate; app.run()
