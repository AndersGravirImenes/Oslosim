// New game files from oslosim.no, without a new app. The app comes with the whole game, and only files that have changed are fetched, each checked against its checksum.
// A new version is used the next time the app starts, and only when all of it has arrived. See tools/files.py for the list. The Android app does the same in Update.java
import CryptoKit
import Foundation

struct Listing {
    var needs = 0, commits: [String] = [], sum: [String: String] = [:], size: [String: Int] = [:], text = ""
    init?(_ s: String) {
        let L = s.split(separator: "\n", omittingEmptySubsequences: false).map(String.init), top = (L.first ?? "").split(separator: " ")
        guard s.hasSuffix("\n"), L.count > 3, top.count == 2, top[0] == "oslosim", let n = Int(top[1]) else { return nil }
        text = s; needs = n; commits = L[1].split(separator: " ").map(String.init); if commits.isEmpty { return nil }
        for l in L[2..<(L.count - 1)] {
            let p = l.split(separator: " ", omittingEmptySubsequences: false).map(String.init)
            guard p.count == 3, p[0].range(of: "^[0-9a-f]{64}$", options: .regularExpression) != nil, let n = Int(p[1]), n >= 0, n < 1_000_000_000, p[2].range(of: "^[A-Za-z0-9_][A-Za-z0-9_./-]*$", options: .regularExpression) != nil, !p[2].contains("..") else { return nil }
            sum[p[2]] = p[0]; size[p[2]] = n
        }
        if sum["index.html"] == nil { return nil }
    }
    func follows(_ o: Listing) -> Bool { commits[0] != o.commits[0] && commits.contains(o.commits[0]) }
}

final class Update: @unchecked Sendable {
    static let shell = 1 // see NEEDS in tools/files.py
    static let small = 5_000_000 // more than this waits for wifi
    enum Fault: Error { case answer(String), checksum(String), broken }
    let used: Listing
    private let dir: URL, own: Listing, disk = FileManager.default
    private var now: URL { dir.appendingPathComponent("now.txt") }
    private var busy: URL { dir.appendingPathComponent("busy") }

    init?(dir: URL, own text: String) {
        guard let own = Listing(text) else { return nil }
        self.dir = dir; self.own = own; try? disk.createDirectory(at: dir, withIntermediateDirectories: true); var d = dir, r = URLResourceValues(); r.isExcludedFromBackup = true; try? d.setResourceValues(r)
        // a newer app from the store may already have more than what was fetched before
        let at = dir.appendingPathComponent("now.txt")
        if let s = try? String(contentsOf: at, encoding: .utf8), let n = Listing(s), n.follows(own), n.needs <= Self.shell, Self.whole(n, own, dir) { used = n } else { used = own; try? disk.removeItem(at: at) }
        if !disk.fileExists(atPath: busy.path) { let keep = Set(used.sum.values); for f in (try? disk.contentsOfDirectory(atPath: dir.path)) ?? [] where f != "now.txt" && !keep.contains(f) { try? disk.removeItem(at: dir.appendingPathComponent(f)) } }
    }
    private static func held(_ sum: String, _ size: Int?, _ dir: URL) -> Bool { let a = try? FileManager.default.attributesOfItem(atPath: dir.appendingPathComponent(sum).path); return a != nil && (a?[.size] as? NSNumber)?.intValue == size }
    private static func whole(_ l: Listing, _ own: Listing, _ dir: URL) -> Bool { l.sum.allSatisfy { own.sum[$0.key] == $0.value || held($0.value, l.size[$0.key], dir) } }

    // the fetched file with this name, or nil when the one in the app is the right one
    func file(_ name: String) -> URL? { guard let s = used.sum[name], own.sum[name] != s else { return nil }; return dir.appendingPathComponent(s) }
    func has(_ name: String) -> Bool { used.sum[name] != nil }

    // true when a new version is ready for the next start
    func fetch(_ site: URL) async throws -> Bool {
        let c = URLSessionConfiguration.ephemeral; c.timeoutIntervalForRequest = 30; let any = URLSession(configuration: c); c.allowsExpensiveNetworkAccess = false; c.allowsConstrainedNetworkAccess = false; let wifi = URLSession(configuration: c)
        defer { any.finishTasksAndInvalidate(); wifi.finishTasksAndInvalidate() }
        guard let s = String(data: try await get(any, site, "files.txt", String(Int(Date().timeIntervalSince1970))), encoding: .utf8), let n = Listing(s) else { throw Fault.broken }
        guard n.follows(used), n.needs <= Self.shell else { return false }
        var want: [String: String] = [:]; for (f, s) in n.sum where own.sum[f] != s && !Self.held(s, n.size[f], dir) { want[s] = f }
        let net = want.values.reduce(0) { $0 + n.size[$1]! } > Self.small ? wifi : any
        try Data().write(to: busy) // what has arrived is kept if the app is closed now
        for (s, f) in want {
            let b = try await get(net, site, f, String(s.prefix(12))); guard SHA256.hash(data: b).map({ String(format: "%02x", $0) }).joined() == s else { throw Fault.checksum(f) }
            try b.write(to: dir.appendingPathComponent(s), options: .atomic)
        }
        guard Self.whole(n, own, dir) else { throw Fault.broken }
        try Data(n.text.utf8).write(to: now, options: .atomic); try? disk.removeItem(at: busy); return true
    }
    private func get(_ net: URLSession, _ site: URL, _ name: String, _ tag: String) async throws -> Data {
        var u = URLComponents(url: site.appendingPathComponent(name), resolvingAgainstBaseURL: false)!; u.query = tag
        let (b, r) = try await net.data(for: URLRequest(url: u.url!, cachePolicy: .reloadIgnoringLocalCacheData)); guard (r as? HTTPURLResponse)?.statusCode == 200 else { throw Fault.answer(name) }; return b
    }
}
