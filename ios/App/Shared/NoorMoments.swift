import Foundation

// Le cerveau de Noor côté widgets. Lit les mêmes règles que src/lib/moments.js et doit répondre pareil (voir tests/parity).

struct NoorAnchor: Decodable {
    let name: String, offset: Double
    init(from decoder: Decoder) throws { var c = try decoder.unkeyedContainer(); name = try c.decode(String.self); offset = try c.decode(Double.self) }
}
struct NoorRule: Decodable {
    struct HijriTest: Decodable { let m: [Int]?, d: [Int]?, not: [Int]?, shift: Int? }
    let id: String, p: Int
    let from: NoorAnchor, to: NoorAnchor
    let mark: Bool?
    let need: [String]?, no: [String]?, skip: [String]?
    let dow: [Int]?
    let hijri: HijriTest?
    let notBefore: Int?
    let done: String?, act: String?, count: String?, icon: String, ref: String?
    let fr: [String], en: [String]
    let wfr: String?, wen: String?
}
struct NoorMomentFile: Decodable { let refs: [String: [String]]; let rules: [NoorRule] }

struct NoorContext {
    var madhab = "shafi"
    var adjust = 0
    var flags: [String] = []
    var marks: [String: [String: Double]] = [:]
    var done: [String: String] = [:]
    var weights: [String: Int] = [:]
    var hidden: [String: String] = [:]
    var qada = 0
}

struct NoorMoment {
    let rule: NoorRule
    let p: Int
    let from: Date, to: Date
    let key: String
    let day: NoorDay
    let prayer: NoorKey?
    let count: Date?
    let anchors: [String: Double]
}

enum NoorMoments {
    private static let endKey: [NoorKey: String] = [.fajr: "sunrise", .dhuhr: "asr", .asr: "maghrib", .maghrib: "isha", .isha: "midnight"]

    static func anchors(_ place: NoorPlace, _ c: NoorDay, _ madhab: String) -> [String: Double] {
        let t = NoorPrayers.times(place, c, madhab: madhab), u = NoorPrayers.times(place, c.adding(1), madhab: madhab)
        var a: [String: Double] = [:]
        for k in NoorKey.allCases { a[k.rawValue] = t[k.index].timeIntervalSince1970; a[k.rawValue + "+"] = u[k.index].timeIntervalSince1970 }
        let from = a["maghrib"]!, n = a["fajr+"]! - from
        a["midnight"] = from + n / 2; a["lastthird"] = from + n * 2 / 3
        return a
    }

    static func at(_ place: NoorPlace, _ date: Date, _ ctx: NoorContext) -> [NoorMoment] {
        let now = date.timeIntervalSince1970, today = NoorTime.day(date, place.tz)
        var out: [NoorMoment] = []
        for shift in [-1, 0] {
            let c = today.adding(shift), day = c.key, a = anchors(place, c, ctx.madhab), marks = ctx.marks[day] ?? [:]
            for r in NoorData.moments.rules {
                if let need = r.need, !need.allSatisfy(ctx.flags.contains) { continue }
                if let no = r.no, no.contains(where: ctx.flags.contains) { continue }
                if let dow = r.dow, !dow.contains(c.weekday) { continue }
                if let h = r.hijri {
                    let x = NoorHijri(c.adding(h.shift ?? 0), adjust: ctx.adjust)
                    if let m = h.m, !m.contains(x.month) { continue }
                    if let d = h.d, !d.contains(x.day) { continue }
                    if let n = h.not, n.contains(x.month) { continue }
                }
                let each: [NoorKey?] = r.from.name == "each" || r.from.name == "end" ? NoorKey.five.filter { !(r.skip ?? []).contains($0.rawValue) } : [nil]
                for k in each {
                    func t(_ n: String) -> Double { n == "each" ? a[k!.rawValue]! : n == "end" ? a[endKey[k!]!]! : a[n]! }
                    var from = t(r.from.name) + r.from.offset * 60
                    let to = t(r.to.name) + r.to.offset * 60
                    if let nb = r.notBefore { from = max(from, NoorTime.instant(c, minutes: nb, place.tz).timeIntervalSince1970) }
                    if !(now >= from && now < to) { continue }
                    if let k, r.mark == true, marks[k.rawValue] == nil { continue }
                    if let k, r.mark == false, marks[k.rawValue] != nil { continue }
                    let key = r.done == "each" ? "\(day):\(k!.rawValue)" : r.done == "next" ? c.adding(1).key : day
                    if r.done != nil, ctx.done[r.id] == key { continue }
                    if ctx.hidden[r.id] == day { continue }
                    let w = ctx.weights[r.id] ?? 0
                    if w <= -45 { continue }
                    let count: Double? = r.count.map { $0 == "end" ? a[endKey[k!]!]! : $0 == "prayer" ? a[k!.rawValue]! : a[$0]! }
                    out.append(NoorMoment(rule: r, p: r.p + w, from: Date(timeIntervalSince1970: from), to: Date(timeIntervalSince1970: to), key: key, day: c, prayer: k, count: count.map { Date(timeIntervalSince1970: $0) }, anchors: a))
                }
            }
        }
        return out.enumerated().sorted { x, y in
            if x.element.p != y.element.p { return x.element.p > y.element.p }
            if x.element.from != y.element.from { return x.element.from > y.element.from }
            return x.offset < y.offset
        }.map(\.element)
    }

    /// Titre et phrase. `live` : le temps restant est affiché à côté par un vrai minuteur, on évite de l'écrire en dur.
    static func text(_ m: NoorMoment, _ place: NoorPlace, _ date: Date, _ lang: String, _ ctx: NoorContext, live: Bool = false) -> (title: String, sub: String, source: String) {
        let fr = lang == "fr"
        func T(_ k: String) -> String { NoorTime.clock(Date(timeIntervalSince1970: m.anchors[k]!), place.tz, lang) }
        func days(_ n: Int) -> String { fr ? "\(n) jour\(n > 1 ? "s" : "")" : "\(n) day\(n > 1 ? "s" : "")" }
        let next = m.day.adding(1)
        var v: [String: String] = [
            "fajr": T("fajr"), "fajr+": T("fajr+"), "dhuhr": T("dhuhr"), "maghrib": T("maghrib"),
            "white": String(NoorHijri(m.day, adjust: ctx.adjust).day - 12),
            "tomorrow": NoorTime.weekdays[fr ? "fr" : "en"]![next.weekday],
            "qada": days(ctx.qada), "ramadan": days(NoorHijri.untilRamadan(m.day, adjust: ctx.adjust)),
        ]
        if let k = m.prayer { v["prayer"] = k.name(lang); v["of"] = k.de; v["end"] = T(endKey[k]!) }
        if let c = m.count { v["left"] = NoorTime.left(c.timeIntervalSince(date), lang) }
        let t = NoorPrayers.times(place, next, madhab: ctx.madhab)
        v["fast+"] = NoorTime.left(t[4].timeIntervalSince(t[0]), lang)
        func fill(_ s: String) -> String { v.reduce(s) { $0.replacingOccurrences(of: "{\($1.key)}", with: $1.value) } }
        let raw = fr ? m.rule.fr : m.rule.en
        let title = live ? (fr ? m.rule.wfr : m.rule.wen) ?? raw[0] : raw[0]
        let ref = m.rule.ref.flatMap { NoorData.moments.refs[$0] }.map { $0[fr ? 0 : 1] } ?? ""
        return (fill(title), fill(raw[1]), ref)
    }

    /// Les instants où la réponse peut changer.
    static func boundaries(_ place: NoorPlace, from: Date, hours: Double, _ ctx: NoorContext) -> [Date] {
        var set = Set<Double>()
        let start = NoorTime.day(from, place.tz)
        for i in -1...(Int((hours / 24).rounded(.up)) + 1) {
            let c = start.adding(i), a = anchors(place, c, ctx.madhab)
            for r in NoorData.moments.rules {
                for (n, off) in [(r.from.name, r.from.offset), (r.to.name, r.to.offset)] {
                    let keys = n == "each" ? NoorKey.five.map(\.rawValue) : n == "end" ? NoorKey.five.map { endKey[$0]! } : [n]
                    for k in keys { set.insert(a[k]! + off * 60) }
                }
                if let nb = r.notBefore { set.insert(NoorTime.instant(c, minutes: nb, place.tz).timeIntervalSince1970) }
            }
        }
        let a = from.timeIntervalSince1970, b = a + hours * 3600
        return set.filter { $0 > a && $0 < b }.sorted().map { Date(timeIntervalSince1970: $0) }
    }
}
