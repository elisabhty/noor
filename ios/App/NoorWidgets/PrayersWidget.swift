import AppIntents
import SwiftUI
import WidgetKit

// Les cinq prières d'un lieu : le tien par défaut, ou celui d'un proche.

struct PrayersEntry: TimelineEntry {
    let date: Date
    let s: NoorSnapshot
    let me: NoorPlace
    var relevance: TimelineEntryRelevance? { let left = s.next.date.timeIntervalSince(date); return TimelineEntryRelevance(score: left < 1200 ? 70 : 20, duration: left) }
}

struct PrayersProvider: AppIntentTimelineProvider {
    private func place(_ c: PlaceConfiguration, _ s: NoorState) -> NoorPlace { c.place.flatMap { x in s.places.first { $0.id == x.id } } ?? NoorSnapshot.here(s) }
    private func entry(_ d: Date, _ s: NoorState, _ p: NoorPlace, _ ctx: NoorContext) -> PrayersEntry { PrayersEntry(date: d, s: NoorSnapshot(d, state: s, place: p, context: ctx), me: NoorSnapshot.here(s)) }

    func placeholder(in context: Context) -> PrayersEntry { let s = NoorStore.state; return entry(Date(), s, NoorSnapshot.here(s), NoorStore.context(s)) }
    func snapshot(for c: PlaceConfiguration, in context: Context) async -> PrayersEntry { let s = NoorStore.state; return entry(Date(), s, place(c, s), NoorStore.context(s)) }
    func timeline(for c: PlaceConfiguration, in context: Context) async -> Timeline<PrayersEntry> {
        let s = NoorStore.state, p = place(c, s), ctx = NoorStore.context(s)
        return Timeline(entries: NoorSnapshot.steps(p, s, ctx, from: Date(), hours: 8, verse: false, minutes: NoorMinutes.needed, limit: 80).map { entry($0, s, p, ctx) }, policy: .atEnd)
    }
}

struct PrayersView: View {
    let e: PrayersEntry
    let family: WidgetFamily
    private var s: NoorSnapshot { e.s }
    private var mine: Bool { s.place.id == e.me.id }
    private var name: String { mine ? s.city : s.place.title(s.lang) }

    var body: some View {
        switch family {
        case .accessoryRectangular: lock
        case .systemSmall: small.noorRoot().widgetURL(link)
        case .systemMedium: medium.noorRoot().widgetURL(link)
        default: large.noorRoot().widgetURL(link)
        }
    }
    private var link: URL { mine ? NoorLink.url("prayers") : NoorLink.url("place/\(s.place.id)") }

    private var small: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(name).noor(12.5, .bold).lineLimit(1).padding(.bottom, 4)
            ForEach(s.five, id: \.key.rawValue) { p in
                let on = p.date == s.next.date, done = s.done(p)
                HStack(spacing: 5) {
                    Text(p.key.name(s.lang)).noor(12.5, on ? .bold : .medium)
                    if done && mine { Image(systemName: "checkmark").font(.system(size: 9, weight: .heavy)).foregroundStyle(NoorTheme.gold) }
                    Spacer(minLength: 0)
                    Text(NoorTime.short(p.date, s.place.tz, s.lang)).noor(13, .bold).monospacedDigit()
                }
                .lineLimit(1).foregroundStyle(on ? NoorTheme.gold : NoorTheme.cream).opacity(p.date < s.date && !on ? 0.72 : 1).widgetAccentable(on)
                .frame(maxHeight: .infinity).accessibilityElement(children: .combine)
            }
        }
        .padding(.horizontal, 16).padding(.vertical, 13)
    }

    private var medium: some View {
        ZStack {
            SunArc(place: s.place, date: s.date, madhab: s.state.madhab).frame(height: 76).frame(maxHeight: .infinity, alignment: .top).padding(.top, 26)
            VStack(spacing: 0) {
                HStack(alignment: .firstTextBaseline) {
                    Text(name).noor(13.5, .bold).lineLimit(1)
                    Spacer(minLength: 8)
                    Text(mine ? "\(s.hijri.day) \(s.hijri.monthName(s.lang))" : NoorTime.diffLabel(NoorTime.diff(s.place.tz, e.me.tz, s.date), s.lang)).noor(12).foregroundStyle(NoorTheme.cream.opacity(0.88)).lineLimit(1)
                }
                .padding(.horizontal, 16).padding(.top, 13)
                Spacer(minLength: 0)
                FiveColumns(s: s, tick: mine).padding(.vertical, 8).glass().padding([.horizontal, .bottom], 8)
            }
        }
    }

    private var large: some View {
        VStack(spacing: 0) {
            ZStack(alignment: .topLeading) {
                SunArc(place: s.place, date: s.date, madhab: s.state.madhab).frame(height: 84).frame(maxHeight: .infinity, alignment: .bottom)
                HStack(alignment: .firstTextBaseline) {
                    VStack(alignment: .leading, spacing: 0) { Text(name).noor(13, .semibold); Text(s.next.key.name(s.lang)).noor(25, .bold) }
                    Spacer()
                    VStack(alignment: .trailing, spacing: 0) { Text("\(s.hijri.day) \(s.hijri.monthName(s.lang))").noor(12).foregroundStyle(NoorTheme.cream.opacity(0.88)); LeftText(until: s.next.date, now: s.date, lang: s.lang, size: 20, trailing: true).widgetAccentable() }
                }
                .lineLimit(1).padding(16)
            }
            .frame(height: 128)
            VStack(spacing: 0) { ForEach(s.five, id: \.key.rawValue) { row($0) } }.glass(20).padding([.horizontal, .bottom], 10)
        }
    }
    @ViewBuilder private func row(_ p: NoorPrayer) -> some View {
        let due = p.date <= s.date
        if mine && due && !s.paused { PrayerTick(prayer: p, on: s.done(p), fr: s.fr) { line(p, $0, due) } } else { line(p, s.done(p), due).accessibilityElement(children: .combine) }
    }
    private func line(_ p: NoorPrayer, _ on: Bool, _ due: Bool) -> some View {
        let next = p.date == s.next.date, shift = NoorTime.diff(s.place.tz, e.me.tz, p.date) != 0
        return HStack(spacing: 10) {
            if mine {
                Image(systemName: on ? "checkmark.circle.fill" : due && !s.paused ? "circle" : "circle.fill").font(.system(size: on || due ? 18 : 5, weight: .semibold)).foregroundStyle(on ? NoorTheme.gold : NoorTheme.cream.opacity(0.7)).frame(width: 22)
            }
            Text(p.key.name(s.lang)).noor(15.5, .semibold)
            Spacer(minLength: 0)
            if !mine && shift { Text(NoorTime.clock(p.date, e.me.tz, s.lang)).noor(13).foregroundStyle(NoorTheme.mute).monospacedDigit() }
            Text(NoorTime.clock(p.date, s.place.tz, s.lang)).noor(16.5, .bold).monospacedDigit()
        }
        .lineLimit(1).foregroundStyle(next ? NoorTheme.gold : NoorTheme.cream).padding(.horizontal, 14).frame(maxHeight: .infinity).contentShape(Rectangle()).widgetAccentable(next)
    }

    private var lock: some View {
        let list = NoorPrayers.upcoming(s.place, after: s.date, madhab: s.state.madhab).prefix(3)
        return VStack(alignment: .leading, spacing: 1) {
            ForEach(Array(list.enumerated()), id: \.offset) { i, p in
                HStack { Text(p.key.name(s.lang)); Spacer(minLength: 4); Text(NoorTime.clock(p.date, s.place.tz, s.lang)).monospacedDigit() }
                    .font(.system(size: i == 0 ? 15 : 13, weight: i == 0 ? .bold : .medium, design: .rounded)).lineLimit(1).widgetAccentable(i == 0)
            }
        }
        .widgetURL(link)
    }
}

struct PrayersWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: NoorKind.prayers, intent: PlaceConfiguration.self, provider: PrayersProvider()) { e in
            Family { PrayersView(e: e, family: $0) }.containerBackground(for: .widget) { SkyView(place: e.s.place, date: e.date) }
        }
        .configurationDisplayName("The five prayers")
        .description("Tick your prayers, or follow a loved one’s times.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular])
        .contentMarginsDisabled()
    }
}
