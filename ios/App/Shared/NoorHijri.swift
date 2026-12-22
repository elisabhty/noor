import Foundation

// Calendrier hégirien (Umm al-Qura), comme src/lib/hijri.js.
struct NoorHijri: Hashable {
    let day: Int, month: Int, year: Int

    static let months = ["fr": ["Mouharram", "Safar", "Rabi al-Awwal", "Rabi ath-Thani", "Joumada al-Oula", "Joumada ath-Thania", "Rajab", "Chaabane", "Ramadan", "Chawwal", "Dhou al-Qida", "Dhou al-Hijja"],
                         "en": ["Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Ula", "Jumada al-Thani", "Rajab", "Shaban", "Ramadan", "Shawwal", "Dhu al-Qadah", "Dhu al-Hijjah"]]

    private static let calendar: Calendar = {
        var c = Calendar(identifier: .islamicUmmAlQura)
        c.timeZone = TimeZone(secondsFromGMT: 0)!
        return c
    }()

    init(_ d: NoorDay, adjust: Int = 0) {
        let date = Date(timeIntervalSince1970: Double(d.adding(adjust).epoch) * 86_400 + 43_200)
        let c = NoorHijri.calendar.dateComponents([.year, .month, .day], from: date)
        day = c.day ?? 1; month = c.month ?? 1; year = c.year ?? 0
    }
    func monthName(_ lang: String) -> String { NoorHijri.months[lang == "fr" ? "fr" : "en"]![max(0, min(11, month - 1))] }
    func label(_ lang: String) -> String { "\(day == 1 && lang == "fr" ? "1er" : String(day)) \(monthName(lang)) \(year)" }

    /// Le jour musulman en cours : après le Maghrib, on est déjà demain.
    static func now(_ place: NoorPlace, _ date: Date, state: NoorState) -> NoorHijri {
        let d = NoorTime.day(date, place.tz)
        let after = state.sunset && date >= NoorPrayers.times(place, d, madhab: state.madhab)[4]
        return NoorHijri(after ? d.adding(1) : d, adjust: state.adjust)
    }

    struct Event { let id: String, m: Int, d: Int, fr: String, en: String }
    static let events = [
        Event(id: "newyear", m: 1, d: 1, fr: "Nouvel an hégirien", en: "Islamic New Year"),
        Event(id: "ashura", m: 1, d: 10, fr: "Achoura", en: "Ashura"),
        Event(id: "ramadan", m: 9, d: 1, fr: "Ramadan", en: "Ramadan"),
        Event(id: "lastten", m: 9, d: 21, fr: "Dix dernières nuits", en: "Last ten nights"),
        Event(id: "fitr", m: 10, d: 1, fr: "Aïd al-Fitr", en: "Eid al-Fitr"),
        Event(id: "arafat", m: 12, d: 9, fr: "Jour d’Arafat", en: "Day of Arafah"),
        Event(id: "adha", m: 12, d: 10, fr: "Aïd al-Adha", en: "Eid al-Adha"),
    ]
    static func upcoming(from d: NoorDay, adjust: Int, limit: Int) -> [(event: Event, day: NoorDay, inDays: Int)] {
        var out: [(Event, NoorDay, Int)] = []
        for i in 0..<400 where out.count < limit {
            let c = d.adding(i), h = NoorHijri(c, adjust: adjust)
            if let e = events.first(where: { $0.m == h.month && $0.d == h.day }) { out.append((e, c, i)) }
        }
        return out
    }
    static func untilRamadan(_ d: NoorDay, adjust: Int) -> Int {
        for i in 0..<400 where NoorHijri(d.adding(i), adjust: adjust).month == 9 { return i }
        return 0
    }
}
