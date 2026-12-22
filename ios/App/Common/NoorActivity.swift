import ActivityKit
import Foundation

/// Ce que montrent la Dynamic Island et l'écran verrouillé : la prochaine prière.
struct NoorActivityState: Codable, Hashable {
    /// Prière attendue (ou en cours une fois l'heure venue).
    var key: String
    var day: String
    var at: Date
    /// Début du compte à rebours et fin du temps de cette prière.
    var from: Date
    var end: Date
    var city: String
    var tz: String
    var lang: String
    /// « iftar », « fin du souhour » pendant le Ramadan.
    var note: String
    var track: Bool
}

#if !targetEnvironment(macCatalyst)
struct NoorActivityAttributes: ActivityAttributes {
    typealias ContentState = NoorActivityState
    var version = 2
}
#endif

enum NoorIsland {
    static func content(_ s: NoorSnapshot) -> NoorActivityState {
        // Juste après l'heure, on montre la prière en cours tant qu'elle n'est pas cochée ; sinon, la suivante.
        let recent = s.current.map { s.date.timeIntervalSince($0.date) < 20 * 60 && !s.done($0) } ?? false
        let p = recent ? s.current! : s.next
        let from = recent ? p.date.addingTimeInterval(-60) : s.previous.date
        let ramadan = !s.paused && NoorHijri(p.day, adjust: s.state.adjust).month == 9
        let note = ramadan && p.key == .maghrib ? "iftar" : ramadan && p.key == .fajr ? (s.fr ? "fin du souhour" : "suhoor ends") : ""
        return .init(key: p.key.rawValue, day: p.day.key, at: p.date, from: from, end: NoorPrayers.end(of: p, s.place, madhab: s.state.madhab), city: s.city, tz: s.place.tz, lang: s.lang, note: note, track: !s.paused)
    }

    #if !targetEnvironment(macCatalyst)
    /// Démarre l'activité, ou met à jour celle qui est déjà là. Une seule à la fois.
    @discardableResult static func refresh(start: Bool) async -> Bool {
        let running = Activity<NoorActivityAttributes>.activities
        guard start || !running.isEmpty else { return false }
        let c = content(NoorSnapshot(Date())), stale = c.at > Date() ? c.at : min(c.end, c.at.addingTimeInterval(20 * 60))
        let value = ActivityContent(state: c, staleDate: stale, relevanceScore: 80)
        if let first = running.first {
            await first.update(value)
            for other in running.dropFirst() { await other.end(nil, dismissalPolicy: .immediate) }
            return true
        }
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return false }
        return (try? Activity.request(attributes: NoorActivityAttributes(), content: value, pushType: nil)) != nil
    }

    static func stop() async {
        for a in Activity<NoorActivityAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) }
    }
    #endif
}
