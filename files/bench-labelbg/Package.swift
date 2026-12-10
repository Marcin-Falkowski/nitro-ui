// swift-tools-version: 5.9
import PackageDescription

let package = Package(
  name: "LabelBench",
  platforms: [.iOS(.v16)],
  products: [.library(name: "LabelBench", targets: ["LabelBench"])],
  targets: [
    .target(name: "LabelBench"),
    .testTarget(name: "LabelBenchTests", dependencies: ["LabelBench"]),
  ]
)
