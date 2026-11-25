// HITALL — single-file AppKit wrapper around widget.html.
// Build: see build.sh (swiftc -swift-version 5 ... -framework AppKit -framework WebKit)
import AppKit
import WebKit

private let kSettingsKey = "hitall.settings.json"
private let kPinnedKey = "hitall.pinned"
private let kAutosaveName = "HITALLWidgetWindow"
private let widgetMinSize = NSSize(width: 180, height: 110)
private let settingsMinSize = NSSize(width: 340, height: 440)

/// Borderless windows refuse key status by default; the settings form needs typing.
final class WidgetWindow: NSWindow {
    override var canBecomeKey: Bool { return true }
    override var canBecomeMain: Bool { return true }
}

/// Lets the first click on an inactive window reach the page.
final class WidgetWebView: WKWebView {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { return true }
}

/// Content view that tracks the mouse even when HITALL is not the active app / key window
/// (WKWebView only gets mouseMoved while its window is key), and reports it in CSS px from the top-left.
final class PointerTrackingView: NSView {
    var onPointer: ((CGFloat, CGFloat) -> Void)?
    var onLeave: (() -> Void)?
    private var trackingArea: NSTrackingArea?

    override func updateTrackingAreas() {
        if let area = trackingArea { removeTrackingArea(area) }
        let area = NSTrackingArea(rect: .zero,
                                  options: [.mouseMoved, .mouseEnteredAndExited, .activeAlways, .inVisibleRect],
                                  owner: self, userInfo: nil)
        addTrackingArea(area)
        trackingArea = area
        super.updateTrackingAreas()
    }

    private func report(_ event: NSEvent) {
        let p = convert(event.locationInWindow, from: nil)
        onPointer?(p.x, isFlipped ? p.y : bounds.height - p.y)
    }

    override func mouseEntered(with event: NSEvent) { report(event); super.mouseEntered(with: event) }
    override func mouseMoved(with event: NSEvent) { report(event); super.mouseMoved(with: event) }
    override func mouseExited(with event: NSEvent) { onLeave?(); super.mouseExited(with: event) }
}

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, NSWindowDelegate {
    var window: WidgetWindow!
    var webView: WidgetWebView!
    private var dragMonitor: Any?
    private var widgetFrame: NSRect?
    /// Frame to go back to when the zoom button is clicked again (nil = not zoomed).
    private var zoomRestoreFrame: NSRect?
    private var pendingPointer: CGPoint?
    private var pointerScheduled = false

    func applicationDidFinishLaunching(_ notification: Notification) {
        buildMenu()

        let initial = NSRect(x: 0, y: 0, width: 480, height: 280)
        window = WidgetWindow(contentRect: initial,
                              styleMask: [.borderless, .resizable, .miniaturizable], // miniaturizable lets the − button minimise; still no title bar
                              backing: .buffered,
                              defer: false)
        window.title = "HITALL"
        window.isOpaque = false
        window.backgroundColor = .clear
        window.hasShadow = true
        window.isMovableByWindowBackground = true
        window.acceptsMouseMovedEvents = true
        window.minSize = widgetMinSize
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.collectionBehavior = [.managed, .fullScreenNone]
        if !window.setFrameUsingName(kAutosaveName) {
            window.center()
        }
        _ = window.setFrameAutosaveName(kAutosaveName)
        applyPin(UserDefaults.standard.bool(forKey: kPinnedKey))

        let controller = WKUserContentController()
        controller.add(self, name: "hitall")
        controller.addUserScript(WKUserScript(source: settingsInjection(),
                                              injectionTime: .atDocumentStart,
                                              forMainFrameOnly: true))
        let config = WKWebViewConfiguration()
        config.userContentController = controller

        webView = WidgetWebView(frame: NSRect(origin: .zero, size: window.frame.size), configuration: config)
        webView.autoresizingMask = [.width, .height]
        webView.setValue(false, forKey: "drawsBackground")
        if #available(macOS 13.3, *) { webView.isInspectable = true }

        let container = PointerTrackingView(frame: NSRect(origin: .zero, size: window.frame.size))
        container.onPointer = { [weak self] x, y in self?.sendPointer(x: x, y: y) }
        container.onLeave = { [weak self] in self?.sendPointerLeave() }
        container.wantsLayer = true
        container.layer?.backgroundColor = NSColor.clear.cgColor
        container.autoresizingMask = [.width, .height]
        container.addSubview(webView)
        window.contentView = container

        if let url = Bundle.main.url(forResource: "widget", withExtension: "html") {
            webView.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        } else {
            webView.loadHTMLString("<body style='font:14px -apple-system;color:#fff;background:#161513'>widget.html is missing from HITALL.app/Contents/Resources</body>", baseURL: nil)
        }

        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) { [weak self] in self?.window.invalidateShadow() }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { return true }

    /// Clicking the Dock icon brings a minimised widget back.
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if window.isMiniaturized { window.deminiaturize(nil) }
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        return true
    }

    /// Zoom button: toggles between the current frame and a large frame centred on the same screen.
    private func toggleZoom() {
        if let restore = zoomRestoreFrame {
            zoomRestoreFrame = nil
            window.setFrame(restore, display: true, animate: true)
            return
        }
        let current = window.frame
        guard let visible = (window.screen ?? NSScreen.main)?.visibleFrame else { return }
        let size = NSSize(width: min(max(720, current.width), visible.width),
                          height: min(max(440, current.height), visible.height))
        let target = NSRect(x: visible.midX - size.width / 2, y: visible.midY - size.height / 2,
                            width: size.width, height: size.height)
        zoomRestoreFrame = current
        window.setFrame(target, display: true, animate: true)
    }

    func windowDidResize(_ notification: Notification) { window.invalidateShadow() }

    // MARK: pointer highlight (native mouse tracking -> page)

    /// Coalesces mouse moves to at most one JavaScript call per run-loop turn.
    private func sendPointer(x: CGFloat, y: CGFloat) {
        pendingPointer = CGPoint(x: x, y: y)
        if pointerScheduled { return }
        pointerScheduled = true
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.pointerScheduled = false
            guard let p = self.pendingPointer, let webView = self.webView else { return }
            self.pendingPointer = nil
            let js = String(format: "window.__hitallPointer && window.__hitallPointer(%.1f, %.1f)", Double(p.x), Double(p.y))
            webView.evaluateJavaScript(js, completionHandler: nil)
        }
    }

    private func sendPointerLeave() {
        pendingPointer = nil
        webView?.evaluateJavaScript("window.__hitallPointerLeave && window.__hitallPointerLeave()", completionHandler: nil)
    }

    // MARK: settings injection

    private func settingsInjection() -> String {
        guard let saved = UserDefaults.standard.string(forKey: kSettingsKey),
              let data = try? JSONSerialization.data(withJSONObject: [saved]),
              let literal = String(data: data, encoding: .utf8) else {
            return "window.__HITALL_SETTINGS__ = null;"
        }
        return "window.__HITALL_SETTINGS__ = (\(literal))[0];"
    }

    // MARK: bridge

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "hitall", let body = message.body as? [String: Any],
              let type = body["type"] as? String else { return }
        switch type {
        case "save":
            if let json = body["data"] as? String { UserDefaults.standard.set(json, forKey: kSettingsKey) }
        case "pin":
            let pinned = (body["value"] as? Bool) ?? ((body["value"] as? NSNumber)?.boolValue ?? false)
            applyPin(pinned)
            UserDefaults.standard.set(pinned, forKey: kPinnedKey)
        case "dragStart":
            startTracking(resize: false)
        case "resizeStart":
            startTracking(resize: true)
        case "resize":
            let m = (body["mode"] as? String) ?? "widget"
            setMode(m == "settings" ? .settings : m == "fortune" ? .fortune : .widget)
        case "close":
            NSApp.terminate(nil) // the ✕ button quits, same as ⌘Q
        case "minimize":
            window.miniaturize(nil)
        case "zoom":
            toggleZoom()
        case "opacity":
            break // the page paints opacity itself
        default:
            break
        }
    }

    private func applyPin(_ pinned: Bool) {
        window.level = pinned ? .floating : .normal
    }

    /// Settings needs a taller window, and the fortune draw a roomier one; the widget frame is restored afterwards.
    private enum Mode { case widget, settings, fortune }
    private var mode: Mode = .widget

    private func setMode(_ next: Mode) {
        if next == mode { return }
        if mode == .widget { widgetFrame = window.frame }
        mode = next
        switch next {
        case .settings:
            window.minSize = settingsMinSize
            grow(to: NSSize(width: 420, height: 640), onlyBelow: nil)
        case .fortune:
            window.minSize = widgetMinSize
            // only grow when the widget is smaller than a comfortable size for the tube animation
            grow(to: NSSize(width: 340, height: 300), onlyBelow: NSSize(width: 300, height: 220))
        case .widget:
            window.minSize = widgetMinSize
            if let saved = widgetFrame {
                window.setFrame(saved, display: true, animate: false)
            } else if window.frame.width < widgetMinSize.width || window.frame.height < widgetMinSize.height {
                window.setContentSize(NSSize(width: 480, height: 280))
            }
            widgetFrame = nil
        }
        window.invalidateShadow()
    }

    /// Grows the window (top-left corner stays put), clamped to the visible screen.
    private func grow(to target: NSSize, onlyBelow: NSSize?) {
        var frame = window.frame
        if let limit = onlyBelow, frame.width >= limit.width, frame.height >= limit.height { return }
        let top = frame.maxY
        frame.size = NSSize(width: max(frame.width, target.width), height: max(frame.height, target.height))
        frame.origin.y = top - frame.height
        if let visible = window.screen?.visibleFrame {
            if frame.width > visible.width { frame.size.width = visible.width }
            if frame.height > visible.height { frame.size.height = visible.height; frame.origin.y = top - frame.height }
            if frame.minY < visible.minY { frame.origin.y = visible.minY }
            if frame.maxX > visible.maxX { frame.origin.x = max(visible.minX, visible.maxX - frame.width) }
        }
        window.setFrame(frame, display: true, animate: true)
    }

    /// Never autosave the temporary settings/fortune size: put the widget frame back before quitting.
    func applicationWillTerminate(_ notification: Notification) {
        // never keep the zoomed / settings / fortune size as the saved widget size
        if mode != .widget, let saved = widgetFrame { window.setFrame(saved, display: false, animate: false) }
        if let restore = zoomRestoreFrame { window.setFrame(restore, display: false, animate: false) }
        window.saveFrame(usingName: kAutosaveName)
    }

    /// Moves or resizes the window by following the mouse until the button is released.
    /// (A local monitor is more reliable than performDrag for messages that arrive asynchronously.)
    private func startTracking(resize: Bool) {
        guard dragMonitor == nil, NSEvent.pressedMouseButtons & 1 == 1 else { return }
        let startMouse = NSEvent.mouseLocation
        let startFrame = window.frame
        dragMonitor = NSEvent.addLocalMonitorForEvents(matching: [.leftMouseDragged, .leftMouseUp]) { [weak self] event in
            guard let self = self else { return event }
            if event.type == .leftMouseUp {
                self.stopTracking()
                return event
            }
            let now = NSEvent.mouseLocation
            let dx = now.x - startMouse.x
            let dy = now.y - startMouse.y
            if resize {
                let minSize = self.window.minSize
                let width = max(minSize.width, startFrame.width + dx)
                let height = max(minSize.height, startFrame.height - dy)
                let frame = NSRect(x: startFrame.minX, y: startFrame.maxY - height, width: width, height: height)
                self.window.setFrame(frame, display: true)
            } else {
                self.window.setFrameOrigin(NSPoint(x: startFrame.minX + dx, y: startFrame.minY + dy))
            }
            return nil
        }
    }

    private func stopTracking() {
        if let monitor = dragMonitor { NSEvent.removeMonitor(monitor) }
        dragMonitor = nil
        window.invalidateShadow()
    }

    // MARK: menu

    @objc func closeWidget(_ sender: Any?) { window.close() }

    private func buildMenu() {
        let main = NSMenu()

        let appItem = NSMenuItem()
        main.addItem(appItem)
        let appMenu = NSMenu()
        _ = appMenu.addItem(withTitle: "About HITALL", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        _ = appMenu.addItem(withTitle: "Hide HITALL", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        let hideOthers = appMenu.addItem(withTitle: "Hide Others", action: #selector(NSApplication.hideOtherApplications(_:)), keyEquivalent: "h")
        hideOthers.keyEquivalentModifierMask = [.command, .option]
        _ = appMenu.addItem(withTitle: "Show All", action: #selector(NSApplication.unhideAllApplications(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        _ = appMenu.addItem(withTitle: "Quit HITALL", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu

        // Edit menu so Cmd-C/V/X/A/Z work in the settings text fields.
        let editItem = NSMenuItem()
        main.addItem(editItem)
        let edit = NSMenu(title: "Edit")
        _ = edit.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
        let redo = edit.addItem(withTitle: "Redo", action: Selector(("redo:")), keyEquivalent: "z")
        redo.keyEquivalentModifierMask = [.command, .shift]
        edit.addItem(.separator())
        _ = edit.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        _ = edit.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        _ = edit.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        _ = edit.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editItem.submenu = edit

        let windowItem = NSMenuItem()
        main.addItem(windowItem)
        let windowMenu = NSMenu(title: "Window")
        let close = windowMenu.addItem(withTitle: "Close", action: #selector(closeWidget(_:)), keyEquivalent: "w")
        close.target = self
        _ = windowMenu.addItem(withTitle: "Minimize", action: #selector(NSWindow.miniaturize(_:)), keyEquivalent: "m")
        windowItem.submenu = windowMenu
        NSApp.windowsMenu = windowMenu

        NSApp.mainMenu = main
    }
}

MainActor.assumeIsolated {
    let app = NSApplication.shared
    app.setActivationPolicy(.regular)
    let delegate = AppDelegate()
    app.delegate = delegate
    app.run()
}
