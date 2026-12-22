import ActivityKit
import SwiftUI
import WidgetKit

// La prochaine prière dans la Dynamic Island et sur l'écran verrouillé. À l'heure venue, le compte à rebours laisse place à « J'ai prié ».

private extension NoorActivityAttributes.ContentState {
    var fr: Bool { lang == "fr" }
    var prayer: NoorPrayer? { guard let k = NoorKey(rawValue: key), let d = NoorDay(key: day) else { return nil }; return NoorPrayer(key: k, date: at, day: d) }
    var name: String { NoorKey(rawValue: key)?.name(lang) ?? "" }
    var clock: String { NoorTime.clock(at, tz, lang) }
    var line: String { note.isEmpty ? "\(city), \(clock)" : "\(city), \(note) \(fr ? "à " : "")\(clock)" }
    func isTime(_ stale: Bool) -> Bool { stale || at <= Date() }
}

struct ActivityTimer: View {
    let s: NoorActivityAttributes.ContentState, stale: Bool
    var body: some View {
        let now = Date()
        if stale || s.at <= now { Text(s.fr ? "C’est l’heure" : "It’s time").lineLimit(1).minimumScaleFactor(0.7) } else { Text(timerInterval: now...s.at, countsDown: true).monospacedDigit().multilineTextAlignment(.trailing) }
    }
}

struct ActivityFoot: View {
    let s: NoorActivityAttributes.ContentState, stale: Bool
    var body: some View {
        if s.isTime(stale), s.track, let p = s.prayer { PrayedButton(prayer: p, lang: s.lang) }
        else if !s.isTime(stale) { ProgressView(timerInterval: s.from...max(s.at, s.from.addingTimeInterval(1)), countsDown: false, label: { EmptyView() }, currentValueLabel: { EmptyView() }).progressViewStyle(.linear).tint(NoorTheme.gold) }
    }
}

struct ActivityCard: View {
    let s: NoorActivityAttributes.ContentState, stale: Bool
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

struct NoorLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: NoorActivityAttributes.self) { c in
            ActivityCard(s: c.state, stale: c.isStale).activityBackgroundTint(NoorTheme.night).activitySystemActionForegroundColor(NoorTheme.gold).widgetURL(NoorLink.url("prayers"))
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Lantern(height: 42, mood: c.state.isTime(c.isStale) ? .wow : .happy).padding(.leading, 6) }
                DynamicIslandExpandedRegion(.trailing) { ActivityTimer(s: c.state, stale: c.isStale).noor(20, .bold).foregroundStyle(NoorTheme.gold).frame(maxWidth: 104, maxHeight: .infinity, alignment: .trailing).padding(.trailing, 6) }
                DynamicIslandExpandedRegion(.center) { VStack(alignment: .leading, spacing: 0) { Text(c.state.name).noor(19, .bold); Text(c.state.line).noor(12.5).foregroundStyle(NoorTheme.cream.opacity(0.85)) }.lineLimit(1).minimumScaleFactor(0.7).frame(maxWidth: .infinity, alignment: .leading).noorRoot() }
                DynamicIslandExpandedRegion(.bottom) { ActivityFoot(s: c.state, stale: c.isStale).padding(.horizontal, 8).padding(.top, 6) }
            } compactLeading: {
                HStack(spacing: 5) { Lantern(height: 21, glow: 0); Text(c.state.name).noor(13, .semibold).foregroundStyle(NoorTheme.gold).lineLimit(1) }
            } compactTrailing: {
                Group { if c.state.isTime(c.isStale) { Text(c.state.clock) } else { LeftText(until: c.state.at, now: Date(), lang: c.state.lang) } }.noor(13, .bold).foregroundStyle(NoorTheme.gold).lineLimit(1).minimumScaleFactor(0.7).frame(maxWidth: 62)
            } minimal: { Lantern(height: 21, glow: 0) }
            .keylineTint(NoorTheme.gold).widgetURL(NoorLink.url("prayers"))
        }
    }
}
