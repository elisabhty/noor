import AlarmKit
import AppIntents
import Foundation
import SwiftUI

/// Le réveil de Fajr : un vrai réveil iOS (iOS 26), recalculé chaque jour selon le soleil et le lieu.
enum NoorAlarms {
    static var supported: Bool { if #available(iOS 26.0, *) { return true }; return false }
    /// Le dernier réveil posé, ou rien.
    static var end: Date? { let t = NoorStore.defaults.double(forKey: "alarmsEnd"); return t > 0 ? Date(timeIntervalSince1970: t) : nil }

    @discardableResult static func plan(ask: Bool) async -> Bool {
        guard #available(iOS 26.0, *) else { return false }
        return await schedule(ask: ask)
    }

    @available(iOS 26.0, *)
    private static func schedule(ask: Bool) async -> Bool {
        let manager = AlarmManager.shared, s = NoorStore.state, dates = NoorReminder.alarms(s)
        for id in NoorStore.string("alarms").split(separator: ",").compactMap({ UUID(uuidString: String($0)) }) { try? manager.cancel(id: id) }
        NoorStore.defaults.set("", forKey: "alarms"); NoorStore.defaults.set(0, forKey: "alarmsEnd")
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
            // iOS limite le nombre de réveils d'une app : au premier refus, on s'arrête, et le rappel « renew » prendra le relais.
            guard (try? await manager.schedule(id: id, configuration: config)) != nil else { break }
            ids.append(id.uuidString); NoorStore.defaults.set(d.timeIntervalSince1970, forKey: "alarmsEnd")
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
