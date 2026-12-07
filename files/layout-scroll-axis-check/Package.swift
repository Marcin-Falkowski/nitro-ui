// swift-tools-version: 6.0
import PackageDescription

let package = Package(
  name: "LayoutScrollAxisCheck",
  platforms: [.macOS(.v13)],
  products: [
    .executable(name: "layout-scroll-axis-check", targets: ["layout-scroll-axis-check"])
  ],
  dependencies: [
    .package(path: "../packages/nitro-ui-layout-starlight")
  ],
  targets: [
    .executableTarget(
      name: "layout-scroll-axis-check",
      dependencies: [.product(name: "NitroLayoutProvider", package: "nitro-ui-layout-starlight")],
      path: "Sources",
      sources: ["main.cpp"]
    )
  ],
  cxxLanguageStandard: .cxx20
)
