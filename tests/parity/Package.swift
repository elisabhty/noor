// swift-tools-version: 5.9
import PackageDescription

// Vérifie que les widgets (Swift) et l'app (JavaScript) donnent exactement les mêmes réponses.
// `npm run parity` fabrique les cas avec le code de l'app, puis lance ce programme avec le code des widgets.
let package = Package(
    name: "parity",
    targets: [.executableTarget(name: "parity", path: "Sources/parity")]
)
