import Foundation

// Le verset qui convient au moment, même calcul que src/lib/verses.js.
enum NoorVerses {
    static var all: [NoorVerse] { NoorData.verses }

    static func hash(_ s: String) -> UInt32 {
        var h: UInt32 = 0x811c9dc5
        for u in s.utf16 { h = (h ^ UInt32(u)) &* 0x01000193 }
        return h
    }

    /// Les six moments de la journée : A aube, M matin, N midi, P après-midi, S soir, K nuit.
    static func window(_ place: NoorPlace, _ date: Date, madhab: String) -> (w: String, c: NoorDay) {
        let c = NoorTime.day(date, place.tz), t = NoorPrayers.times(place, c, madhab: madhab)
        if date < t[0] { return ("K", c.adding(-1)) }
        if date < t[1].addingTimeInterval(3600) { return ("A", c) }
        if date < t[2] { return ("M", c) }
        if date < t[3] { return ("N", c) }
        if date < t[4] { return ("P", c) }
        if date < t[5].addingTimeInterval(3600) { return ("S", c) }
        return ("K", c)
    }
    static func windowEnds(_ place: NoorPlace, _ c: NoorDay, madhab: String) -> [Date] {
        let t = NoorPrayers.times(place, c, madhab: madhab)
        return [t[0], t[1].addingTimeInterval(3600), t[2], t[3], t[4], t[5].addingTimeInterval(3600)]
    }

    static func occasion(_ c: NoorDay, _ w: String, adjust: Int) -> String? {
        let evening = w == "S" || w == "K"
        let h = NoorHijri(evening ? c.adding(1) : c, adjust: adjust)
        if (h.month == 10 && h.day == 1) || (h.month == 12 && h.day == 10) { return "eid" }
        if h.month == 9 { return h.day >= 21 ? "lastten" : "ramadan" }
        if h.month == 12 && h.day <= 13 { return "hajj" }
        if (c.weekday == 5 && !evening) || (c.weekday == 4 && evening) { return "friday" }
        return nil
    }

    static let themeOf = ["peace": "peace", "closer": "closeness", "understand": "guidance", "regular": "prayer", "hardship": "patience", "grateful": "gratitude"]
    private static let windows = ["A", "M", "N", "P", "S", "K"]
    private static let period = 28

    private static func shuffled(_ pool: [NoorVerse], _ seed: String) -> [NoorVerse] {
        pool.map { (hash("\(seed)|\($0.r)"), $0) }.sorted { $0.0 != $1.0 ? $0.0 < $1.0 : $0.1.r < $1.1.r }.map(\.1)
    }
    private static func at(_ l: [NoorVerse], _ n: Int) -> NoorVerse? { l.isEmpty ? nil : l[((n % l.count) + l.count) % l.count] }
    /// Si aucun passage n'est assez court, on prend dans tous.
    private static func short(_ pool: [NoorVerse], _ fits: (NoorVerse) -> Bool) -> [NoorVerse] { let p = pool.filter(fits); return p.isEmpty ? pool : p }
    private static func home(_ v: NoorVerse, _ turn: Int) -> String {
        let w = Array(v.w)
        return String(w[(Int(hash(v.r)) + turn) % w.count])
    }
    private static func month(_ w: String, _ order: Int, _ turn: Int, _ mine: String?, _ fits: (NoorVerse) -> Bool) -> [NoorVerse] {
        let pool = shuffled(short(all.filter { !$0.w.isEmpty && home($0, turn) == w }, fits), "\(w)\(turn)")
        guard let mine else { return pool }
        var a = pool.filter { $0.t.contains(mine) }[...], b = pool.filter { !$0.t.contains(mine) }[...], out: [NoorVerse] = []
        for i in 0..<pool.count { out.append((i % 3 == order % 3 && !a.isEmpty) || b.isEmpty ? a.removeFirst() : b.removeFirst()) }
        return out
    }

    static func pick(_ place: NoorPlace, _ date: Date, _ s: NoorState, theme: String? = nil, max: Int = 0) -> (verse: NoorVerse, why: String, window: String)? {
        let (w, c) = window(place, date, madhab: s.madhab)
        let day = c.epoch, order = windows.firstIndex(of: w)!, hour = Int((date.timeIntervalSince1970 / 3600).rounded(.down))
        let fits: (NoorVerse) -> Bool = { max == 0 || $0.text(s.lang).utf16.count <= max }
        func pack(_ v: NoorVerse?, _ why: String) -> (verse: NoorVerse, why: String, window: String)? { v.map { ($0, why, w) } }
        if let theme { return pack(at(shuffled(short(all.filter { $0.t.contains(theme) }, fits), "t\(theme)"), s.every == "day" ? day : s.every == "hour" ? hour : day * 6 + order), "theme") }
        if s.every == "day" { return pack(at(shuffled(short(all.filter { !$0.w.isEmpty }, fits), "d"), day), "day") }
        if let occ = occasion(c, w, adjust: s.adjust), (s.every == "hour" ? hour : order) % 2 == 0 {
            let pool = shuffled(short(all.filter { $0.o.contains(occ) }, fits), "o\(occ)")
            if !pool.isEmpty { return pack(at(pool, s.every == "hour" ? hour / 2 : day * 3 + order / 2), occ) }
        }
        let mine = s.reason.flatMap { themeOf[$0] }, i = s.every == "hour" ? hour : day % period
        let v = at(month(w, order, day / period, mine, fits), i)
        return pack(v, mine != nil && i % 3 == order % 3 && v?.t.contains(mine!) == true ? "mine" : w)
    }

    /// Quand le verset change, pour préparer les affichages à venir.
    static func changes(_ place: NoorPlace, from: Date, hours: Double, _ s: NoorState) -> [Date] {
        let end = from.addingTimeInterval(hours * 3600), d = NoorTime.day(from, place.tz)
        var out: [Date] = []
        if s.every == "hour" {
            let h = (from.timeIntervalSince1970 / 3600).rounded(.down)
            for i in 1...Int(hours) { out.append(Date(timeIntervalSince1970: (h + Double(i)) * 3600)) }
        } else {
            for i in 0...(Int(hours / 24) + 1) {
                let w = windowEnds(place, d.adding(i), madhab: s.madhab)
                out += s.every == "day" ? [w[0]] : w
            }
        }
        return out.filter { $0 > from && $0 < end }.sorted()
    }

    static func why(_ code: String, _ lang: String) -> String {
        let l: [String: (String, String)] = [
            "A": ("Pour l’aube", "For dawn"), "M": ("Pour ce matin", "For this morning"), "N": ("Pour la mi-journée", "For midday"),
            "P": ("Pour cet après-midi", "For this afternoon"), "S": ("Pour ce soir", "For this evening"), "K": ("Pour la nuit", "For the night"),
            "mine": ("Pour ton parcours", "For your journey"), "day": ("Verset du jour", "Verse of the day"), "theme": ("Verset", "Verse"),
            "friday": ("Pour le vendredi", "For Friday"), "ramadan": ("Pour le Ramadan", "For Ramadan"), "lastten": ("Pour ces dix nuits", "For these ten nights"),
            "eid": ("Pour l’Aïd", "For Eid"), "hajj": ("Pour ces jours du Hajj", "For the days of Hajj"),
        ]
        let x = l[code] ?? ("Verset", "Verse")
        return lang == "fr" ? x.0 : x.1
    }
}
