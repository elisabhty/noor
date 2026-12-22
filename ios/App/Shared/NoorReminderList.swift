import Foundation

/// Un rappel à programmer. La liste se calcule ici, sans iOS, pour pouvoir être vérifiée ; NoorPlanner la confie à l'iPhone.
struct NoorReminder {
    let id: String, at: Date, title: String, body: String, url: String
    var category = ""

    /// Tout ce qui doit sonner dans les prochains jours. iOS garde 64 rappels au plus : on prend les plus proches.
    /// `alarmsEnd` : le dernier réveil de Fajr vraiment programmé.
    static func list(_ s: NoorState, marks: [String: [String: Double]], done: [String: String], alarmsEnd: Date? = nil, place: NoorPlace? = nil, from now: Date = Date(), days: Int = 9, limit: Int = 58) -> [NoorReminder] {
        guard let r = s.remind, let place = place ?? s.resolve() else { return [] }
        let fr = s.lang == "fr", lang = s.lang, paused = s.flags.contains("pause"), start = NoorTime.day(now, place.tz)
        var out: [NoorReminder] = []
        for i in 0..<days {
            let d = start.adding(i), five = NoorPrayers.five(place, d, madhab: s.madhab)
            if !paused {
                for p in five {
                    guard let o = r.prayers?[p.key.rawValue] else { continue }
                    let name = p.key.name(lang), at = NoorTime.clock(p.date, place.tz, lang), end = NoorPrayers.end(of: p, place, madhab: s.madhab), until = NoorTime.clock(end, place.tz, lang)
                    if o.on == true {
                        out.append(NoorReminder(id: "at-\(d.key)-\(p.key.rawValue)", at: p.date, title: fr ? "C’est l’heure \(p.key.de)" : "It’s time for \(name)", body: fr ? "\(at) à \(place.city(lang)). Son temps finit à \(until)." : "\(at) in \(place.city(lang)). It ends at \(until).", url: "prayers", category: "prayer"))
                        if let b = o.before, b > 0 { out.append(NoorReminder(id: "before-\(d.key)-\(p.key.rawValue)", at: p.date.addingTimeInterval(Double(-b * 60)), title: fr ? "\(name) dans \(b) min" : "\(name) in \(b) min", body: fr ? "À \(at). Le temps de faire tes ablutions." : "At \(at). Time to make your ablutions.", url: "prayers")) }
                    }
                    if o.last == true, p.key != .isha, marks[d.key]?[p.key.rawValue] == nil {
                        out.append(NoorReminder(id: "last-\(d.key)-\(p.key.rawValue)", at: end.addingTimeInterval(-1800), title: fr ? "Encore 30 min pour \(name)" : "30 min left for \(name)", body: fr ? "Son temps finit à \(until)." : "Its time ends at \(until).", url: "prayers", category: "prayer"))
                    }
                }
                // Lundi et jeudi : proposé la veille au soir, avec la durée du jeûne.
                let next = d.adding(1)
                if s.flags.contains("monthu"), next.weekday == 1 || next.weekday == 4, NoorHijri(next, adjust: s.adjust).month != 9 {
                    let t = NoorPrayers.times(place, next, madhab: s.madhab), day = NoorTime.weekdays[fr ? "fr" : "en"]![next.weekday]
                    out.append(NoorReminder(id: "fast-\(d.key)", at: max(five[4].date.addingTimeInterval(900), NoorTime.instant(d, minutes: 20 * 60 + 30, place.tz)), title: fr ? "Jeûner demain, \(day) ?" : "Fast tomorrow, \(day)?", body: fr ? "Fajr à \(NoorTime.clock(t[0], place.tz, lang)), Maghrib à \(NoorTime.clock(t[4], place.tz, lang)) : \(NoorTime.left(t[4].timeIntervalSince(t[0]), lang)) de jeûne." : "Fajr at \(NoorTime.clock(t[0], place.tz, lang)), Maghrib at \(NoorTime.clock(t[4], place.tz, lang)): a \(NoorTime.left(t[4].timeIntervalSince(t[0]), lang)) fast.", url: "calendar"))
                }
            }
            if r.kahf == true, d.weekday == 5, done["kahf"] != d.key {
                out.append(NoorReminder(id: "kahf-\(d.key)", at: max(five[0].date.addingTimeInterval(2400), NoorTime.instant(d, minutes: 9 * 60, place.tz)), title: fr ? "Al-Kahf, la sourate du vendredi" : "Al-Kahf, Friday’s surah", body: fr ? "Tu peux la lire en plusieurs fois, jusqu’au Maghrib." : "You can read it in parts, until Maghrib.", url: "quran/18"))
            }
            if let v = r.verse, v.on == true {
                let at = v.prayer.flatMap { k in five.first { $0.key.rawValue == k }?.date.addingTimeInterval(Double((v.after ?? 0) * 60)) } ?? NoorTime.instant(d, minutes: v.at ?? 450, place.tz)
                if let x = NoorVerses.pick(place, at, s, max: 220)?.verse { out.append(NoorReminder(id: "verse-\(d.key)", at: at, title: x.reference, body: x.text(lang), url: "quran/\(x.s):\(x.a)")) }
            }
            // L'iftar des proches, pendant le Ramadan.
            for p in s.places where p.bell == true && p.id != place.id {
                let c = NoorTime.day(now, p.tz).adding(i)
                guard NoorHijri(c, adjust: s.adjust).month == 9 else { continue }
                let m = NoorPrayers.times(p, c, madhab: s.madhab)[4]
                out.append(NoorReminder(id: "iftar-\(p.id)-\(c.key)", at: m, title: fr ? "Iftar chez \(p.title(lang))" : "Iftar for \(p.title(lang))", body: fr ? "Il est \(NoorTime.clock(m, p.tz, lang)) à \(p.city(lang)). Un message lui ferait plaisir." : "It’s \(NoorTime.clock(m, p.tz, lang)) in \(p.city(lang)). A message would make them happy.", url: "place/\(p.id)"))
            }
        }
        let ready = Array(out.filter { $0.at > now }.sorted { $0.at < $1.at }.prefix(limit))
        // Le dernier maillon. À chaque passage dans l'app, ou quand iOS la réveille, il recule de plusieurs jours :
        // il ne sort que si rien ne s'est passé depuis longtemps. Sans lui, les rappels s'arrêteraient en silence.
        let daily = r.verse?.on == true || (!paused && (r.prayers ?? [:]).values.contains { $0.on == true || $0.last == true })
        let end = daily ? ready.last?.at.addingTimeInterval(60) : nil, wake = alarmsEnd?.addingTimeInterval(6 * 3600)
        guard let at = [end, wake].compactMap({ $0 }).filter({ $0 > now }).min() else { return ready }
        let alarm = at == wake
        let renew = NoorReminder(id: "renew", at: at, title: alarm ? (fr ? "Ton réveil de Fajr s’arrête ici" : "Your Fajr alarm stops here") : (fr ? "Tes rappels s’arrêtent ici" : "Your reminders stop here"),
                                 body: fr ? "Ouvre Noor un instant : elle prépare les jours suivants." : "Open Noor for a moment: it will prepare the next days.", url: "today")
        return (ready + [renew]).sorted { $0.at < $1.at }
    }

    /// Réveil de Fajr : une sonnerie par matin.
    static func alarms(_ s: NoorState, place: NoorPlace? = nil, from now: Date = Date(), count: Int = 7) -> [Date] {
        guard let a = s.remind?.alarm, a.on == true, !s.flags.contains("pause"), let place = place ?? s.resolve() else { return [] }
        let start = NoorTime.day(now, place.tz), m = Double(a.minutes ?? 20) * 60
        return (0...count).map { i -> Date in
            let t = NoorPrayers.times(place, start.adding(i), madhab: s.madhab)
            switch a.mode { case "fajr": return t[0]; case "suhoor": return t[0].addingTimeInterval(-m); default: return t[1].addingTimeInterval(-m) }
        }.filter { $0 > now }.prefix(count).map { $0 }
    }
}
