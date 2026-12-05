import ReactNitroNetworking
import NitroModulesAppleSwift

@main
struct BuildSmoke {
  static func main() {
    let json = AnyJSON(data: Data("{\"ok\":true}".utf8))
    let p = Promise_AnyJSON.pending()
    p.resolve(result: json)
    p.addOnResolvedListener { value in
      _ = value
    }
    _ = p.toCpp()
    print("build-smoke-ok")
  }
}
