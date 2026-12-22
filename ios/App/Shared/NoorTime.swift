import Foundation

// Fuseaux et dates. Tout passe par ici : une heure s'affiche dans le fuseau de son lieu, jamais dans celui du téléphone.
// Mêmes calculs que src/lib/tz.js.

/// Une journée du calendrier civil.
struct NoorDay: Hashable, Comparable {
    let y: Int, m: Int, d: Int

    /// Jours depuis le 1er janvier 1970.
    var epoch: Int {
        let yy = m <= 2 ? y - 1 : y
        let era = (yy >= 0 ? yy : yy - 399) / 400
        let yoe = yy - era * 400
        let doy = (153 * (m + (m > 2 ? -3 : 9)) + 2) / 5 + d - 1
        return era * 146_097 + yoe * 365 + yoe / 4 - yoe / 100 + doy - 719_468
    }

    init(_ y: Int, _ m: Int, _ d: Int) { self.y = y; self.m = m; self.d = d }

    init(epoch: Int) {
        let z = epoch + 719_468
        let era = (z >= 0 ? z : z - 146_096) / 146_097
        let doe = z - era * 146_097
        let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365
        let doy = doe - (365 * yoe + yoe / 4 - yoe / 100)
        let mp = (5 * doy + 2) / 153
        d = doy - (153 * mp + 2) / 5 + 1
        m = mp + (mp < 10 ? 3 : -9)
        y = yoe + era * 400 + (m <= 2 ? 1 : 0)
    }

    init?(key: String) {
        let p = key.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3 else { return nil }
        self.init(p[0], p[1], p[2])
    }

    func adding(_ n: Int) -> NoorDay { NoorDay(epoch: epoch + n) }
    /// 0 = dimanche.
    var weekday: Int { ((epoch + 4) % 7 + 7) % 7 }
    var key: String { String(format: "%04d-%02d-%02d", y, m, d) }
    static func < (a: NoorDay, b: NoorDay) -> Bool { a.epoch < b.epoch }
}

enum NoorTime {
    /// Décalage avec UTC, en minutes. Les corrections de zonefixes.json passent avant les données du téléphone.
    static func offset(_ tz: String, _ date: Date) -> Int {
        let t = date.timeIntervalSince1970
        if let fix = NoorData.zoneFixes.first(where: { t >= $0.from && $0.zones.contains(tz) }) { return fix.offset }
        let zone = TimeZone(identifier: tz) ?? TimeZone(secondsFromGMT: 0)!
        return Int((Double(zone.secondsFromGMT(for: date)) / 60).rounded())
    }

    static func local(_ date: Date, _ tz: String) -> Int { Int(date.timeIntervalSince1970.rounded(.down)) + offset(tz, date) * 60 }

    static func day(_ date: Date, _ tz: String) -> NoorDay {
        let s = local(date, tz)
        return NoorDay(epoch: Int((Double(s) / 86_400).rounded(.down)))
    }

    /// Minutes depuis minuit, à l'heure du lieu.
    static func minutes(_ date: Date, _ tz: String) -> Int { ((local(date, tz) % 86_400 + 86_400) % 86_400) / 60 }

    /// L'instant où l'horloge du lieu affiche cette heure.
    static func instant(_ day: NoorDay, minutes: Int = 0, _ tz: String) -> Date {
        let utc = Double(day.epoch * 86_400 + minutes * 60)
        var t = utc - Double(offset(tz, Date(timeIntervalSince1970: utc)) * 60)
        t = utc - Double(offset(tz, Date(timeIntervalSince1970: t)) * 60)
        return Date(timeIntervalSince1970: t)
    }

    static func nextMidnight(_ date: Date, _ tz: String) -> Date { instant(day(date, tz).adding(1), tz) }

    /// « 16:57 » ou « 4:57 PM ».
    static func clock(_ date: Date, _ tz: String, _ lang: String) -> String {
        let m = minutes(date, tz), h = m / 60
        if lang == "fr" { return "\(h):\(String(format: "%02d", m % 60))" }
        return "\(h % 12 == 0 ? 12 : h % 12):\(String(format: "%02d", m % 60)) \(h < 12 ? "AM" : "PM")"
    }
    /// Version courte pour les petites cases : « 4:57 » en anglais.
    static func short(_ date: Date, _ tz: String, _ lang: String) -> String {
        clock(date, tz, lang).replacingOccurrences(of: " AM", with: "").replacingOccurrences(of: " PM", with: "")
    }

    /// « 1 h 27 », « 12 min ».
    static func left(_ seconds: Double, _ lang: String) -> String {
        let m = max(0, Int((seconds / 60 - 0.001).rounded(.up))), h = m / 60
        if h == 0 { return "\(m)\u{a0}min" }
        return lang == "fr" ? "\(h)\u{a0}h\u{a0}\(String(format: "%02d", m % 60))" : "\(h)h\u{a0}\(String(format: "%02d", m % 60))m"
    }

    static func diff(_ a: String, _ b: String, _ date: Date) -> Int { offset(a, date) - offset(b, date) }
    static func diffLabel(_ min: Int, _ lang: String) -> String {
        if min == 0 { return lang == "fr" ? "même heure" : "same time" }
        let a = abs(min), h = a / 60, r = a % 60, s = min > 0 ? "+" : "−"
        if lang == "fr" { return s + (h > 0 ? "\(h)\u{a0}h" : "") + (r > 0 ? (h > 0 ? "\u{a0}" : "") + String(format: "%02d", r) + (h > 0 ? "" : "\u{a0}min") : "") }
        return s + (h > 0 ? "\(h)h" : "") + (r > 0 ? String(format: "%02d", r) + "m" : "")
    }

    static let weekdays = ["fr": ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
                           "en": ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]]
    static let months = ["fr": ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
                         "en": ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]]
    static func dateLabel(_ d: NoorDay, _ lang: String, weekday: Bool = true) -> String {
        let l = lang == "fr" ? "fr" : "en", w = weekdays[l]![d.weekday], m = months[l]![d.m - 1]
        if l == "fr" { return (weekday ? "\(w) " : "") + "\(d.d == 1 ? "1er" : String(d.d)) \(m)" }
        return (weekday ? "\(w), " : "") + "\(m) \(d.d)"
    }

    /// Prochain changement d'heure dans les `hours` heures.
    static func nextShift(_ tz: String, from: Date, hours: Int = 48) -> (at: Date, delta: Int)? {
        let o = offset(tz, from)
        for i in 1...hours {
            let t = from.addingTimeInterval(Double(i) * 3600), n = offset(tz, t)
            if n != o {
                var lo = t.addingTimeInterval(-3600), hi = t
                while hi.timeIntervalSince(lo) > 60 { let mid = lo.addingTimeInterval(hi.timeIntervalSince(lo) / 2); if offset(tz, mid) == o { lo = mid } else { hi = mid } }
                return (hi, n - o)
            }
        }
        return nil
    }
}
