import Foundation

final class D: NSObject, URLSessionDataDelegate {
  let name: String
  let start = Date()
  var body = Data()
  let group: DispatchGroup
  var firstChunkAt: Double = -1
  var result = ""
  init(name: String, group: DispatchGroup) { self.name = name; self.group = group }
  func urlSession(_ s: URLSession, dataTask: URLSessionDataTask, didReceive response: URLResponse, completionHandler: @escaping (URLSession.ResponseDisposition) -> Void) { completionHandler(.allow) }
  func urlSession(_ s: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
    if firstChunkAt < 0 { firstChunkAt = Date().timeIntervalSince(start) }
    body.append(data)
  }
  func urlSession(_ s: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
    let t = String(format: "%.1f", Date().timeIntervalSince(start))
    if let e = error as NSError? {
      result = "ERROR \(e.domain) \(e.code)"
    } else {
      result = "OK body=\(String(decoding: body, as: UTF8.self))"
    }
    print("\(name): \(result) after \(t)s (firstChunk \(String(format: "%.1f", firstChunkAt))s)")
    fflush(stdout)
    group.leave()
  }
}

let session = URLSession(configuration: .default)
let g = DispatchGroup()
var delegates: [D] = []
func run(_ name: String, _ path: String, _ timeout: TimeInterval?, method: String = "GET") {
  var r = URLRequest(url: URL(string: "http://127.0.0.1:8787" + path)!)
  if let t = timeout { r.timeoutInterval = t }
  r.httpMethod = method
  if method == "POST" { r.httpBody = Data("x".utf8) }
  let d = D(name: name, group: g)
  delegates.append(d)
  g.enter()
  let task = session.dataTask(with: r)
  task.delegate = d
  task.resume()
}
let maxT = TimeInterval(Int32.max)
run("control-longpoll-default", "/longpoll", nil)
run("longpoll-max", "/longpoll", maxT)
run("stream-gap-max", "/stream", maxT)
run("redirect-longpoll-max", "/redirect", maxT)
run("post-longpoll-max", "/longpoll", maxT, method: "POST")
g.wait()

var ok = true
func check(_ i: Int, _ prefix: String) {
  let r = delegates[i].result
  if !r.hasPrefix(prefix) { print("ASSERT FAIL \(delegates[i].name): expected \(prefix), got \(r)"); ok = false }
}
check(0, "ERROR NSURLErrorDomain -1001")
check(1, "OK body=done:GET")
check(2, "OK body=first;second")
check(3, "OK body=done:GET")
check(4, "OK body=done:POST")
print(ok ? "ALL ASSERTIONS PASSED" : "ASSERTIONS FAILED")
exit(ok ? 0 : 1)
