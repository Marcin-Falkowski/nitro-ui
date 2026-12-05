// swift-tools-version: 6.4
import PackageDescription

let package = Package(
  name: "StorageHashIdProbe",
  platforms: [.macOS(.v13)],
  dependencies: [
    .package(name: "NitroStorage", path: "../../packages/nitro-mmkv"),
    .package(name: "nitro-core", path: "../../packages/nitro-core"),
  ],
  targets: [
    .executableTarget(
      name: "StorageHashIdProbe",
      dependencies: [
        .product(name: "NitroStorage", package: "NitroStorage"),
      ]
    )
  ]
)
