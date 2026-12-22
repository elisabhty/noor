import Foundation

// Fichiers partagés avec l'app web (src/data/*.json), copiés dans NoorWidgets/Data par `npm run data`.

struct NoorVerse: Decodable, Hashable {
    let r: String, s: Int, a: Int, b: Int?
    let ar: String, fr: String, en: String, name: String, nameFr: String, nameEn: String
    let w: String, t: [String], o: [String]

    var reference: String { "\(name) \(r)" }
    func text(_ lang: String) -> String { lang == "fr" ? fr : en }
}

struct NoorMethod: Decodable {
    let fr: String, en: String
    let f: Double
    let i: Double?, int: Double?, ramadanInt: Double?, m: Double?
    let adj: [String: Double]?
    let round: String?
    let moon: Bool?
}

struct NoorMethodFile: Decodable {
    let methods: [String: NoorMethod]
    let countries: [String: String]
    let `default`: String
}

struct NoorZoneFix: Decodable { let zones: [String]; let from: Double; let offset: Int }

/// Ville principale d'un fuseau : [nom fr, nom en, latitude, longitude, pays].
struct NoorZoneCity: Decodable {
    let fr: String, en: String, lat: Double, lng: Double, cc: String
    init(from decoder: Decoder) throws {
        var c = try decoder.unkeyedContainer()
        fr = try c.decode(String.self); en = try c.decode(String.self)
        lat = try c.decode(Double.self); lng = try c.decode(Double.self); cc = try c.decode(String.self)
    }
}
struct NoorZoneFile: Decodable { let main: [String: NoorZoneCity]; let links: [String: String] }

struct NoorSkyStop: Decodable {
    let alt: Double, colors: [String]
    init(from decoder: Decoder) throws {
        var c = try decoder.unkeyedContainer()
        alt = try c.decode(Double.self)
        colors = [try c.decode(String.self), try c.decode(String.self), try c.decode(String.self)]
    }
}

enum NoorData {
    /// Dossier des fichiers pour les tests ; sinon, le paquet de l'app ou du widget.
    static var directory: URL?

    private static func load<T: Decodable>(_ name: String, _ type: T.Type) -> T? {
        let url = directory?.appendingPathComponent("\(name).json") ?? Bundle.main.url(forResource: name, withExtension: "json")
        guard let url, let data = try? Data(contentsOf: url) else { return nil }
        return try? JSONDecoder().decode(T.self, from: data)
    }

    static let verses: [NoorVerse] = load("verses", [NoorVerse].self) ?? []
    static let methods: NoorMethodFile = load("methods", NoorMethodFile.self) ?? NoorMethodFile(methods: [:], countries: [:], default: "mwl")
    static let zoneFixes: [NoorZoneFix] = load("zonefixes", [NoorZoneFix].self) ?? []
    static let zones: NoorZoneFile = load("zones", NoorZoneFile.self) ?? NoorZoneFile(main: [:], links: [:])
    static let sky: [NoorSkyStop] = load("sky", [NoorSkyStop].self) ?? []
    static let moments: NoorMomentFile = load("moments", NoorMomentFile.self) ?? NoorMomentFile(refs: [:], rules: [])

    static func canon(_ tz: String) -> String { zones.links[tz] ?? tz }
}
