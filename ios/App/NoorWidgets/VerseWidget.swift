import AppIntents
import SwiftUI
import WidgetKit

struct VerseEntry: TimelineEntry {
    let date: Date
    let s: NoorState
    let place: NoorPlace
    let verse: NoorVerse?
    let why: String
}

struct VerseProvider: AppIntentTimelineProvider {
    private func entry(_ date: Date, _ s: NoorState, _ place: NoorPlace, _ theme: VerseTheme, _ max: Int) -> VerseEntry {
        let p = NoorVerses.pick(place, date, s, theme: theme == .auto ? nil : theme.rawValue, max: max)
        return VerseEntry(date: date, s: s, place: place, verse: p?.verse, why: p.map { NoorVerses.why($0.why, s.lang) } ?? "")
    }
    /// Longueur que la taille du widget peut montrer sans rien couper.
    static func room(_ f: WidgetFamily) -> Int { switch f { case .systemSmall: return 105; case .accessoryRectangular: return 90; case .systemMedium: return 170; default: return 0 } }

    func placeholder(in context: Context) -> VerseEntry { let s = NoorStore.state; return entry(Date(), s, NoorSnapshot.here(s), .auto, VerseProvider.room(context.family)) }
    func snapshot(for c: VerseConfiguration, in context: Context) async -> VerseEntry { let s = NoorStore.state; return entry(Date(), s, NoorSnapshot.here(s), c.theme, VerseProvider.room(context.family)) }
    func timeline(for c: VerseConfiguration, in context: Context) async -> Timeline<VerseEntry> {
        let s = NoorStore.state, place = NoorSnapshot.here(s), now = Date()
        let steps = NoorSnapshot.steps(place, s, NoorContext(madhab: s.madhab), from: now, hours: 14, limit: 60)
        return Timeline(entries: steps.map { entry($0, s, place, c.theme, VerseProvider.room(context.family)) }, policy: .atEnd)
    }
}

struct VerseView: View {
    let e: VerseEntry
    let family: WidgetFamily
    var body: some View {
        if let v = e.verse {
            switch family {
            case .accessoryRectangular:
                VStack(alignment: .leading, spacing: 1) { Text(v.text(e.s.lang)).font(.system(size: 12.5, weight: .medium, design: .rounded)).lineLimit(3).minimumScaleFactor(0.75); Text(v.reference).font(.system(size: 11, weight: .bold, design: .rounded)).lineLimit(1).widgetAccentable() }
                    .frame(maxWidth: .infinity, alignment: .leading).widgetURL(NoorLink.verse(v))
            case .systemSmall:
                VStack(alignment: .leading, spacing: 0) { Lantern(height: 26, glow: 0.7); Spacer(minLength: 4); VerseText(v: v, lang: e.s.lang, size: 13, lines: 6) }.padding(16).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading).noorRoot().widgetURL(NoorLink.verse(v))
            case .systemMedium:
                VStack(alignment: .leading, spacing: 0) {
                    Text(v.ar).font(NoorTheme.arabic(19)).lineSpacing(5).lineLimit(2).minimumScaleFactor(0.55).multilineTextAlignment(.trailing).frame(maxWidth: .infinity, alignment: .trailing)
                    Spacer(minLength: 2)
                    Text(v.text(e.s.lang)).noor(13, .medium).lineLimit(4).minimumScaleFactor(0.75)
                    Spacer(minLength: 3)
                    HStack { Text(v.reference).noor(11.5, .semibold).foregroundStyle(NoorTheme.gold).widgetAccentable(); Spacer(); Text(e.why).noor(11).foregroundStyle(NoorTheme.cream.opacity(0.8)) }.lineLimit(1)
                }
                .padding(.horizontal, 16).padding(.vertical, 13).noorRoot().widgetURL(NoorLink.verse(v)).accessibilityElement(children: .combine)
            default:
                VStack(alignment: .leading, spacing: 0) {
                    HStack { Text(e.why).noor(13, .semibold).foregroundStyle(NoorTheme.gold).widgetAccentable(); Spacer(); Lantern(height: 34) }
                    Spacer(minLength: 6)
                    Text(v.ar).font(NoorTheme.arabic(25)).lineSpacing(9).lineLimit(5).minimumScaleFactor(0.5).multilineTextAlignment(.trailing).frame(maxWidth: .infinity, alignment: .trailing)
                    Spacer(minLength: 6)
                    Text(v.text(e.s.lang)).noor(15, .medium).lineLimit(7).minimumScaleFactor(0.7)
                    Spacer(minLength: 6)
                    Text("\(v.reference) · \(e.s.lang == "fr" ? v.nameFr : v.nameEn)").noor(12.5, .semibold).foregroundStyle(NoorTheme.cream.opacity(0.85)).lineLimit(1)
                }
                .padding(18).noorRoot().widgetURL(NoorLink.verse(v)).accessibilityElement(children: .combine)
            }
        } else { Lantern(height: 60) }
    }
}

struct VerseWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: NoorKind.verse, intent: VerseConfiguration.self, provider: VerseProvider()) { e in
            Family { VerseView(e: e, family: $0) }.containerBackground(for: .widget) { ZStack { SkyView(place: e.place, date: e.date); NoorTheme.glass.opacity(0.55) } }
        }
        .configurationDisplayName("Verse")
        .description("A verse that fits the moment, or a theme you pick.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular])
        .contentMarginsDisabled()
    }
}
