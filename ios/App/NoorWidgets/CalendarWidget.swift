import SwiftUI
import WidgetKit

// La date hégirienne (qui change au Maghrib) et ce qui approche.

struct CalendarEntry: TimelineEntry { let date: Date, s: NoorState, place: NoorPlace }

struct CalendarProvider: TimelineProvider {
    private func entry(_ d: Date) -> CalendarEntry { let s = NoorStore.state; return CalendarEntry(date: d, s: s, place: NoorSnapshot.here(s)) }
    func placeholder(in context: Context) -> CalendarEntry { entry(Date()) }
    func getSnapshot(in context: Context, completion: @escaping (CalendarEntry) -> Void) { completion(entry(Date())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<CalendarEntry>) -> Void) {
        let now = Date(), e = entry(now)
        completion(Timeline(entries: NoorSnapshot.steps(e.place, e.s, NoorContext(madhab: e.s.madhab), from: now, hours: 26, verse: false, limit: 60).map { CalendarEntry(date: $0, s: e.s, place: e.place) }, policy: .atEnd))
    }
}

struct CalendarView: View {
    let e: CalendarEntry
    let family: WidgetFamily
    private var fr: Bool { e.s.lang == "fr" }
    private var h: NoorHijri { NoorHijri.now(e.place, e.date, state: e.s) }
    private var day: NoorDay { NoorTime.day(e.date, e.place.tz) }
    private func days(_ n: Int) -> String { fr ? "\(n)\u{a0}jour\(n > 1 ? "s" : "")" : "\(n)\u{a0}day\(n > 1 ? "s" : "")" }
    /// Le Ramadan dès qu'il est à moins de quatre mois, sinon le prochain repère.
    private var coming: String {
        let r = NoorHijri.untilRamadan(day, adjust: e.s.adjust)
        if r > 0 && r <= 120 { return fr ? "Ramadan dans \(days(r))" : "Ramadan in \(days(r))" }
        guard let x = NoorHijri.upcoming(from: day.adding(1), adjust: e.s.adjust, limit: 1).first else { return "" }
        return fr ? "\(x.event.fr) dans \(days(x.inDays + 1))" : "\(x.event.en) in \(days(x.inDays + 1))"
    }

    var body: some View {
        switch family {
        case .accessoryInline: Text(h.label(e.s.lang)).widgetURL(NoorLink.url("calendar"))
        case .accessoryCircular:
            ZStack { AccessoryWidgetBackground(); VStack(spacing: 0) { Text("\(h.day)").font(.system(size: 20, weight: .bold, design: .rounded)).widgetAccentable(); Text(h.monthName(e.s.lang)).font(.system(size: 9, weight: .semibold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.5) }.padding(5) }.widgetURL(NoorLink.url("calendar"))
        default:
            VStack(alignment: .leading, spacing: 0) {
                Text("\(h.day)").noor(44, .bold).foregroundStyle(NoorTheme.gold).widgetAccentable().padding(.top, -6)
                Text(h.monthName(e.s.lang)).noor(16, .bold).lineLimit(1).minimumScaleFactor(0.6)
                Text(String(h.year)).noor(12).foregroundStyle(NoorTheme.cream.opacity(0.88))
                Spacer(minLength: 4)
                Text(coming).noor(12.5, .semibold).lineLimit(2).minimumScaleFactor(0.8)
            }
            .padding(16).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading).noorRoot().widgetURL(NoorLink.url("calendar")).accessibilityElement(children: .combine)
        }
    }
}

struct CalendarWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: NoorKind.calendar, provider: CalendarProvider()) { e in
            Family { CalendarView(e: e, family: $0) }.containerBackground(for: .widget) { SkyView(place: e.place, date: e.date) }
        }
        .configurationDisplayName("Hijri date")
        .description("The Hijri date, and the days until Ramadan.")
        .supportedFamilies([.systemSmall, .accessoryInline, .accessoryCircular])
        .contentMarginsDisabled()
    }
}
