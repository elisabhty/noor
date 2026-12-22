import UIKit
import UserNotifications
import WidgetKit

/// Les rappels, programmés par l'iPhone lui-même à partir des réglages partagés : ils sonnent sans ouvrir l'app et sans serveur.
final class NoorPlanner: NSObject, UNUserNotificationCenterDelegate {
    static let shared = NoorPlanner()
    private let center = UNUserNotificationCenter.current()

    struct Item { let id: String, at: Date, title: String, body: String, url: String; var category = "" }

    /// Tout ce qui doit sonner dans les prochains jours. iOS garde 64 rappels au plus : on prend les plus proches.
    static func items(_ s: NoorState = NoorStore.state, from now: Date = Date(), days: Int = 9, limit: Int = 58) -> [Item] {
        guard let r = s.remind, let place = s.resolve() else { return [] }
        let fr = s.lang == "fr", lang = s.lang, paused = s.flags.contains("pause"), marks = NoorStore.marks, done = NoorStore.done, start = NoorTime.day(now, place.tz)
        var out: [Item] = []
        for i in 0..<days {
            let d = start.adding(i), five = NoorPrayers.five(place, d, madhab: s.madhab)
            if !paused {
                for p in five {
                    guard let o = r.prayers?[p.key.rawValue] else { continue }
                    let name = p.key.name(lang), at = NoorTime.clock(p.date, place.tz, lang), end = NoorPrayers.end(of: p, place, madhab: s.madhab), until = NoorTime.clock(end, place.tz, lang)
                    if o.on == true {
                        out.append(Item(id: "at-\(d.key)-\(p.key.rawValue)", at: p.date, title: fr ? "C’est l’heure \(p.key.de)" : "It’s time for \(name)", body: fr ? "\(at) à \(place.city(lang)). Son temps finit à \(until)." : "\(at) in \(place.city(lang)). It ends at \(until).", url: "prayers", category: "prayer"))
                        if let b = o.before, b > 0 { out.append(Item(id: "before-\(d.key)-\(p.key.rawValue)", at: p.date.addingTimeInterval(Double(-b * 60)), title: fr ? "\(name) dans \(b) min" : "\(name) in \(b) min", body: fr ? "À \(at). Le temps de faire tes ablutions." : "At \(at). Time to make your ablutions.", url: "prayers")) }
                    }
                    if o.last == true, p.key != .isha, marks[d.key]?[p.key.rawValue] == nil {
                        out.append(Item(id: "last-\(d.key)-\(p.key.rawValue)", at: end.addingTimeInterval(-1800), title: fr ? "Encore 30 min pour \(name)" : "30 min left for \(name)", body: fr ? "Son temps finit à \(until)." : "Its time ends at \(until).", url: "prayers", category: "prayer"))
                    }
                }
                // Lundi et jeudi : proposé la veille au soir, avec la durée du jeûne.
                let next = d.adding(1)
                if s.flags.contains("monthu"), next.weekday == 1 || next.weekday == 4, NoorHijri(next, adjust: s.adjust).month != 9 {
                    let t = NoorPrayers.times(place, next, madhab: s.madhab), day = NoorTime.weekdays[fr ? "fr" : "en"]![next.weekday]
                    out.append(Item(id: "fast-\(d.key)", at: max(five[4].date.addingTimeInterval(900), NoorTime.instant(d, minutes: 20 * 60 + 30, place.tz)), title: fr ? "Jeûner demain, \(day) ?" : "Fast tomorrow, \(day)?", body: fr ? "Fajr à \(NoorTime.clock(t[0], place.tz, lang)), Maghrib à \(NoorTime.clock(t[4], place.tz, lang)) : \(NoorTime.left(t[4].timeIntervalSince(t[0]), lang)) de jeûne." : "Fajr at \(NoorTime.clock(t[0], place.tz, lang)), Maghrib at \(NoorTime.clock(t[4], place.tz, lang)): a \(NoorTime.left(t[4].timeIntervalSince(t[0]), lang)) fast.", url: "calendar"))
                }
            }
            if r.kahf == true, d.weekday == 5, done["kahf"] != d.key {
                out.append(Item(id: "kahf-\(d.key)", at: max(five[0].date.addingTimeInterval(2400), NoorTime.instant(d, minutes: 9 * 60, place.tz)), title: fr ? "Al-Kahf, la sourate du vendredi" : "Al-Kahf, Friday’s surah", body: fr ? "Tu peux la lire en plusieurs fois, jusqu’au Maghrib." : "You can read it in parts, until Maghrib.", url: "quran/18"))
            }
            if let v = r.verse, v.on == true {
                let at = v.prayer.flatMap { k in five.first { $0.key.rawValue == k }?.date.addingTimeInterval(Double((v.after ?? 0) * 60)) } ?? NoorTime.instant(d, minutes: v.at ?? 450, place.tz)
                if let x = NoorVerses.pick(place, at, s, max: 220)?.verse { out.append(Item(id: "verse-\(d.key)", at: at, title: x.reference, body: x.text(lang), url: "quran/\(x.s):\(x.a)")) }
            }
            // L'iftar des proches, pendant le Ramadan.
            for p in s.places where p.bell == true && p.id != place.id {
                let c = NoorTime.day(now, p.tz).adding(i)
                guard NoorHijri(c, adjust: s.adjust).month == 9 else { continue }
                let m = NoorPrayers.times(p, c, madhab: s.madhab)[4]
                out.append(Item(id: "iftar-\(p.id)-\(c.key)", at: m, title: fr ? "Iftar chez \(p.title(lang))" : "Iftar for \(p.title(lang))", body: fr ? "Il est \(NoorTime.clock(m, p.tz, lang)) à \(p.city(lang)). Un message lui ferait plaisir." : "It’s \(NoorTime.clock(m, p.tz, lang)) in \(p.city(lang)). A message would make them happy.", url: "place/\(p.id)"))
            }
        }
        return Array(out.filter { $0.at > now }.sorted { $0.at < $1.at }.prefix(limit))
    }

    /// Reprogramme tout. `ask` : la personne vient d'activer un rappel, on peut demander l'autorisation.
    @discardableResult func plan(ask: Bool) async -> (ok: Bool, count: Int) {
        let s = NoorStore.state, list = NoorPlanner.items(s)
        var status = await center.notificationSettings().authorizationStatus
        if status == .notDetermined && ask && !list.isEmpty {
            _ = try? await center.requestAuthorization(options: [.alert, .sound, .badge])
            status = await center.notificationSettings().authorizationStatus
        }
        let old = await center.pendingNotificationRequests().map(\.identifier).filter { !$0.hasPrefix("once-") }
        center.removePendingNotificationRequests(withIdentifiers: old)
        guard status == .authorized || status == .provisional || status == .ephemeral else { return (list.isEmpty, 0) }
        let done = UNNotificationAction(identifier: "PRAYED", title: s.lang == "fr" ? "J’ai prié" : "I prayed", options: [], icon: UNNotificationActionIcon(systemImageName: "checkmark"))
        center.setNotificationCategories([UNNotificationCategory(identifier: "prayer", actions: [done], intentIdentifiers: [])])
        for x in list { try? await center.add(NoorPlanner.request(x)) }
        return (true, list.count)
    }

    private static func request(_ x: Item) -> UNNotificationRequest {
        let c = UNMutableNotificationContent()
        c.title = x.title; c.body = x.body; c.sound = .default; c.categoryIdentifier = x.category
        c.threadIdentifier = String(x.id.prefix { $0 != "-" }); c.userInfo = ["url": x.url, "id": x.id]
        c.interruptionLevel = x.id.hasPrefix("verse") || x.id.hasPrefix("fast") ? .passive : .active
        // Un instant précis, en temps universel : un voyage ou un changement d'heure ne le décale pas.
        var cal = Calendar(identifier: .gregorian); cal.timeZone = TimeZone(secondsFromGMT: 0)!
        var parts = cal.dateComponents([.year, .month, .day, .hour, .minute, .second], from: x.at); parts.timeZone = cal.timeZone
        return UNNotificationRequest(identifier: x.id, content: c, trigger: UNCalendarNotificationTrigger(dateMatching: parts, repeats: false))
    }

    /// Un rappel unique, demandé depuis l'app : « Appeler Maman ».
    func once(at: Date, title: String, body: String, url: String) async -> Bool {
        if await center.notificationSettings().authorizationStatus == .notDetermined { _ = try? await center.requestAuthorization(options: [.alert, .sound, .badge]) }
        guard await center.notificationSettings().authorizationStatus == .authorized, at > Date() else { return false }
        return (try? await center.add(NoorPlanner.request(Item(id: "once-\(Int(at.timeIntervalSince1970))", at: at, title: title, body: body, url: url)))) != nil
    }

    /// Prière cochée : le rappel « encore 30 min » n'a plus lieu d'être.
    func prayed(_ p: NoorPrayer, _ on: Bool) async {
        if on { center.removePendingNotificationRequests(withIdentifiers: ["last-\(p.day.key)-\(p.key.rawValue)"]) } else { await plan(ask: false) }
    }

    func refreshEverything() async {
        await plan(ask: false)
        await NoorAlarms.plan(ask: false)
        await NoorIsland.refresh(start: false)
        WidgetCenter.shared.reloadAllTimelines()
    }

    // MARK: Réponses

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .list, .sound] }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
        let info = response.notification.request.content.userInfo, id = info["id"] as? String ?? ""
        if response.actionIdentifier == "PRAYED" {
            // « at-2026-12-22-asr » ou « last-2026-12-22-asr »
            let parts = id.split(separator: "-").map(String.init)
            if parts.count == 5, let d = NoorDay(key: parts[1...3].joined(separator: "-")), let k = NoorKey(rawValue: parts[4]) {
                let p = NoorPrayer(key: k, date: Date(), day: d)
                if NoorStore.marks[d.key]?[k.rawValue] == nil { NoorStore.toggleMark(p); await NoorHooks.prayed?(p, true); WidgetCenter.shared.reloadAllTimelines() }
            }
        } else if let url = info["url"] as? String { NoorRouter.open(url) }
    }
}
