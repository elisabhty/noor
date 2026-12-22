import Foundation

// Le bon moment pour appeler un proche, comme src/lib/call.js : ni la nuit, ni pendant une prière, chez l'un comme chez l'autre.
enum NoorCall {
    struct Window { let from: Date, to: Date, score: Double }

    private static func busy(_ p: NoorPlace, _ from: Double, _ to: Double, _ madhab: String) -> [(Double, Double)] {
        var out: [(Double, Double)] = [], c = NoorTime.day(Date(timeIntervalSince1970: from), p.tz).adding(-1)
        while NoorTime.instant(c, p.tz).timeIntervalSince1970 < to + 86_400 {
            let ramadan = NoorHijri(c).month == 9
            for x in NoorPrayers.five(p, c, madhab: madhab) {
                let t = x.date.timeIntervalSince1970
                out.append(ramadan && x.key == .maghrib ? (t - 1500, t + 2700) : (t - 300, t + 1500))
            }
            c = c.adding(1)
        }
        return out
    }

    static func best(_ me: NoorPlace, _ them: NoorPlace, from: Date, madhab: String, hours: Double = 36) -> Window? {
        let step = 300.0, start = (from.timeIntervalSince1970 / step).rounded(.up) * step, end = start + hours * 3600
        let blocks = busy(me, from.timeIntervalSince1970, end, madhab) + busy(them, from.timeIntervalSince1970, end, madhab)
        var runs: [[(t: Double, s: Double)]] = [], t = start
        while t < end {
            defer { t += step }
            let d = Date(timeIntervalSince1970: t)
            let ha = Double(NoorTime.minutes(d, me.tz)) / 60, hb = Double(NoorTime.minutes(d, them.tz)) / 60
            if ha < 8 || ha >= 22.5 || hb < 8 || hb >= 21.5 { continue }
            if blocks.contains(where: { t >= $0.0 && t < $0.1 }) { continue }
            func work(_ p: NoorPlace, _ h: Double) -> Bool { let w = NoorTime.day(d, p.tz).weekday; return w >= 1 && w <= 5 && h >= 9 && h < 17.5 }
            func evening(_ h: Double) -> Double { h >= 18 && h < 21 ? 0.35 : 0 }
            var s = 1 - (work(me, ha) ? 0.4 : 0) - (work(them, hb) ? 0.4 : 0)
            s += evening(ha) + evening(hb)
            s -= (t - start) / 86_400 / 3
            if let l = runs.last?.last, t - l.t == step { runs[runs.count - 1].append((t, s)) } else { runs.append([(t, s)]) }
        }
        var best: Window?
        for r in runs where r.count >= 4 {
            let n = min(r.count, 12)
            var sum = 0.0, top = -Double.infinity, at = 0
            for i in 0..<r.count {
                sum += r[i].s
                if i >= n { sum -= r[i - n].s }
                if i >= n - 1 && sum / Double(n) > top + 1e-9 { top = sum / Double(n); at = i - n + 1 }
            }
            if best == nil || top > best!.score { best = Window(from: Date(timeIntervalSince1970: r[at].t), to: Date(timeIntervalSince1970: r[at + n - 1].t + step), score: top) }
        }
        return best
    }
}
