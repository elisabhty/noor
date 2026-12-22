import AlarmKit
import AppIntents
import Foundation
import SwiftUI

/// Le réveil de Fajr : un vrai réveil iOS (iOS 26), recalculé chaque jour selon le soleil et le lieu.
enum NoorAlarms {
    static var supported: Bool { if #available(iOS 26.0, *) { return true }; return false }

    /// Les prochaines sonneries, une par matin.
    static func dates(_ s: NoorState = NoorStore.state, from now: Date = Date(), count: Int = 4) -> [Date] {
        guard let a = s.remind?.alarm, a.on == true, !s.flags.contains("pause"), let place = s.resolve() else { return [] }
        let start = NoorTime.day(now, place.tz), m = Double(a.minutes ?? 20) * 60
        return (0...count).map { i -> Date in
            let t = NoorPrayers.times(place, start.adding(i), madhab: s.madhab)
            switch a.mode { case "fajr": return t[0]; case "suhoor": return t[0].addingTimeInterval(-m); default: return t[1].addingTimeInterval(-m) }
        }.filter { $0 > now }.prefix(count).map { $0 }
    }

    @discardableResult static func plan(ask: Bool) async -> Bool {
        guard #available(iOS 26.0, *) else { return false }
        return await schedule(ask: ask)
    }

    @available(iOS 26.0, *)
    private static func schedule(ask: Bool) async -> Bool {
        let manager = AlarmManager.shared, s = NoorStore.state, dates = dates(s)
        for id in NoorStore.string("alarms").split(separator: ",").compactMap({ UUID(uuidString: String($0)) }) { try? manager.cancel(id: id) }
        NoorStore.defaults.set("", forKey: "alarms")
        guard !dates.isEmpty else { return true }
        if manager.authorizationState == .notDetermined && ask { _ = try? await manager.requestAuthorization() }
        guard manager.authorizationState == .authorized else { return false }
        let fr = s.lang == "fr", mode = s.remind?.alarm?.mode ?? "last", place = s.resolve()!
        var ids: [String] = []
        for d in dates {
            let t = NoorPrayers.times(place, NoorTime.day(d, place.tz), madhab: s.madhab)
            let title = mode == "suhoor" ? (fr ? "Souhour, Fajr à \(NoorTime.clock(t[0], place.tz, s.lang))" : "Suhoor, Fajr at \(NoorTime.clock(t[0], place.tz, s.lang))")
                : mode == "fajr" ? (fr ? "C’est l’heure de Fajr" : "It’s time for Fajr") : (fr ? "Fajr, jusqu’à \(NoorTime.clock(t[1], place.tz, s.lang))" : "Fajr, until \(NoorTime.clock(t[1], place.tz, s.lang))")
            let alert = AlarmPresentation.Alert(title: LocalizedStringResource(stringLiteral: title), stopButton: AlarmButton(text: LocalizedStringResource(stringLiteral: fr ? "Arrêter" : "Stop"), textColor: .white, systemImageName: "stop.circle"),
                                                secondaryButton: AlarmButton(text: LocalizedStringResource(stringLiteral: fr ? "Ouvrir Noor" : "Open Noor"), textColor: .black, systemImageName: "moon.stars.fill"), secondaryButtonBehavior: .custom)
            let attributes = AlarmAttributes<NoorAlarmInfo>(presentation: AlarmPresentation(alert: alert), metadata: NoorAlarmInfo(), tintColor: Color(red: 0.957, green: 0.741, blue: 0.314))
            let id = UUID()
            let config = AlarmManager.AlarmConfiguration<NoorAlarmInfo>(schedule: .fixed(d), attributes: attributes, secondaryIntent: OpenPrayersIntent(), sound: .default)
            if (try? await manager.schedule(id: id, configuration: config)) != nil { ids.append(id.uuidString) }
        }
        NoorStore.defaults.set(ids.joined(separator: ","), forKey: "alarms")
        return !ids.isEmpty
    }
}

@available(iOS 26.0, *)
struct NoorAlarmInfo: AlarmMetadata {}

struct OpenPrayersIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Open Noor"
    static var isDiscoverable: Bool = false
    static var openAppWhenRun: Bool = true
    @MainActor func perform() async throws -> some IntentResult { NoorHooks.open?("prayers"); return .result() }
}
