import Foundation

/// Tout ce qu'un widget, Siri ou la Dynamic Island montre à un instant donné, calculé d'un coup.
struct NoorSnapshot {
    let date: Date
    let state: NoorState
    let place: NoorPlace
    let context: NoorContext
    let today: NoorDay
    let five: [NoorPrayer]
    let next: NoorPrayer
    let previous: NoorPrayer
    /// La prière dont c'est le temps, et sa fin.
    let current: NoorPrayer?
    let end: Date?
    let hijri: NoorHijri
    let moment: NoorMoment?
    let title: String, sub: String, source: String

    var lang: String { state.lang }
    var fr: Bool { state.lang == "fr" }
    var progress: Double { max(0, min(1, date.timeIntervalSince(previous.date) / max(1, next.date.timeIntervalSince(previous.date)))) }
    var city: String { (place.guess == true ? "≈ " : "") + place.city(lang) }
    var night: Bool { let h = NoorTime.minutes(date, place.tz) / 60; return h >= 22 || h < 5 }
    var paused: Bool { state.flags.contains("pause") }
    /// Le moment presse : il passe devant la prochaine prière, même sur un petit widget.
    var urgent: Bool { ["now", "last", "iftar", "suhoor", "soon"].contains(moment?.rule.id ?? "") }
    func done(_ p: NoorPrayer) -> Bool { context.marks[p.day.key]?[p.key.rawValue] != nil }

    init(_ date: Date, state: NoorState = NoorStore.state, place chosen: NoorPlace? = nil, context ctx: NoorContext? = nil) {
        self.date = date; self.state = state
        let place = chosen ?? NoorSnapshot.here(state), c = ctx ?? NoorStore.context(state)
        self.place = place; context = c
        today = NoorTime.day(date, place.tz)
        five = NoorPrayers.five(place, today, madhab: state.madhab)
        let after = NoorPrayers.upcoming(place, after: date, madhab: state.madhab)
        next = after.first ?? five[0]
        previous = NoorPrayers.previous(place, before: date, madhab: state.madhab) ?? five[0]
        let stop = NoorPrayers.end(of: previous, place, madhab: state.madhab)
        current = stop > date ? previous : nil
        end = stop > date ? stop : nil
        hijri = NoorHijri.now(place, date, state: state)
        moment = NoorMoments.at(place, date, c).first
        if let m = moment { let t = NoorMoments.text(m, place, date, state.lang, c, live: true); title = t.title; sub = t.sub; source = t.source } else { title = ""; sub = ""; source = "" }
    }

    /// Le lieu du téléphone, ou la grande ville de son fuseau tant que l'app n'a rien enregistré.
    static func here(_ state: NoorState) -> NoorPlace {
        if let p = state.resolve() { return p }
        let zone = NoorData.canon(TimeZone.autoupdatingCurrent.identifier)
        if let z = NoorData.zones.main[zone] { return NoorPlace(id: "guess", fr: z.fr, en: z.en, cc: z.cc, lat: z.lat, lng: z.lng, tz: zone, guess: true) }
        return NoorPlace(id: "guess", fr: "Paris", en: "Paris", cc: "FR", lat: 48.8534, lng: 2.3488, tz: "Europe/Paris", guess: true)
    }

    /// « à 16:57 », et pendant le Ramadan « iftar à 18:16 » ou « fin du souhour à 6:45 ».
    var nextLine: String {
        let at = NoorTime.clock(next.date, place.tz, lang), ramadan = !paused && NoorHijri(next.day, adjust: state.adjust).month == 9
        if ramadan && next.key == .maghrib { return fr ? "iftar à \(at)" : "iftar at \(at)" }
        if ramadan && next.key == .fajr { return fr ? "fin du souhour à \(at)" : "suhoor ends at \(at)" }
        return fr ? "à \(at)" : "at \(at)"
    }

    /// Les autres lieux, dans l'ordre choisi dans l'app.
    var others: [NoorPlace] { state.places.filter { $0.id != place.id } }

    // MARK: Préparer les affichages à venir

    /// Les instants où ce que montre un widget change : prières, moments, verset, couleur du ciel, minuit.
    static func steps(_ place: NoorPlace, _ state: NoorState, _ ctx: NoorContext, from: Date, hours: Double, verse: Bool = true, minutes: Int = 0, limit: Int = 90) -> [Date] {
        let end = from.addingTimeInterval(hours * 3600)
        var out: [Date] = NoorPrayers.upcoming(place, after: from, madhab: state.madhab).map(\.date) + NoorMoments.boundaries(place, from: from, hours: hours, ctx)
        if verse { out += NoorVerses.changes(place, from: from, hours: hours, state) }
        out.append(NoorTime.nextMidnight(from, place.tz))
        // Le ciel : un nouvel affichage dès que le soleil a bougé de quelques degrés, plus souvent au lever et au coucher.
        var last = NoorSun.altitude(from, lat: place.lat, lng: place.lng), t = from
        while t < end {
            t = t.addingTimeInterval(600)
            let a = NoorSun.altitude(t, lat: place.lat, lng: place.lng), step = a > -14 && a < 14 ? 3.5 : 14.0
            if abs(a - last) >= step { out.append(t); last = a }
        }
        // Avant iOS 18, le temps restant ne se met pas à jour seul : une étape par minute au début.
        for i in 1..<max(1, minutes) { out.append(Date(timeIntervalSince1970: ((from.timeIntervalSince1970 / 60).rounded(.down) + Double(i)) * 60)) }
        var seen = Set<Int>(), kept: [Date] = [from]
        for d in out.filter({ $0 > from && $0 < end }).sorted() where seen.insert(Int(d.timeIntervalSince1970 / 30)).inserted { kept.append(d) }
        return Array(kept.prefix(limit))
    }
}

/// Adresses ouvertes par les widgets. src/lib/links.js n'accepte que celles-ci.
enum NoorLink {
    static func url(_ path: String) -> URL { URL(string: "noor://\(path)") ?? URL(string: "noor://today")! }
    static func of(_ m: NoorMoment?) -> URL {
        guard let m, let act = m.rule.act else { return url("today") }
        switch act {
        case "pray": return url("prayers")
        case "tasbih": return url("dhikr?seq=1")
        case "salawat": return url("dhikr?salawat=1")
        case "kahf": return url("quran/18")
        case "night", "morning", "evening": return url("read/\(act)?key=\(m.key)")
        case "calendar": return url("calendar")
        case "fasting": return url("calendar/fasting")
        default: return url("today")
        }
    }
    static func verse(_ v: NoorVerse) -> URL { url("quran/\(v.s):\(v.a)") }
}
