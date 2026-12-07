// swift-tools-version: 6.0
import PackageDescription

let package = Package(
  name: "LayoutScrollAxisCheck",
  platforms: [.macOS(.v13)],
  products: [.executable(name: "layout-scroll-axis-check", targets: ["LayoutScrollAxisCheck"])],
  dependencies: [
    .package(path: "../packages/nitro-ui-layout-starlight")
  ],
  targets: [
    .executableTarget(
      name: "LayoutScrollAxisCheck",
      dependencies: [.product(name: "NitroLayoutProvider", package: "nitro-ui-layout-starlight")],
      path: "Sources"
    )
  ]
)
