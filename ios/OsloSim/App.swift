// The game as an iPhone and iPad app: one web view, and the whole city inside the app (see files.sh). The game itself is the same files as on oslosim.no.
import SwiftUI
import WebKit
import AuthenticationServices

@main struct OsloSimApp: App {
    var body: some Scene {
        WindowGroup { Game().ignoresSafeArea().background(Color(red: 0.114, green: 0.227, blue: 0.275)).statusBarHidden().persistentSystemOverlays(.hidden).defersSystemGestures(on: .all) }
    }
}

// oslo://app/… is the folder "game" in the app, and what has been fetched from oslosim.no since
final class Files: NSObject, WKURLSchemeHandler {
    static let start = URL(string: "oslo://app/")!
    private let root = Bundle.main.bundleURL.appendingPathComponent("game", isDirectory: true).standardizedFileURL
    private let update: Update? = {
        guard let list = try? String(contentsOf: Bundle.main.bundleURL.appendingPathComponent("game/files.txt"), encoding: .utf8), let at = try? FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true) else { return nil }
        return Update(dir: at.appendingPathComponent("game", isDirectory: true), own: list)
    }()
    override init() { super.init(); if let u = update { Task.detached(priority: .utility) { do { print("new version ready:", try await u.fetch(URL(string: "https://oslosim.no/")!)) } catch { print("no new version:", error) } } } }
    private let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "json": "application/json", "webmanifest": "application/manifest+json", "webp": "image/webp", "png": "image/png", "jpg": "image/jpeg", "woff2": "font/woff2", "woff": "font/woff", "ttf": "font/ttf", "css": "text/css; charset=utf-8"]
    // everything is answered at once, so there is nothing to stop later
    func webView(_ v: WKWebView, start task: any WKURLSchemeTask) {
        guard let url = task.request.url else { return task.didFailWithError(URLError(.badURL)) }
        let path = url.path.isEmpty || url.path == "/" ? "/index.html" : url.path, name = String(path.dropFirst()), file = update?.file(name) ?? root.appendingPathComponent(path).standardizedFileURL
        let data = update?.has(name) ?? file.path.hasPrefix(root.path + "/") ? try? Data(contentsOf: file, options: .mappedIfSafe) : nil
        let head = ["Content-Type": data == nil ? "text/plain" : types[(name as NSString).pathExtension.lowercased()] ?? "application/octet-stream", "Content-Length": String(data?.count ?? 0), "Cache-Control": "no-store"]
        task.didReceive(HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: head)!)
        task.didReceive(data ?? Data()); task.didFinish()
    }
    func webView(_ v: WKWebView, stop task: any WKURLSchemeTask) {}
}

struct Game: UIViewRepresentable {
    func makeCoordinator() -> Guide { Guide() }
    func makeUIView(context: Context) -> WKWebView {
        let c = WKWebViewConfiguration(); c.setURLSchemeHandler(Files(), forURLScheme: "oslo"); c.allowsInlineMediaPlayback = true
        // app.js reads this: no button for the home screen, and nothing is missing without a network; OSLO_APP_BRIDGE enables login & camera
        c.userContentController.addUserScript(WKUserScript(source: "self.OSLO_APP='ios';self.OSLO_APP_BRIDGE=1;", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let v = WKWebView(frame: .zero, configuration: c); v.navigationDelegate = context.coordinator; v.uiDelegate = context.coordinator
        v.isOpaque = false; v.backgroundColor = .clear; v.scrollView.contentInsetAdjustmentBehavior = .never; v.scrollView.bounces = false; v.allowsLinkPreview = false
        #if DEBUG
        v.isInspectable = true
        #endif
        v.load(URLRequest(url: Files.start)); return v
    }
    func updateUIView(_ v: WKWebView, context: Context) {}
}

final class Guide: NSObject, WKNavigationDelegate, WKUIDelegate, ASWebAuthenticationPresentationContextProviding {
    private var auth: ASWebAuthenticationSession?
    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap { $0.windows }.first { $0.isKeyWindow } ?? ASPresentationAnchor()
    }
    // other sites open in the browser; /login/ uses ASWebAuthenticationSession returning to oslosim://login
    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler done: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        guard let u = a.request.url, a.targetFrame?.isMainFrame ?? true, ["http", "https", "mailto"].contains(u.scheme ?? "") else { return done(.allow) }
        done(.cancel)
        if login(u) {
            let s = ASWebAuthenticationSession(url: u, callbackURLScheme: "oslosim") { [weak v] callback, _ in
                guard let v, let callback, var comps = URLComponents(url: Files.start, resolvingAgainstBaseURL: false) else { return }
                let back = URLComponents(url: callback, resolvingAgainstBaseURL: false)
                comps.query = back?.query; comps.fragment = back?.fragment
                if let next = comps.url { Task { @MainActor in v.load(URLRequest(url: next)) } }
            }
            s.presentationContextProvider = self; s.prefersEphemeralWebBrowserSession = false; auth = s; s.start()
        } else { UIApplication.shared.open(u) }
    }
    private func login(_ u: URL) -> Bool { u.host == "hus.oslosim.no" && u.path.hasPrefix("/login/") }
    // links that ask for a new window
    func webView(_ v: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures w: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url { if u.scheme == "oslo" { v.load(a.request) } else { UIApplication.shared.open(u) } }
        return nil
    }
    // the phone may close the page to free memory while the app is in the background
    func webViewWebContentProcessDidTerminate(_ v: WKWebView) { v.load(URLRequest(url: Files.start)) }
}
