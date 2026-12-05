import Foundation
import NitroStorage

func expect(_ condition: @autoclosure () -> Bool, _ message: String) throws {
  if !condition() { throw NSError(domain: "probe", code: 1, userInfo: [NSLocalizedDescriptionKey: message]) }
}

func tempRoot() throws -> URL {
  let root = URL(fileURLWithPath: ProcessInfo.processInfo.environment["EVIDENCE_DIR"]!).appendingPathComponent("mmkv-root", isDirectory: true)
  try? FileManager.default.removeItem(at: root)
  try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
  return root
}

@main
struct Main {
  static func main() throws {
    let root = try tempRoot()
    setenv("NITRO_MMKV_TEST_ROOT", root.path, 1)

    let hashed = HybridMMKV(Configuration(Optional("settings"), Optional(true)))
    let unhashed = HybridMMKV(Configuration(Optional("settings"), Optional(false)))

    hashed.clearAll()
    unhashed.clearAll()
    hashed.set("k", value: .init("hashed"))
    unhashed.set("k", value: .init("unhashed"))

    let hv = hashed.getString("k")
    let uv = unhashed.getString("k")
    try expect(hv == "hashed", "hashed store should read its own value")
    try expect(uv == "unhashed", "unhashed store should read its own value")
    try expect(hashed.getString("k") != unhashed.getString("k"), "hashed and unhashed stores must stay separate")

    let mmkvDir = root.appendingPathComponent("mmkv", isDirectory: true)
    let names = try FileManager.default.contentsOfDirectory(atPath: mmkvDir.path)
    try expect(names.contains("settings"), "expected unhashed file named settings, got: \(names)")
    try expect(names.contains(where: { $0.hasPrefix("nitro-ui-storage-") }), "expected hashed file with nitro-ui-storage- prefix, got: \(names)")

    do {
      _ = HybridMMKV(Configuration(Optional("NITRO-UI-STORAGE-anything"), Optional(false)))
      throw NSError(domain: "probe", code: 2, userInfo: [NSLocalizedDescriptionKey: "expected prefix guard to throw for mixed-case reserved prefix"]) 
    } catch {
      let text = String(describing: error)
      try expect(text.localizedCaseInsensitiveContains("cannot start") || text.localizedCaseInsensitiveContains("nitro-ui-storage-"), "unexpected error for reserved prefix: \(text)")
    }

    print("PASS hashed/unhashed separation and reserved-prefix guard")
    print("FILES \(names.sorted())")
  }
}
