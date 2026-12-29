// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "FoodPortions",
    platforms: [.iOS(.v16), .macOS(.v13)],
    products: [.library(name: "FoodPortions", targets: ["FoodPortions"])],
    targets: [
        .target(
            name: "FoodPortions",
            path: ".",
            exclude: ["Tests", "web", "demo", "index.html", "README.md", "LICENSE", "ASSETS.md"],
            sources: ["Sources/FoodPortions"],
            resources: [.copy("foods.json"), .copy("images")]
        ),
        .testTarget(name: "FoodPortionsTests", dependencies: ["FoodPortions"])
    ]
)
