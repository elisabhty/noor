import ActivityKit
import SwiftUI
import WidgetKit

// La prochaine prière dans la Dynamic Island et sur l'écran verrouillé. À l'heure venue, le compte à rebours laisse place à « J'ai prié ».

private extension NoorActivityState {
    var fr: Bool { lang == "fr" }
    var prayer: NoorPrayer? { guard let k = NoorKey(rawValue: key), let d = NoorDay(key: day) else { return nil }; return NoorPrayer(key: k, date: at, day: d) }
    var name: String { NoorKey(rawValue: key)?.name(lang) ?? "" }
    var clock: String { NoorTime.clock(at, tz, lang) }
    var line: String { note.isEmpty ? "\(city), \(clock)" : "\(city), \(note) \(fr ? "à " : "")\(clock)" }
    var hour: String { note.isEmpty ? clock : "\(note) \(fr ? "à " : "")\(clock)" }
    func isTime(_ stale: Bool) -> Bool { stale || at <= Date() }
}

struct ActivityTimer: View {
    let s: NoorActivityState, stale: Bool
    var body: some View {
        let now = Date()
        if stale || s.at <= now { Text(s.fr ? "C’est l’heure" : "It’s time").lineLimit(1).minimumScaleFactor(0.7) } else { Text(timerInterval: now...s.at, countsDown: true).monospacedDigit().multilineTextAlignment(.trailing) }
    }
}

struct ActivityFoot: View {
    let s: NoorActivityState, stale: Bool
    var body: some View {
        if s.isTime(stale), s.track, let p = s.prayer { PrayedButton(prayer: p, lang: s.lang) }
        else if !s.isTime(stale) { ProgressView(timerInterval: s.from...max(s.at, s.from.addingTimeInterval(1)), countsDown: false, label: { EmptyView() }, currentValueLabel: { EmptyView() }).progressViewStyle(.linear).tint(NoorTheme.gold) }
    }
}

/// Le corps de la Dynamic Island étendue.
struct ActivityMain: View {
    let s: NoorActivityState, stale: Bool
    var body: some View {
        VStack(spacing: 8) {
            HStack(spacing: 10) {
                Lantern(height: 40, mood: s.isTime(stale) ? .wow : .happy)
                Text(s.name).noor(24, .bold).lineLimit(1).minimumScaleFactor(0.7)
                Spacer(minLength: 4)
                ActivityTimer(s: s, stale: stale).noor(26, .bold).foregroundStyle(NoorTheme.gold).frame(maxWidth: 140, alignment: .trailing)
            }
            ActivityFoot(s: s, stale: stale)
        }
        .noorRoot()
    }
}

struct ActivityCard: View {
    let s: NoorActivityState, stale: Bool
    var body: some View {
        VStack(spacing: 10) {
            HStack(spacing: 12) {
                Lantern(height: 46, mood: s.isTime(stale) ? .wow : .happy)
                VStack(alignment: .leading, spacing: 1) { Text(s.name).noor(21, .bold); Text(s.line).noor(13).foregroundStyle(NoorTheme.cream.opacity(0.85)) }.lineLimit(1).minimumScaleFactor(0.75)
                Spacer(minLength: 4)
                ActivityTimer(s: s, stale: stale).noor(24, .bold).foregroundStyle(NoorTheme.gold).frame(maxWidth: 124, alignment: .trailing)
            }
            ActivityFoot(s: s, stale: stale)
        }
        .padding(16).noorRoot()
    }
}

#if !targetEnvironment(macCatalyst)
struct NoorLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: NoorActivityAttributes.self) { c in
            ActivityCard(s: c.state, stale: c.isStale).activityBackgroundTint(NoorTheme.night).activitySystemActionForegroundColor(NoorTheme.gold).widgetURL(NoorLink.url("prayers"))
        } dynamicIsland: { c in
            DynamicIsland {
                // Autour de la caméra, deux mots ; tout le reste dans la région du bas, seule à avoir toute la largeur.
                DynamicIslandExpandedRegion(.leading) { Text(c.state.city).noor(14, .semibold).foregroundStyle(NoorTheme.cream.opacity(0.85)).lineLimit(1).minimumScaleFactor(0.7).frame(maxHeight: .infinity).padding(.leading, 10) }
                DynamicIslandExpandedRegion(.trailing) { Text(c.state.hour).noor(14, .semibold).foregroundStyle(NoorTheme.cream.opacity(0.85)).lineLimit(1).minimumScaleFactor(0.7).frame(maxHeight: .infinity).padding(.trailing, 10) }
                DynamicIslandExpandedRegion(.bottom) { ActivityMain(s: c.state, stale: c.isStale).padding(.horizontal, 10).padding(.bottom, 4) }
            } compactLeading: {
                HStack(spacing: 5) { Lantern(height: 21, glow: 0); Text(c.state.name).noor(13, .semibold).foregroundStyle(NoorTheme.gold).lineLimit(1) }
            } compactTrailing: {
                Group { if c.state.isTime(c.isStale) { Text(c.state.clock).noor(13, .bold) } else { LeftText(until: c.state.at, now: Date(), lang: c.state.lang, size: 13, trailing: true) } }.foregroundStyle(NoorTheme.gold).lineLimit(1)
            } minimal: { Lantern(height: 21, glow: 0) }
            .keylineTint(NoorTheme.gold).widgetURL(NoorLink.url("prayers"))
        }
    }
}
#endif
