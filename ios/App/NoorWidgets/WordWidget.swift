import AppIntents
import SwiftUI
import WidgetKit

// Le mot de ta prière : un mot à écouter dans la prochaine, et un seul geste, « Entendu ».

struct WordEntry: TimelineEntry { let date: Date, lang: String, now: NoorWordNow? }

struct WordProvider: TimelineProvider {
    static func entry(_ at: Date, _ s: NoorState, _ place: NoorPlace, words: [NoorWord], count: Int, last: String) -> WordEntry {
        WordEntry(date: at, lang: s.lang, now: NoorWordNow(NoorSnapshot(at, state: s, place: place, context: NoorContext(madhab: s.madhab)), words: words, count: count, last: last))
    }
    /// Avant la première ouverture de l'app, la galerie d'iOS montre un vrai exemple.
    static func sample(_ lang: String) -> [NoorWord] {
        [NoorWord(id: "rabb", ar: "رَبّ", tr: "rabb", mean: lang == "fr" ? "Seigneur" : "Lord", n: ["fajr": 26, "dhuhr": 52, "asr": 52, "maghrib": 39, "isha": 52], pct: 15)]
    }
    private func entry(_ at: Date, _ s: NoorState, sample: Bool = false) -> WordEntry {
        let words = NoorStore.words
        return WordProvider.entry(at, s, NoorSnapshot.here(s), words: words.isEmpty && sample ? WordProvider.sample(s.lang) : words, count: NoorStore.heard.count, last: NoorStore.wordLast)
    }
    func placeholder(in context: Context) -> WordEntry { entry(Date(), NoorStore.state, sample: true) }
    func getSnapshot(in context: Context, completion: @escaping (WordEntry) -> Void) { completion(entry(Date(), NoorStore.state, sample: true)) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<WordEntry>) -> Void) {
        let s = NoorStore.state, now = Date(), place = NoorSnapshot.here(s)
        // Le mot change de prière à chaque début et à chaque fin de temps.
        let starts = NoorPrayers.upcoming(place, after: now, madhab: s.madhab).prefix(6), ends = starts.map { NoorPrayers.end(of: $0, place, madhab: s.madhab) }
        let past = NoorPrayers.previous(place, before: now, madhab: s.madhab).map { [NoorPrayers.end(of: $0, place, madhab: s.madhab)] } ?? []
        let steps = Set(starts.map(\.date) + ends + past).filter { $0 > now }.sorted()
        completion(Timeline(entries: ([now] + steps.prefix(12)).map { entry($0, s) }, policy: .atEnd))
    }
}

struct HeardWordIntent: AppIntent {
    static var title: LocalizedStringResource = "I heard this word"
    static var isDiscoverable: Bool = false
    @Parameter(title: "Word") var id: String
    @Parameter(title: "Prayer") var slot: String
    init() {}
    init(_ w: NoorWordNow) { id = w.word.id; slot = NoorWordNow.slot(w.prayer) }
    func perform() async throws -> some IntentResult {
        NoorStore.hear(id, slot)
        WidgetCenter.shared.reloadTimelines(ofKind: NoorKind.word)
        return .result()
    }
}

struct WordView: View {
    let e: WordEntry
    let family: WidgetFamily
    private var fr: Bool { e.lang == "fr" }

    var body: some View {
        if let w = e.now {
            let name = w.prayer.key.name(e.lang), title = w.rest ? (fr ? "Un mot de la prière" : "A word of the prayer") : fr ? "Le mot de \(name)" : "Your word for \(name)", n = w.word.n[w.prayer.key.rawValue] ?? 0
            switch family {
            case .accessoryRectangular:
                VStack(alignment: .leading, spacing: 0) {
                    Text(title).font(.system(size: 12, weight: .semibold, design: .rounded)).widgetAccentable()
                    Text("\(w.word.tr)  \(w.word.ar)").font(.system(size: 17, weight: .bold, design: .rounded))
                    Text(w.word.mean).font(.system(size: 13, weight: .medium, design: .rounded))
                }
                .lineLimit(1).minimumScaleFactor(0.7).frame(maxWidth: .infinity, alignment: .leading).widgetURL(NoorLink.url("word"))
            case .systemSmall:
                VStack(alignment: .leading, spacing: 0) {
                    Text(title).noor(11.5, .semibold).foregroundStyle(NoorTheme.gold).widgetAccentable().lineLimit(1).minimumScaleFactor(0.7)
                    Text(w.word.ar).font(NoorTheme.arabic(w.open ? 42 : 50)).foregroundStyle(NoorTheme.gold).widgetAccentable().lineLimit(1).minimumScaleFactor(0.5).frame(maxWidth: .infinity, alignment: .trailing).frame(height: w.open ? 60 : 74)
                    Text(w.word.tr).noor(16, .bold).lineLimit(1).minimumScaleFactor(0.7)
                    Text(w.word.mean).noor(12.5).foregroundStyle(NoorTheme.cream.opacity(0.88)).lineLimit(w.open ? 1 : 2).minimumScaleFactor(0.75)
                    Spacer(minLength: 0)
                    if w.open { button(w).padding(.top, 3) }
                }
                .padding(14).noorRoot().widgetURL(NoorLink.url("word"))
            default:
                HStack(spacing: 12) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(title).noor(12.5, .semibold).foregroundStyle(NoorTheme.gold).widgetAccentable().lineLimit(1).minimumScaleFactor(0.8)
                        Text(w.word.tr).noor(22, .bold).lineLimit(1).minimumScaleFactor(0.6).padding(.top, 4)
                        Text(w.word.mean).noor(15).lineLimit(2).minimumScaleFactor(0.75)
                        Spacer(minLength: 4)
                        if w.open {
                            HStack(spacing: 10) { button(w).frame(width: 108); Text(fr ? "\(n) fois" : "\(n) times").noor(12.5).foregroundStyle(NoorTheme.cream.opacity(0.88)) }
                        } else {
                            Text(w.rest ? w.word.mean : w.heard ? (fr ? "Entendu. Voici le suivant." : "Heard. Here is the next one.") : fr ? "Tu le dis \(n) fois." : "You say it \(n) times.").noor(12.5).foregroundStyle(NoorTheme.cream.opacity(0.88)).lineLimit(1).minimumScaleFactor(0.8)
                        }
                    }
                    Spacer(minLength: 0)
                    VStack(spacing: 0) {
                        Text(w.word.ar).font(NoorTheme.arabic(52)).foregroundStyle(NoorTheme.gold).widgetAccentable().lineLimit(1).minimumScaleFactor(0.45).frame(maxHeight: .infinity)
                        Text(fr ? "\(w.word.pct) % compris" : "\(w.word.pct)% understood").noor(11.5, .semibold).foregroundStyle(NoorTheme.cream.opacity(0.88)).lineLimit(1).minimumScaleFactor(0.7)
                    }
                    .frame(width: 118)
                }
                .padding(16).noorRoot().widgetURL(NoorLink.url("word"))
            }
        } else {
            VStack(spacing: 8) { Lantern(height: 44); Text(fr ? "Ouvre Noor pour ton premier mot." : "Open Noor for your first word.").noor(12.5, .medium).multilineTextAlignment(.center) }.padding(14).noorRoot().widgetURL(NoorLink.url("learn"))
        }
    }
    private func button(_ w: NoorWordNow) -> some View {
        Button(intent: HeardWordIntent(w)) {
            Label(fr ? "Entendu" : "Heard it", systemImage: "ear").labelStyle(.titleAndIcon).noor(13, .bold).lineLimit(1).minimumScaleFactor(0.8).foregroundStyle(NoorTheme.night)
                .frame(maxWidth: .infinity).padding(.vertical, 6).background(NoorTheme.gold, in: Capsule())
        }
        .buttonStyle(.plain).accessibilityLabel(fr ? "J’ai entendu \(w.word.tr)" : "I heard \(w.word.tr)")
    }
}

struct WordWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: NoorKind.word, provider: WordProvider()) { e in
            Family { WordView(e: e, family: $0) }.containerBackground(for: .widget) { LinearGradient(colors: [NoorTheme.hex(0x17403c), NoorTheme.hex(0x0d2624)], startPoint: .topLeading, endPoint: .bottomTrailing) }
        }
        .configurationDisplayName("The word of your prayer")
        .description("One word to listen for in your next prayer.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
        .contentMarginsDisabled()
    }
}
