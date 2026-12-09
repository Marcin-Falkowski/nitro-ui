// swift-tools-version: 5.9
import PackageDescription
let package = Package(
  name: "BgBench",
  platforms: [.iOS(.v16)],
  products: [.library(name: "BgBench", targets: ["BgBench"])],
  targets: [
    .target(name: "BgBench", path: "Sources/BgBench"),
    .testTarget(name: "BgBenchTests", dependencies: ["BgBench"], path: "Tests/BgBenchTests"),
  ]
)
