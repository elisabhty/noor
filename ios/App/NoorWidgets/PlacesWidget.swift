import SwiftUI
import WidgetKit

// Tes lieux : l'heure de chacun, l'écart avec toi, la prochaine prière. Et la carte du jour et de la nuit.

struct PlacesEntry: TimelineEntry {
    let date: Date
    let state: NoorState
    let me: NoorPlace
    /// Toi d'abord, puis tes proches. Sans proche enregistré, deux villes montrent à quoi sert le widget.
    var places: [NoorPlace] {
        let rest = state.places.filter { $0.id != me.id }
        return [me] + (rest.isEmpty ? PlacesEntry.samples.filter { $0.tz != me.tz } : rest)
    }
    static let samples = [NoorPlace(id: "mec", fr: "La Mecque", en: "Mecca", cc: "SA", lat: 21.4267, lng: 39.8261, tz: "Asia/Riyadh"), NoorPlace(id: "cas", fr: "Casablanca", en: "Casablanca", cc: "MA", lat: 33.5883, lng: -7.6114, tz: "Africa/Casablanca")]
}

struct PlacesProvider: TimelineProvider {
    let hours: Double, every: Double
    private func entry(_ d: Date) -> PlacesEntry { let s = NoorStore.state; return PlacesEntry(date: d, state: s, me: NoorSnapshot.here(s)) }
    func placeholder(in context: Context) -> PlacesEntry { entry(Date()) }
    func getSnapshot(in context: Context, completion: @escaping (PlacesEntry) -> Void) { completion(entry(Date())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<PlacesEntry>) -> Void) {
        let now = Date(), base = entry(now), end = now.addingTimeInterval(hours * 3600)
        var dates = [now]
        // Une étape à chaque prière de chaque lieu, et régulièrement pour la lumière du ciel.
        for p in base.places.prefix(6) { dates += NoorPrayers.upcoming(p, after: now, madhab: base.state.madhab).map(\.date).filter { $0 < end } }
        var t = (now.timeIntervalSince1970 / every).rounded(.down) * every + every
        while t < end.timeIntervalSince1970 { dates.append(Date(timeIntervalSince1970: t)); t += every }
        if #unavailable(iOS 18.0) { for i in 1..<60 { dates.append(Date(timeIntervalSince1970: ((now.timeIntervalSince1970 / 60).rounded(.down) + Double(i)) * 60)) } }
        completion(Timeline(entries: Array(Set(dates)).sorted().prefix(90).map { PlacesEntry(date: $0, state: base.state, me: base.me) }, policy: .atEnd))
    }
}

struct PlacesView: View {
    let e: PlacesEntry
    let family: WidgetFamily
    private var lang: String { e.state.lang }
    var body: some View {
        switch family {
        case .accessoryInline:
            let p = e.places[1]
            Text("\(p.title(lang)) \(NoorTime.clock(e.date, p.tz, lang))").widgetURL(NoorLink.url("world"))
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 1) {
                ForEach(e.places.dropFirst().prefix(3), id: \.id) { p in
                    HStack { Text(p.title(lang)).font(.system(size: 14, weight: .semibold, design: .rounded)); Spacer(minLength: 4); ClockText(tz: p.tz, date: e.date, lang: lang, size: 14) }.lineLimit(1)
                }
            }
            .widgetURL(NoorLink.url("world"))
        case .systemSmall:
            VStack(spacing: 5) { ForEach(e.places.dropFirst().prefix(2), id: \.id) { p in Link(destination: link(p)) { tile(p) } } }.padding(6).noorRoot().widgetURL(NoorLink.url("world"))
        case .systemMedium:
            VStack(spacing: 5) { ForEach(e.places.prefix(3), id: \.id) { p in Link(destination: link(p)) { PlaceRow(place: p, me: e.me, date: e.date, state: e.state) } } }.padding(6).noorRoot()
        default:
            VStack(spacing: 6) {
                ForEach(e.places.prefix(6), id: \.id) { p in Link(destination: link(p)) { PlaceRow(place: p, me: e.me, date: e.date, state: e.state).frame(maxHeight: 120) } }
                if e.places.count < 4 { call.frame(maxHeight: 120) }
            }
            .padding(8).noorRoot()
        }
    }
    /// Quand il reste de la place : le prochain bon moment pour appeler, ni la nuit ni pendant une prière, chez l'un comme chez l'autre.
    private var call: some View {
        let fr = lang == "fr", p = e.places[1], known = e.state.places.contains { $0.id == p.id }, w = known ? NoorCall.best(e.me, p, from: e.date, madhab: e.state.madhab) : nil
        let title = !known ? (fr ? "Ajoute la ville d’un proche" : "Add a loved one’s city") : fr ? "Bon moment pour appeler" : "A good time to call"
        var line = !known ? (fr ? "Son heure et ses prières s’afficheront ici." : "Their time and prayers will show here.") : fr ? "Pas dans les prochaines heures." : "Not in the next few hours."
        if let w {
            let day = NoorTime.day(w.from, e.me.tz) == NoorTime.day(e.date, e.me.tz) ? "" : fr ? "demain " : "tomorrow "
            line = "\(p.title(lang))\(fr ? "\u{00A0}: " : ": ")\(day)\(NoorTime.clock(w.from, e.me.tz, lang)) – \(NoorTime.clock(w.to, e.me.tz, lang)), \(NoorTime.clock(w.from, p.tz, lang)) \(fr ? "là-bas" : "there")"
        }
        return Link(destination: known ? link(p) : NoorLink.url("world")) {
            HStack(spacing: 12) {
                Image(systemName: known ? "phone.fill" : "plus").font(.system(size: 16, weight: .bold)).foregroundStyle(NoorTheme.gold).frame(width: 38, height: 38).background(NoorTheme.gold.opacity(0.16), in: Circle()).widgetAccentable()
                VStack(alignment: .leading, spacing: 1) { Text(title).noor(14.5, .bold).lineLimit(1); Text(line).noor(12.5).foregroundStyle(NoorTheme.cream.opacity(0.88)).lineLimit(2) }.minimumScaleFactor(0.8).multilineTextAlignment(.leading)
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 12).frame(maxWidth: .infinity, maxHeight: .infinity).background(NoorTheme.card, in: RoundedRectangle(cornerRadius: 17, style: .continuous)).accessibilityElement(children: .combine)
        }
    }
    private func link(_ p: NoorPlace) -> URL { e.state.places.contains { $0.id == p.id } ? NoorLink.url("place/\(p.id)") : NoorLink.url("world") }
    private func tile(_ p: NoorPlace) -> some View {
        let next = NoorPrayers.upcoming(p, after: e.date, madhab: e.state.madhab).first
        return VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline) { Text(p.title(lang)).noor(12.5, .bold); Spacer(minLength: 2); Text(NoorTime.diffLabel(NoorTime.diff(p.tz, e.me.tz, e.date), lang)).noor(10.5) }
            ClockText(tz: p.tz, date: e.date, lang: lang, trailing: false).widgetAccentable()
            if let next { Text("\(next.key.name(lang)) \(NoorTime.clock(next.date, p.tz, lang))").noor(10.5) }
        }
        .lineLimit(1).padding(.horizontal, 11).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .background(SkyView.band(p, e.date), in: RoundedRectangle(cornerRadius: 17, style: .continuous)).accessibilityElement(children: .combine)
    }
}

struct PlacesWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: NoorKind.places, provider: PlacesProvider(hours: 10, every: 1200)) { e in
            Family { PlacesView(e: e, family: $0) }.containerBackground(for: .widget) { NoorTheme.night }
        }
        .configurationDisplayName("Your places")
        .description("The time and next prayer of the people you love.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryInline, .accessoryRectangular])
        .contentMarginsDisabled()
    }
}

// MARK: - La carte du monde

enum WorldMath {
    static let top = 76.0, bottom = -56.0, stretch = 1.28
    static let ratio = (top - bottom) * stretch / 360
    static func project(_ lat: Double, _ lng: Double) -> CGPoint { CGPoint(x: (lng + 180) / 360, y: (top - lat) / (top - bottom)) }

    /// Contours des terres, en dixièmes de degré.
    static let land: Path = {
        guard let u = Bundle.main.url(forResource: "land", withExtension: "json"), let d = try? Data(contentsOf: u), let rings = try? JSONDecoder().decode([[Int]].self, from: d) else { return Path() }
        var p = Path()
        for r in rings {
            for i in stride(from: 0, to: r.count - 1, by: 2) { let q = CGPoint(x: Double(r[i]), y: Double(r[i + 1])); if i == 0 { p.move(to: q) } else { p.addLine(to: q) } }
            p.closeSubpath()
        }
        return p
    }()

    /// La nuit et les crépuscules, calculés point par point sur une petite image que l'écran lisse. Même rendu que la carte de l'app.
    static func shade(_ date: Date) -> CGImage? {
        let w = 160, h = Int((Double(160) * ratio).rounded()), s = NoorSun.subsolar(date), r = Double.pi / 180
        let sd = sin(s.lat * r), cd = cos(s.lat * r)
        var px = [UInt8](repeating: 0, count: w * h * 4)
        for y in 0..<h {
            let lat = (top - (Double(y) + 0.5) / Double(h) * (top - bottom)) * r, a = sin(lat) * sd, b = cos(lat) * cd
            for x in 0..<w {
                let lng = (Double(x) + 0.5) / Double(w) * 360 - 180, H = (lng - s.lng + 540).truncatingRemainder(dividingBy: 360) - 180
                let alt = asin(max(-1, min(1, a + b * cos(H * r)))) / r
                let night = max(0, min(1, (2 - alt) / 20)), glow = exp(-pow((alt + 1) / 5, 2)) * (H > 0 ? 0.55 : 0.32), al = min(0.86, night * 0.78 + glow * 0.5)
                let i = (y * w + x) * 4
                px[i] = UInt8(min(255, (5 + 235 * glow) * al)); px[i + 1] = UInt8(min(255, (14 + 140 * glow) * al)); px[i + 2] = UInt8(min(255, (22 + 50 * glow) * al)); px[i + 3] = UInt8(255 * al)
            }
        }
        guard let ctx = CGContext(data: &px, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        return ctx.makeImage()
    }

    /// Place des étiquettes : sous le point si possible, sinon au-dessus, à droite ou à gauche. Mêmes règles que `layout` dans WorldMap.jsx.
    static func labels(_ names: [String], _ points: [CGPoint], em: Double, h: Double, pad: Double, height: Double) -> [CGRect] {
        var boxes: [CGRect] = []
        let dots = points.map { CGRect(x: $0.x * 100 - 1.6, y: $0.y * height - 1.6, width: 3.2, height: 3.2) }
        for (i, p) in points.enumerated() {
            let w = Double(names[i].count) * em + pad, x = p.x * 100, y = p.y * height
            func at(_ cx: Double, _ cy: Double) -> CGRect { CGRect(x: max(1, min(99 - w, cx - w / 2)), y: cy - h / 2, width: w, height: h) }
            let tries = [at(x, y + h / 2 + 2), at(x, y - h / 2 - 2), at(x + w / 2 + 2.4, y), at(x - w / 2 - 2.4, y)].filter { $0.minY > 0.5 && $0.maxY < height - 0.5 }
            func cost(_ b: CGRect) -> Int { boxes.filter { $0.intersects(b) }.count * 3 + dots.enumerated().filter { $0.offset != i && $0.element.intersects(b) }.count * 2 }
            let best = tries.min { cost($0) < cost($1) } ?? at(x, y + h / 2 + 2)
            boxes.append(best)
        }
        return boxes
    }
}

struct WorldMapView: View {
    let e: PlacesEntry
    var body: some View {
        GeometryReader { g in
            let W = g.size.width, H = W * WorldMath.ratio, off = (g.size.height - H) / 2
            let places = Array(e.places.prefix(6)), names = places.enumerated().map { $0.offset == 0 ? $0.element.city(e.state.lang) : $0.element.title(e.state.lang) }
            let points = places.map { WorldMath.project($0.lat, $0.lng) }, font = max(10, W * 0.03), unit = W / 100
            let boxes = WorldMath.labels(names, points, em: 0.6 * font / unit, h: font * 1.55 / unit, pad: font * 1.1 / unit, height: 100 * WorldMath.ratio)
            ZStack(alignment: .topLeading) {
                WorldMath.land.applying(CGAffineTransform(scaleX: W / 3600, y: H / ((WorldMath.top - WorldMath.bottom) * 10)).translatedBy(x: 0, y: -(90 - WorldMath.top) * 10)).fill(NoorTheme.hex(0x5fae95)).widgetAccentable()
                if let c = WorldMath.shade(e.date) { Image(decorative: c, scale: 1).resizable().interpolation(.high).frame(width: W, height: H) }
                ForEach(Array(places.enumerated()), id: \.offset) { i, _ in
                    let p = CGPoint(x: points[i].x * W, y: points[i].y * H), b = boxes[i]
                    Circle().fill(NoorTheme.night).frame(width: 10, height: 10).position(p)
                    Circle().fill(i == 0 ? NoorTheme.gold : NoorTheme.cream).frame(width: 7, height: 7).position(p)
                    Text(names[i]).font(.system(size: font, weight: .semibold, design: .rounded)).foregroundStyle(NoorTheme.cream).lineLimit(1).minimumScaleFactor(0.7).padding(.horizontal, 3)
                        .frame(width: b.width * unit, height: b.height * unit).background(NoorTheme.night.opacity(0.78), in: Capsule()).position(x: b.midX * unit, y: b.midY * unit)
                }
            }
            .frame(width: W, height: H).clipped().offset(y: off)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(e.places.prefix(6).map { "\($0.title(e.state.lang)) \(NoorTime.clock(e.date, $0.tz, e.state.lang))" }.joined(separator: ", "))
    }
}

struct WorldView: View {
    let e: PlacesEntry
    let family: WidgetFamily
    var body: some View {
        if family == .systemMedium { WorldMapView(e: e).widgetURL(NoorLink.url("world")) } else {
            VStack(spacing: 0) {
                WorldMapView(e: e).aspectRatio(1 / WorldMath.ratio, contentMode: .fit)
                VStack(spacing: 5) { ForEach(e.places.prefix(3), id: \.id) { PlaceRow(place: $0, me: e.me, date: e.date, state: e.state, radius: 15) } }.padding(8)
            }
            .noorRoot().widgetURL(NoorLink.url("world"))
        }
    }
}

struct WorldWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: NoorKind.world, provider: PlacesProvider(hours: 8, every: 1200)) { e in
            Family { WorldView(e: e, family: $0) }.containerBackground(for: .widget) { LinearGradient(colors: [NoorTheme.hex(0x15535f), NoorTheme.hex(0x12464f)], startPoint: .top, endPoint: .bottom) }
        }
        .configurationDisplayName("The world")
        .description("Day, night, and your people on the map.")
        .supportedFamilies([.systemMedium, .systemLarge])
        .contentMarginsDisabled()
    }
}
