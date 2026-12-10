// swift-tools-version:5.9
import PackageDescription

let package = Package(
  name: "Fitter",
  platforms: [.iOS(.v15)],
  products: [.library(name: "Fitter", targets: ["Fitter"])],
  targets: [
    .target(name: "Fitter"),
    .testTarget(name: "FitterTests", dependencies: ["Fitter"]),
  ]
)
