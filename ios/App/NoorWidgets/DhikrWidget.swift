import AppIntents
import SwiftUI
import WidgetKit

// Le compteur de dhikr : tout le widget est un bouton.

struct DhikrEntry: TimelineEntry { let date: Date, d: NoorDhikrState, lang: String }

struct DhikrProvider: TimelineProvider {
    private func entry(_ at: Date) -> DhikrEntry { let s = NoorStore.state, p = NoorSnapshot.here(s); return DhikrEntry(date: at, d: NoorStore.dhikr.on(NoorTime.day(at, p.tz).key), lang: s.lang) }
    func placeholder(in context: Context) -> DhikrEntry { entry(Date()) }
    func getSnapshot(in context: Context, completion: @escaping (DhikrEntry) -> Void) { completion(entry(Date())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<DhikrEntry>) -> Void) {
        // À minuit, heure du lieu, le compteur du jour repart de zéro.
        let now = Date(), midnight = NoorTime.nextMidnight(now, NoorSnapshot.here(NoorStore.state).tz)
        completion(Timeline(entries: [entry(now), entry(midnight)], policy: .atEnd))
    }
}

struct DhikrView: View {
    let e: DhikrEntry
    let family: WidgetFamily
    private var item: NoorDhikrItem { NoorDhikr.items[min(e.d.idx, NoorDhikr.items.count - 1)] }
    private var full: Bool { e.d.seq ? e.d.finished : e.d.count >= item.target }
    private var parts: [Double] {
        e.d.seq ? (0..<3).map { e.d.finished || $0 < e.d.idx ? 1 : $0 == e.d.idx ? Double(e.d.count) / Double(NoorDhikr.items[$0].target) : 0 } : [min(1, Double(e.d.count) / Double(item.target))]
    }

    var body: some View {
        switch family {
        case .accessoryCircular:
            Gauge(value: parts.reduce(0, +) / Double(parts.count)) { Text("Dhikr") } currentValueLabel: { Text("\(e.d.finished ? 100 : e.d.count)") }.gaugeStyle(.accessoryCircularCapacity).widgetURL(NoorLink.url("dhikr"))
        case .systemMedium:
            Button(intent: DhikrTapIntent()) {
                HStack(spacing: 16) {
                    ring(104, 9)
                    VStack(alignment: .leading, spacing: 3) {
                        Text(item.ar).font(NoorTheme.arabic(23)).lineLimit(1).minimumScaleFactor(0.5)
                        Text(item.tr).noor(15, .bold).lineLimit(1).minimumScaleFactor(0.7)
                        Text(full ? (e.lang == "fr" ? "Qu’Allah accepte." : "May Allah accept.") : e.lang == "fr" ? item.fr : item.en).noor(12.5).foregroundStyle(NoorTheme.cream.opacity(0.85)).lineLimit(2)
                    }
                    Spacer(minLength: 0)
                }
                .padding(18).contentShape(Rectangle())
            }
            .buttonStyle(.plain).noorRoot().accessibilityLabel(label)
        default:
            Button(intent: DhikrTapIntent()) {
                VStack(spacing: 3) {
                    Text(item.ar).font(NoorTheme.arabic(19)).lineLimit(1).minimumScaleFactor(0.6).frame(height: 38)
                    ring(78, 8)
                    Text(full ? (e.lang == "fr" ? "C’est fait" : "Done") : item.tr).noor(11.5, .semibold).foregroundStyle(NoorTheme.cream.opacity(0.88)).lineLimit(1).minimumScaleFactor(0.6)
                }
                .padding(10).frame(maxWidth: .infinity, maxHeight: .infinity).contentShape(Rectangle())
            }
            .buttonStyle(.plain).noorRoot().accessibilityLabel(label)
        }
    }
    private var label: String { e.lang == "fr" ? "\(item.tr), \(e.d.count) sur \(item.target). Toucher pour compter." : "\(item.tr), \(e.d.count) of \(item.target). Tap to count." }

    private func ring(_ size: CGFloat, _ w: CGFloat) -> some View {
        let n = Double(parts.count), gap = parts.count > 1 ? 0.035 : 0, len = 1 / n - gap
        return ZStack {
            ForEach(Array(parts.enumerated()), id: \.offset) { i, p in
                let a = Double(i) / n + gap / 2
                Circle().trim(from: a, to: a + len).stroke(NoorTheme.line, style: StrokeStyle(lineWidth: w, lineCap: .round))
                if p > 0 { Circle().trim(from: a, to: a + len * p).stroke(full ? NoorTheme.leaf : NoorTheme.gold, style: StrokeStyle(lineWidth: w, lineCap: .round)).widgetAccentable() }
            }
            .rotationEffect(.degrees(-90))
            Text("\(e.d.finished ? 100 : e.d.count)").noor(size * 0.32, .bold).monospacedDigit().contentTransition(.numericText()).invalidatableContent()
        }
        .frame(width: size, height: size)
    }
}

struct DhikrWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: NoorKind.dhikr, provider: DhikrProvider()) { e in
            Family { DhikrView(e: e, family: $0) }.containerBackground(for: .widget) { LinearGradient(colors: [NoorTheme.hex(0x17403c), NoorTheme.hex(0x0d2624)], startPoint: .topLeading, endPoint: .bottomTrailing) }
        }
        .configurationDisplayName("Dhikr")
        .description("Tap to count, without opening the app.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular])
        .contentMarginsDisabled()
    }
}
