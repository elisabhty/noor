import SwiftUI
import WidgetKit

// Le widget Noor : le bon geste au bon moment. Prochaine prière, et à côté ce qui compte maintenant.

struct MomentEntry: TimelineEntry {
    let date: Date
    let s: NoorSnapshot
    let verse: NoorVerse?
    var relevance: TimelineEntryRelevance? {
        let left = s.next.date.timeIntervalSince(date)
        return TimelineEntryRelevance(score: s.urgent ? 90 : s.moment != nil ? 45 : 15, duration: s.urgent ? min(left, 1800) : left)
    }
    /// `max` : la longueur du verset, en lettres. On en choisit un qui tient en entier, on n'en coupe jamais un.
    init(_ date: Date, _ state: NoorState, _ place: NoorPlace, _ ctx: NoorContext, max: Int = 150) {
        self.date = date
        s = NoorSnapshot(date, state: state, place: place, context: ctx)
        verse = NoorVerses.pick(place, date, state, max: max)?.verse
    }
}

struct MomentProvider: TimelineProvider {
    static func letters(_ family: WidgetFamily) -> Int { if #available(iOS 27.0, *), family == .systemExtraLargePortrait { return 110 }; return 150 }
    private func now(_ context: Context) -> MomentEntry { let s = NoorStore.state; return MomentEntry(Date(), s, NoorSnapshot.here(s), NoorStore.context(s), max: Self.letters(context.family)) }
    func placeholder(in context: Context) -> MomentEntry { now(context) }
    func getSnapshot(in context: Context, completion: @escaping (MomentEntry) -> Void) { completion(now(context)) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<MomentEntry>) -> Void) {
        let s = NoorStore.state, place = NoorSnapshot.here(s), ctx = NoorStore.context(s), letters = Self.letters(context.family)
        completion(Timeline(entries: NoorSnapshot.steps(place, s, ctx, from: Date(), hours: 12, minutes: NoorMinutes.needed).map { MomentEntry($0, s, place, ctx, max: letters) }, policy: .atEnd))
    }
}

/// Avant iOS 18, il faut préparer une étape par minute pour que le temps restant soit juste.
enum NoorMinutes { static var needed: Int { if #available(iOS 18.0, *) { return 0 }; return 45 } }

struct MomentView: View {
    let e: MomentEntry
    let family: WidgetFamily
    private var s: NoorSnapshot { e.s }
    private var mood: NoorMood { s.night ? .sleepy : s.moment?.rule.id == "now" ? .wow : .happy }

    var body: some View {
        switch family {
        case .accessoryInline: Text("\(s.next.key.name(s.lang)) \(NoorTime.clock(s.next.date, s.place.tz, s.lang))").widgetURL(NoorLink.url("prayers"))
        case .accessoryCircular: circular
        case .accessoryRectangular: rectangular
        case .systemMedium: medium.noorRoot()
        case .systemLarge: large.noorRoot()
        case .systemSmall: small.noorRoot()
        default: page.noorRoot()
        }
    }

    // Petit : la prochaine prière, ou le moment s'il presse.
    private var small: some View {
        ZStack(alignment: .topTrailing) {
            Lantern(height: 42, mood: mood, cord: 12).padding(.trailing, 14)
            Group {
                if s.urgent, let m = s.moment {
                    VStack(alignment: .leading, spacing: 5) {
                        Text(s.city).noor(12, .semibold).foregroundStyle(NoorTheme.cream.opacity(0.88)).lineLimit(1)
                        Spacer(minLength: 0)
                        Text(s.title).noor(16, .bold).lineLimit(2).minimumScaleFactor(0.75)
                        if m.rule.act == "pray", let k = m.prayer { PrayedButton(prayer: NoorPrayer(key: k, date: m.from, day: m.day), lang: s.lang) }
                        else if let c = m.count { LeftText(until: c, now: s.date, lang: s.lang).noor(17, .bold).lineLimit(1).minimumScaleFactor(0.6).widgetAccentable() }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                } else { NextBlock(s: s) }
            }
            .padding(16)
        }
        .widgetURL(s.urgent ? NoorLink.of(s.moment) : NoorLink.url("today"))
    }

    // Moyen : à gauche la prochaine prière, à droite le moment ou un verset.
    private var medium: some View {
        GeometryReader { g in
            HStack(spacing: 0) {
                NextBlock(s: s).padding(16).padding(.trailing, -8).frame(width: g.size.width * 0.43)
                side.padding(12).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading).glass().overlay(alignment: .topTrailing) { Lantern(height: 32, mood: mood, glow: 0.7).padding(10) }
                    .padding(.vertical, 10).padding(.trailing, 10)
            }
        }
    }
    @ViewBuilder private var side: some View {
        if let m = s.moment {
            VStack(alignment: .leading, spacing: 3) {
                Image(systemName: NoorIcon.symbol(m.rule.icon)).font(.system(size: 17, weight: .semibold)).foregroundStyle(NoorTheme.gold).widgetAccentable()
                Spacer(minLength: 0)
                Text(s.title).noor(14.5, .bold).lineLimit(2).minimumScaleFactor(0.8)
                if m.rule.act == "pray", let k = m.prayer {
                    PrayedButton(prayer: NoorPrayer(key: k, date: m.from, day: m.day), lang: s.lang).padding(.top, 3)
                } else {
                    Text(s.sub).noor(11.5).foregroundStyle(NoorTheme.cream.opacity(0.88)).lineLimit(3).minimumScaleFactor(0.8)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .modifier(OpenLink(url: m.rule.act == "pray" ? nil : NoorLink.of(m)))
        } else if let v = e.verse {
            VerseText(v: v, lang: s.lang, size: 12.5, lines: 6).padding(.trailing, 4).modifier(OpenLink(url: NoorLink.verse(v)))
        }
    }

    // Grand : le ciel du jour, les cinq prières, le moment et le verset.
    private var large: some View {
        VStack(spacing: 0) {
            top(height: 150)
            FiveColumns(s: s).padding(.vertical, 8).glass().padding(.horizontal, 10)
            VStack(alignment: .leading, spacing: 12) { lower(lines: 5) }.padding(.horizontal, 16).padding(.vertical, 14).frame(maxHeight: .infinity, alignment: .center)
        }
    }
    private func top(height: CGFloat) -> some View {
        ZStack(alignment: .topLeading) {
            SunArc(place: s.place, date: s.date, madhab: s.state.madhab).frame(height: height * 0.52).frame(maxHeight: .infinity, alignment: .bottom)
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 1) {
                    Text("\(s.city) · \(s.hijri.day) \(s.hijri.monthName(s.lang))").noor(12, .semibold).foregroundStyle(NoorTheme.cream.opacity(0.9)).lineLimit(1).minimumScaleFactor(0.8)
                    Text(s.next.key.name(s.lang)).noor(28, .bold).lineLimit(1)
                    HStack(spacing: 5) { LeftText(until: s.next.date, now: s.date, lang: s.lang).noor(15, .bold); Text(s.nextLine).noor(15).foregroundStyle(NoorTheme.cream.opacity(0.88)) }.lineLimit(1)
                }
                .accessibilityElement(children: .combine)
                Spacer(minLength: 0)
            }
            .padding(16)
            Lantern(height: 50, mood: mood, cord: 14).frame(maxWidth: .infinity, alignment: .trailing).padding(.trailing, 20)
        }
        .frame(height: height)
    }
    @ViewBuilder private func lower(lines: Int, size: CGFloat = 14) -> some View {
        if let m = s.moment {
            HStack(spacing: 12) {
                Image(systemName: NoorIcon.symbol(m.rule.icon)).font(.system(size: 18, weight: .semibold)).foregroundStyle(NoorTheme.gold).frame(width: 38, height: 38).background(NoorTheme.gold.opacity(0.18), in: Circle()).widgetAccentable()
                VStack(alignment: .leading, spacing: 1) { Text(s.title).noor(15, .bold).lineLimit(2); Text(s.sub).noor(12.5).foregroundStyle(NoorTheme.cream.opacity(0.88)).lineLimit(2) }.minimumScaleFactor(0.85)
                Spacer(minLength: 0)
                if m.rule.act == "pray", let k = m.prayer { PrayedButton(prayer: NoorPrayer(key: k, date: m.from, day: m.day), lang: s.lang).frame(width: 104) }
            }
            .fixedSize(horizontal: false, vertical: true).modifier(OpenLink(url: m.rule.act == "pray" ? nil : NoorLink.of(m)))
        }
        if let v = e.verse { VerseText(v: v, lang: s.lang, size: size, lines: s.moment == nil ? lines + 2 : 4, arabic: s.moment == nil).frame(maxWidth: .infinity, alignment: .leading).layoutPriority(1).modifier(OpenLink(url: NoorLink.verse(v))) }
    }

    // Pleine page (iOS 27) : tout Noor sur un écran.
    private var page: some View {
        VStack(spacing: 0) {
            top(height: 162)
            FiveColumns(s: s).padding(.vertical, 10).glass().padding(.horizontal, 12)
            VStack(alignment: .leading, spacing: 12) {
                VStack(alignment: .leading, spacing: 10) { lower(lines: 4, size: 13) }.frame(maxHeight: .infinity, alignment: .center)
                VStack(spacing: 6) { ForEach(Array(([s.place] + s.others).prefix(4)), id: \.id) { PlaceRow(place: $0, me: s.place, date: s.date, state: s.state).frame(height: 46) } }
            }
            .padding(.horizontal, 16).padding(.top, 12).padding(.bottom, 16)
        }
    }

    // Écran verrouillé
    private var circular: some View {
        ZStack {
            AccessoryWidgetBackground()
            ProgressView(timerInterval: s.previous.date...s.next.date, countsDown: false, label: { EmptyView() }, currentValueLabel: { EmptyView() }).progressViewStyle(.circular)
            VStack(spacing: 0) {
                Text(s.next.key.name(s.lang)).font(.system(size: 10, weight: .semibold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.6)
                Text(NoorTime.short(s.next.date, s.place.tz, s.lang)).font(.system(size: 14, weight: .bold, design: .rounded)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.7)
            }
            .padding(6)
        }
        .widgetURL(NoorLink.url("prayers"))
        .accessibilityElement(children: .combine)
    }
    private var rectangular: some View {
        VStack(alignment: .leading, spacing: 1) {
            if let m = s.moment {
                Label(s.title, systemImage: NoorIcon.symbol(m.rule.icon)).font(.system(size: 14, weight: .bold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.8).widgetAccentable()
                Text(s.sub).font(.system(size: 12.5, design: .rounded)).lineLimit(2).minimumScaleFactor(0.85)
            } else {
                Text(s.next.key.name(s.lang) + " " + NoorTime.clock(s.next.date, s.place.tz, s.lang)).font(.system(size: 15, weight: .bold, design: .rounded)).lineLimit(1).widgetAccentable()
                ProgressView(timerInterval: s.previous.date...s.next.date, countsDown: false, label: { EmptyView() }, currentValueLabel: { EmptyView() }).progressViewStyle(.linear)
                Text(s.others.first.map { "\($0.title(s.lang)) \(NoorTime.clock(s.date, $0.tz, s.lang))" } ?? s.city).font(.system(size: 12.5, design: .rounded)).lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .widgetURL(s.moment == nil ? NoorLink.url("prayers") : NoorLink.of(s.moment))
    }
}

/// Zone qui ouvre une adresse précise de l'app.
struct OpenLink: ViewModifier {
    let url: URL?
    func body(content: Content) -> some View { if let url { Link(destination: url) { content.multilineTextAlignment(.leading).contentShape(Rectangle()) } } else { content } }
}

struct MomentWidget: Widget {
    static var families: [WidgetFamily] {
        var f: [WidgetFamily] = [.systemSmall, .systemMedium, .systemLarge, .accessoryInline, .accessoryCircular, .accessoryRectangular]
        if #available(iOS 27.0, *) { f.append(.systemExtraLargePortrait) }
        return f
    }
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: NoorKind.moment, provider: MomentProvider()) { e in
            Family { MomentView(e: e, family: $0) }.containerBackground(for: .widget) { SkyView(place: e.s.place, date: e.date) }
        }
        .configurationDisplayName("Noor")
        .description("Your next prayer, and the right step at the right time.")
        .supportedFamilies(MomentWidget.families)
        .contentMarginsDisabled()
    }
}

/// Donne la taille du widget à une vue ; la galerie de contrôle passe la sienne directement.
struct Family<V: View>: View {
    @Environment(\.widgetFamily) private var family
    @ViewBuilder let content: (WidgetFamily) -> V
    var body: some View { content(family) }
}
