import Foundation

// Follows the NotificationCenter steps that nitro-links' HybridLinking.setOnURL uses, with its literal names.
final class Listener {
  var received: [String] = []
  var token: (any NSObjectProtocol)?
  func attach() {
    token = NotificationCenter.default.addObserver(forName: Notification.Name("NitroUIOpenURL"), object: nil, queue: .main) { [self] n in
      guard let url = n.userInfo?["url"] as? String else { return }
      NotificationCenter.default.post(name: Notification.Name("NitroUIAcknowledgeURL"), object: nil, userInfo: ["url": url])
      self.received.append(url)
    }
    NotificationCenter.default.post(name: Notification.Name("NitroUIReplayURLs"), object: nil)
  }
  func detach() {
    if let token { NotificationCenter.default.removeObserver(token) }
    token = nil
  }
}

@main enum Main {
  @MainActor static func main() {
    var failures = 0
    func check(_ ok: Bool, _ what: String) {
      print("\(ok ? "PASS" : "FAIL") \(what)")
      if !ok { failures += 1 }
    }
    func pump() { RunLoop.main.run(until: Date().addingTimeInterval(0.05)) }
    let a = "nitrowidgets://events/A", b = "nitrowidgets://events/B"

    check(IncomingURLs.openURL.rawValue == "NitroUIOpenURL" && IncomingURLs.replay.rawValue == "NitroUIReplayURLs" && IncomingURLs.acknowledge.rawValue == "NitroUIAcknowledgeURL" && IncomingURLs.urlKey == "url", "notification names match HybridLinking's literals")

    IncomingURLs.receive(URL(string: a)!, launching: true)
    pump()
    let l1 = Listener(); l1.attach(); pump()
    check(l1.received == [a], "launch URL before any listener reaches the first listener once (got \(l1.received))")

    l1.detach()
    let l2 = Listener(); l2.attach(); pump()
    check(l2.received.isEmpty, "resubscribing does not replay the delivered launch URL (got \(l2.received))")

    IncomingURLs.receive(URL(string: b)!, launching: false)
    pump()
    check(l2.received == [b], "URL while listening is delivered once (got \(l2.received))")
    l2.detach()
    let l3 = Listener(); l3.attach(); pump()
    check(l3.received.isEmpty, "acknowledged URL is not replayed to a later listener (got \(l3.received))")

    l3.received.removeAll()
    IncomingURLs.receive(URL(string: a)!, launching: false)
    pump()
    IncomingURLs.receive(URL(string: a)!, launching: false)
    pump()
    check(l3.received == [a, a], "tapping the same link twice delivers twice (got \(l3.received))")

    l3.detach()
    IncomingURLs.receive(URL(string: "nitrowidgets://c")!, launching: false)
    IncomingURLs.receive(URL(string: "nitrowidgets://d")!, launching: false)
    let l4 = Listener(); l4.attach(); pump()
    print("INFO two URLs before a listener -> replay delivered \(l4.received)")
    exit(failures == 0 ? 0 : 1)
  }
}
