import UIKit
import UserNotifications
import WidgetKit

/// Les rappels, programmés par l'iPhone lui-même à partir des réglages partagés : ils sonnent sans ouvrir l'app et sans serveur.
final class NoorPlanner: NSObject, UNUserNotificationCenterDelegate {
    static let shared = NoorPlanner()
    private let center = UNUserNotificationCenter.current()

    typealias Item = NoorReminder

    /// Reprogramme tout, après les réveils. `ask` : la personne vient d'activer un rappel, on peut demander l'autorisation.
    @discardableResult func plan(ask: Bool) async -> (ok: Bool, count: Int) {
        let s = NoorStore.state, list = NoorReminder.list(s, marks: NoorStore.marks, done: NoorStore.done, alarmsEnd: NoorAlarms.end), wanted = list.contains { $0.id != "renew" }
        var status = await center.notificationSettings().authorizationStatus
        if status == .notDetermined && ask && wanted {
            _ = try? await center.requestAuthorization(options: [.alert, .sound])
            status = await center.notificationSettings().authorizationStatus
        }
        let old = await center.pendingNotificationRequests().map(\.identifier).filter { !$0.hasPrefix("once-") }
        center.removePendingNotificationRequests(withIdentifiers: old)
        guard status == .authorized || status == .provisional || status == .ephemeral else { return (!wanted, 0) }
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
        if await center.notificationSettings().authorizationStatus == .notDetermined { _ = try? await center.requestAuthorization(options: [.alert, .sound]) }
        guard await center.notificationSettings().authorizationStatus == .authorized, at > Date() else { return false }
        return (try? await center.add(NoorPlanner.request(Item(id: "once-\(Int(at.timeIntervalSince1970))", at: at, title: title, body: body, url: url)))) != nil
    }

    /// Prière cochée : le rappel « encore 30 min » n'a plus lieu d'être, et ceux déjà affichés s'en vont.
    func prayed(_ p: NoorPrayer, _ on: Bool) async {
        let name = "\(p.day.key)-\(p.key.rawValue)"
        guard on else { await plan(ask: false); return }
        center.removePendingNotificationRequests(withIdentifiers: ["last-\(name)"])
        center.removeDeliveredNotifications(withIdentifiers: ["at-\(name)", "before-\(name)", "last-\(name)"])
    }

    func refreshEverything() async {
        await NoorAlarms.plan(ask: false)
        await plan(ask: false)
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
