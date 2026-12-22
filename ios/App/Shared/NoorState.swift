import Foundation

/// Un lieu enregistré dans l'app.
struct NoorPlace: Codable, Hashable {
    struct Angles: Codable, Hashable { let f: Double, i: Double }
    var id: String
    var fr: String, en: String, cc: String
    var lat: Double, lng: Double, tz: String
    var label: String?
    var method: String?
    var adj: [String: Double]?
    var custom: Angles?
    var bell: Bool?
    /// Vrai quand Noor devine la ville d'après le fuseau du téléphone.
    var guess: Bool?

    func city(_ lang: String) -> String { lang == "fr" ? fr : en }
    /// « Maman » si le lieu a un petit nom, sinon la ville.
    func title(_ lang: String) -> String { if let l = label, !l.isEmpty { return l }; return (guess == true ? "≈ " : "") + city(lang) }
}

/// Rappels choisis dans l'app.
struct NoorReminders: Codable, Hashable {
    struct Prayer: Codable, Hashable { var on: Bool?, before: Int?, last: Bool? }
    var prayers: [String: Prayer]?
    /// Verset du jour : autour d'une prière (`prayer`, `after` minutes) ou à heure fixe (`at` minutes depuis minuit).
    struct Verse: Codable, Hashable { var on: Bool?, prayer: String?, after: Int?, at: Int? }
    var verse: Verse?
    var kahf: Bool?
    /// Réveil de Fajr (iOS 26) : `fajr`, `last` (au plus tard) ou `suhoor`.
    struct Alarm: Codable, Hashable { var on: Bool?, mode: String?, minutes: Int? }
    var alarm: Alarm?
}

/// Tout ce que l'app partage avec les widgets, écrit d'un bloc dans l'App Group sous la clé `noor.v2`.
struct NoorState: Codable {
    var lang = "fr"
    var name = ""
    var here = ""
    var follow = true
    var phoneZone = ""
    var places: [NoorPlace] = []
    var madhab = "shafi"
    var adjust = 0
    var sunset = true
    var every = "moment"
    var reason: String?
    var flags: [String] = []
    var weights: [String: Int] = [:]
    var hidden: [String: String] = [:]
    var qada = 0
    var remind: NoorReminders?

    init() {}
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        lang = try c.decodeIfPresent(String.self, forKey: .lang) ?? "fr"
        name = try c.decodeIfPresent(String.self, forKey: .name) ?? ""
        here = try c.decodeIfPresent(String.self, forKey: .here) ?? ""
        follow = try c.decodeIfPresent(Bool.self, forKey: .follow) ?? true
        phoneZone = try c.decodeIfPresent(String.self, forKey: .phoneZone) ?? ""
        places = try c.decodeIfPresent([NoorPlace].self, forKey: .places) ?? []
        madhab = try c.decodeIfPresent(String.self, forKey: .madhab) ?? "shafi"
        adjust = try c.decodeIfPresent(Int.self, forKey: .adjust) ?? 0
        sunset = try c.decodeIfPresent(Bool.self, forKey: .sunset) ?? true
        every = try c.decodeIfPresent(String.self, forKey: .every) ?? "moment"
        reason = try c.decodeIfPresent(String.self, forKey: .reason)
        flags = try c.decodeIfPresent([String].self, forKey: .flags) ?? []
        weights = try c.decodeIfPresent([String: Int].self, forKey: .weights) ?? [:]
        hidden = try c.decodeIfPresent([String: String].self, forKey: .hidden) ?? [:]
        qada = try c.decodeIfPresent(Int.self, forKey: .qada) ?? 0
        remind = try c.decodeIfPresent(NoorReminders.self, forKey: .remind)
    }

    /// Le lieu où se trouve le téléphone. S'il a changé de fuseau depuis la dernière ouverture de l'app, Noor suit :
    /// un lieu enregistré dans ce fuseau, sinon la ville principale du fuseau, signalée par « ≈ ».
    func resolve(phone: String = NoorData.canon(TimeZone.autoupdatingCurrent.identifier)) -> NoorPlace? {
        let base = places.first { $0.id == here } ?? places.first
        if !follow || phoneZone.isEmpty || phone == phoneZone { return base }
        if let p = places.first(where: { NoorData.canon($0.tz) == phone }) { return p }
        if let z = NoorData.zones.main[phone] {
            return NoorPlace(id: "guess", fr: z.fr, en: z.en, cc: z.cc, lat: z.lat, lng: z.lng, tz: phone, guess: true)
        }
        return base
    }

    /// Langue affichée : celle de l'app, sinon celle du téléphone avant la première ouverture.
    static var systemLang: String { (Locale.preferredLanguages.first ?? "fr").hasPrefix("fr") ? "fr" : "en" }
}

/// L'App Group : l'app écrit, les widgets lisent, et les boutons des widgets écrivent leurs gestes.
enum NoorStore {
    static let group = "group.com.hormend.noor"
    static var defaults: UserDefaults { UserDefaults(suiteName: group) ?? .standard }

    static func string(_ key: String) -> String { defaults.string(forKey: key) ?? "" }
    private static func json<T: Decodable>(_ key: String, _ type: T.Type) -> T? { string(key).data(using: .utf8).flatMap { try? JSONDecoder().decode(T.self, from: $0) } }
    private static func save<T: Encodable>(_ key: String, _ value: T) {
        let e = JSONEncoder(); e.outputFormatting = [.sortedKeys]
        if let d = try? e.encode(value), let s = String(data: d, encoding: .utf8) { defaults.set(s, forKey: key) }
    }

    static var state: NoorState {
        if let s = json("noor.v2", NoorState.self) { return s }
        var s = NoorState(); s.lang = NoorState.systemLang; return s
    }

    /// Prières cochées : { "2026-12-22": { "fajr": 1782110000 } }.
    static var marks: [String: [String: Double]] { get { json("marks", [String: [String: Double]].self) ?? [:] } set { save("marks", newValue) } }
    /// Moments déjà faits : { "kahf": "2026-12-25", "tasbih": "2026-12-22:dhuhr" }.
    static var done: [String: String] { get { json("done", [String: String].self) ?? [:] } set { save("done", newValue) } }
    static var dhikr: NoorDhikrState { get { json("dhikr", NoorDhikrState.self) ?? NoorDhikrState() } set { save("dhikr", newValue) } }

    /// Chaque geste fait depuis un widget avance ce compteur : l'app sait alors qu'elle doit relire.
    static func touched() { defaults.set(String(Int(Date().timeIntervalSince1970 * 1000)), forKey: "widgetTouch") }

    static func toggleMark(_ prayer: NoorPrayer, now: Date = Date()) {
        var all = marks, day = all[prayer.day.key] ?? [:]
        if day[prayer.key.rawValue] == nil { day[prayer.key.rawValue] = now.timeIntervalSince1970.rounded(.down) } else { day[prayer.key.rawValue] = nil }
        all[prayer.day.key] = day.isEmpty ? nil : day
        marks = all; touched()
    }

    static func context(_ s: NoorState) -> NoorContext {
        NoorContext(madhab: s.madhab, adjust: s.adjust, flags: s.flags, marks: marks, done: done, weights: s.weights, hidden: s.hidden, qada: s.qada)
    }
}

// MARK: - Dhikr

struct NoorDhikrState: Codable, Hashable {
    /// `idx` : formule choisie. `count` : compteur. `seq` : enchaînement 33 · 33 · 34 après la prière.
    var idx = 0, count = 0, total = 0
    var day = ""
    var seq = false
    var finished = false

    init() {}
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        idx = try c.decodeIfPresent(Int.self, forKey: .idx) ?? 0
        count = try c.decodeIfPresent(Int.self, forKey: .count) ?? 0
        total = try c.decodeIfPresent(Int.self, forKey: .total) ?? 0
        day = try c.decodeIfPresent(String.self, forKey: .day) ?? ""
        seq = try c.decodeIfPresent(Bool.self, forKey: .seq) ?? false
        finished = try c.decodeIfPresent(Bool.self, forKey: .finished) ?? false
    }

    /// Le compteur repart de zéro chaque jour.
    func on(_ today: String) -> NoorDhikrState { if day == today { return self }; var x = self; x.count = 0; x.day = today; x.finished = false; if seq { x.idx = 0 }; return x }

    /// +1, avec passage tout seul à la formule suivante dans l'enchaînement. Même règle que src/lib/dhikr.js.
    func plusOne(_ today: String) -> NoorDhikrState {
        var x = on(today)
        if x.finished { x.finished = false; x.idx = 0; x.count = 0 }
        x.total += 1; x.count += 1
        if x.seq && x.count >= NoorDhikr.items[x.idx].target {
            if x.idx >= 2 { x.finished = true } else { x.idx += 1; x.count = 0 }
        }
        return x
    }
}

struct NoorDhikrItem { let ar: String, tr: String, fr: String, en: String, target: Int }

enum NoorDhikr {
    /// Même ordre que src/lib/dhikr.js.
    static let items: [NoorDhikrItem] = [
        NoorDhikrItem(ar: "سُبْحَانَ ٱللَّٰهِ", tr: "Subhan Allah", fr: "Gloire à Allah", en: "Glory be to Allah", target: 33),
        NoorDhikrItem(ar: "ٱلْحَمْدُ لِلَّٰهِ", tr: "Alhamdulillah", fr: "Louange à Allah", en: "Praise be to Allah", target: 33),
        NoorDhikrItem(ar: "ٱللَّٰهُ أَكْبَرُ", tr: "Allahu Akbar", fr: "Allah est le plus grand", en: "Allah is the Greatest", target: 34),
        NoorDhikrItem(ar: "أَسْتَغْفِرُ ٱللَّٰهَ", tr: "Astaghfirullah", fr: "Je demande pardon à Allah", en: "I seek Allah’s forgiveness", target: 100),
        NoorDhikrItem(ar: "لَا إِلَٰهَ إِلَّا ٱللَّٰهُ", tr: "La ilaha illa Allah", fr: "Nulle divinité sauf Allah", en: "There is no god but Allah", target: 100),
        NoorDhikrItem(ar: "ٱللَّٰهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ", tr: "Allahumma salli ala Muhammad", fr: "Ô Allah, prie sur Muhammad", en: "O Allah, send blessings on Muhammad", target: 100),
    ]
}
