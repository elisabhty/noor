import AppIntents
import SwiftUI
import WidgetKit

enum NoorTheme {
    static func hex(_ v: UInt32) -> Color { Color(red: Double((v >> 16) & 255) / 255, green: Double((v >> 8) & 255) / 255, blue: Double(v & 255) / 255) }
    static let night = hex(0x0b1f1e), deep = hex(0x102b29), card = hex(0x163634), line = hex(0x24504c)
    static let cream = hex(0xf7f0e0), mute = hex(0xa5bfb9), gold = hex(0xf4bd50), leaf = hex(0x58cbaa)
    static let shade = Color(red: 6 / 255, green: 20 / 255, blue: 22 / 255)
    static let glass = Color(red: 9 / 255, green: 27 / 255, blue: 27 / 255).opacity(0.62)
    /// Police coranique embarquée ; iOS retombe sur sa police arabe si elle manque.
    static func arabic(_ size: CGFloat) -> Font { .custom("AmiriQuran-Regular", size: size) }
}

// MARK: Texte

private struct NoorFont: ViewModifier {
    @ScaledMetric(relativeTo: .body) private var k: CGFloat = 1
    let size: CGFloat, weight: Font.Weight
    func body(content: Content) -> some View { content.font(.system(size: size * k, weight: weight, design: .rounded)) }
}
extension View {
    /// Police arrondie qui suit la taille de texte de l'iPhone (bornée à la racine de chaque widget).
    func noor(_ size: CGFloat, _ weight: Font.Weight = .regular) -> some View { modifier(NoorFont(size: size, weight: weight)) }
    func glass(_ radius: CGFloat = 17) -> some View { background(NoorTheme.glass, in: RoundedRectangle(cornerRadius: radius, style: .continuous)) }
    /// Cadre commun : couleurs, taille de texte bornée.
    func noorRoot() -> some View { foregroundStyle(NoorTheme.cream).dynamicTypeSize(...DynamicTypeSize.xLarge) }
}

/// La galerie de contrôle fige l'heure ; partout ailleurs, les minutes avancent seules.
private struct FrozenKey: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues { var noorFrozen: Bool { get { self[FrozenKey.self] } set { self[FrozenKey.self] = newValue } } }

/// Temps restant : « 1 h 12 min ». Se met à jour seul depuis iOS 18.
/// Un texte vivant prend toute la largeur qu'on lui laisse, et choisit ses mots d'après elle : on lui donne donc un cadre à sa mesure.
struct LeftText: View {
    @Environment(\.noorFrozen) private var frozen
    @ScaledMetric(relativeTo: .body) private var k: CGFloat = 1
    let until: Date, now: Date, lang: String
    var size: CGFloat = 15
    var trailing = false
    var body: some View {
        let left = until.timeIntervalSince(now)
        Group {
            if left <= 0 {
                Text(lang == "fr" ? "maintenant" : "now")
            } else if #available(iOS 18.0, *), !frozen {
                Text(TimeDataSource<Date>.currentDate, format: .timer(countingDownIn: now..<until.addingTimeInterval(59), showsHours: true, maxFieldCount: 2, maxPrecision: .seconds(60)))
                    .textVariant(.sizeDependent).environment(\.locale, Locale(identifier: lang == "fr" ? "fr_FR" : "en_US"))
                    .multilineTextAlignment(trailing ? .trailing : .leading)
                    .frame(width: size * k * (left >= 3600 ? 6.3 : 4.6), alignment: trailing ? .trailing : .leading)
            } else {
                Text(NoorTime.left(left, lang))
            }
        }
        .noor(size, .bold).lineLimit(1)
    }
}

/// L'heure d'un lieu, à la minute, dans son fuseau. Se met à jour seule depuis iOS 18. Même remarque sur la largeur.
struct ClockText: View {
    @Environment(\.noorFrozen) private var frozen
    @ScaledMetric(relativeTo: .body) private var k: CGFloat = 1
    let tz: String, date: Date, lang: String
    var size: CGFloat = 21
    var trailing = true
    var body: some View {
        Group {
            if #available(iOS 18.0, *), !frozen {
                // `Text` remplace le fuseau et la langue du format par ceux de l'environnement : on les donne donc aux deux.
                Text(TimeDataSource<Date>.currentDate, format: style).environment(\.timeZone, zone).environment(\.locale, locale).environment(\.calendar, calendar)
            } else {
                Text(NoorTime.clock(date, tz, lang))
            }
        }
        .noor(size, .bold).monospacedDigit().lineLimit(1).minimumScaleFactor(0.7).multilineTextAlignment(trailing ? .trailing : .leading)
        .frame(width: size * k * (lang == "fr" ? 3.15 : 5), alignment: trailing ? .trailing : .leading)
    }
    private var zone: TimeZone { TimeZone(secondsFromGMT: NoorTime.offset(tz, date) * 60) ?? .current }
    private var locale: Locale { Locale(identifier: lang == "fr" ? "fr_FR" : "en_US") }
    private var calendar: Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = zone; c.locale = locale; return c }
    @available(iOS 18.0, *) private var style: Date.FormatStyle {
        Date.FormatStyle(locale: locale, calendar: calendar, timeZone: zone).hour(.defaultDigits(amPM: lang == "fr" ? .omitted : .abbreviated)).minute(.twoDigits)
    }
}

// MARK: Noor

/// Les humeurs de Noor (une image par humeur dans le catalogue du widget).
enum NoorMood: String { case happy = "Noor", calm = "NoorCalm", wow = "NoorWow", sleepy = "NoorSleepy" }

/// La lanterne, suspendue à son fil, avec son halo.
struct Lantern: View {
    @Environment(\.widgetRenderingMode) private var mode
    var height: CGFloat = 40
    var mood: NoorMood = .happy
    var cord: CGFloat = 0
    var glow: Double = 0.9

    private var picture: some View {
        Group {
            if #available(iOS 18.0, *) { Image(mood.rawValue).resizable().widgetAccentedRenderingMode(.fullColor) } else { Image(mood.rawValue).resizable() }
        }
        .aspectRatio(113.0 / 192.0, contentMode: .fit)
        .frame(height: height)
    }
    var body: some View {
        VStack(spacing: -height * 0.03) {
            if cord > 0 {
                Rectangle().fill(LinearGradient(colors: [NoorTheme.cream.opacity(0.1), NoorTheme.cream.opacity(0.65)], startPoint: .top, endPoint: .bottom)).frame(width: 1.2, height: cord)
            }
            picture.background {
                if mode == .fullColor && glow > 0 {
                    Circle()
                        .fill(RadialGradient(colors: [Color(red: 1, green: 0.77, blue: 0.31).opacity(0.5 * glow), Color(red: 1, green: 0.7, blue: 0.24).opacity(0.2 * glow), .clear], center: .center, startRadius: 0, endRadius: height * 0.95))
                        .frame(width: height * 1.9, height: height * 1.9).offset(y: height * 0.08)
                }
            }
        }
        .accessibilityHidden(true)
    }
}

// MARK: Le ciel

/// Des étoiles bien réparties, sans alignement ; plus petites en haut à gauche, derrière le texte. Mêmes places que dans l'app.
struct Stars: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        for i in 0..<38 {
            let x = (0.5 + Double(i) * 0.7548776662).truncatingRemainder(dividingBy: 1), y = (0.5 + Double(i) * 0.569840291).truncatingRemainder(dividingBy: 1)
            let s = (0.6 + Double((i * 7) % 5) / 6) * (x < 0.6 && y > 0.04 ? 0.45 : 1)
            p.addEllipse(in: CGRect(x: r.minX + r.width * x, y: r.minY + 6 + min(r.height, 220) * 0.62 * y, width: s * 2, height: s * 2))
        }
        return p
    }
}

/// Le ciel tel qu'il est au-dessus du lieu. `veil` assombrit le bas pour que le texte reste lisible au coucher du soleil.
struct SkyView: View {
    let place: NoorPlace, date: Date
    var veil = 0.62
    var stars = true
    var body: some View {
        let alt = NoorSun.altitude(date, lat: place.lat, lng: place.lng), c = SkyView.colors(alt), dark = max(0, min(1, (-alt - 3) / 9))
        ZStack {
            LinearGradient(stops: [.init(color: c[0], location: 0), .init(color: c[1], location: 0.58), .init(color: c[2], location: 1)], startPoint: .top, endPoint: .bottom)
            if stars && dark > 0 { Stars().fill(NoorTheme.cream.opacity(0.6 * dark)) }
            if veil > 0 { LinearGradient(stops: [.init(color: NoorTheme.shade.opacity(0), location: 0.3), .init(color: NoorTheme.shade.opacity(veil), location: 1)], startPoint: .top, endPoint: .bottom) }
        }
    }
    static func colors(_ alt: Double) -> [Color] { NoorSun.sky(alt).map { Color(red: $0.0, green: $0.1, blue: $0.2) } }
    /// Bande couchée, pour une ligne de lieu.
    static func band(_ place: NoorPlace, _ date: Date) -> LinearGradient {
        let c = colors(NoorSun.altitude(date, lat: place.lat, lng: place.lng))
        return LinearGradient(stops: [.init(color: c[0], location: 0), .init(color: c[1], location: 1)], startPoint: .leading, endPoint: .trailing)
    }
}

/// La course du soleil de minuit à minuit : or pour ce qui est passé, un point par prière.
struct SunArc: View {
    let place: NoorPlace, date: Date, madhab: String

    private struct Geometry {
        var above = Path(), below = Path(), past = Path(), marks: [(CGPoint, Bool)] = [], sun = CGPoint.zero, up = false, horizon: CGFloat = 0
    }
    private func build(_ size: CGSize) -> Geometry {
        var g = Geometry()
        let w = size.width, h = size.height, day = NoorTime.day(date, place.tz)
        let t0 = NoorTime.instant(day, place.tz).timeIntervalSince1970, t1 = NoorTime.instant(day.adding(1), place.tz).timeIntervalSince1970
        let alt: (Double) -> Double = { NoorSun.altitude(Date(timeIntervalSince1970: $0), lat: place.lat, lng: place.lng) }
        let pts = (0...96).map { i -> (Double, Double) in let t = t0 + (t1 - t0) * Double(i) / 96; return (t, alt(t)) }
        let top = max(34, pts.map(\.1).max() ?? 34), k = h * 0.62 / top, horizon = h * 0.72
        let y: (Double) -> CGFloat = { $0 >= 0 ? horizon - $0 * k : horizon + min(h * 0.24, -$0 * k * 0.42) }
        let x: (Double) -> CGFloat = { ($0 - t0) / (t1 - t0) * w }
        let now = date.timeIntervalSince1970
        g.horizon = horizon
        for i in 1..<pts.count {
            let (ta, aa) = pts[i - 1], (tb, ab) = pts[i], a = CGPoint(x: x(ta), y: y(aa)), b = CGPoint(x: x(tb), y: y(ab))
            if aa >= 0 && ab >= 0 {
                g.above.move(to: a); g.above.addLine(to: b)
                if ta < now { let f = min(1, (now - ta) / (tb - ta)); g.past.move(to: a); g.past.addLine(to: CGPoint(x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f)) }
            } else { g.below.move(to: a); g.below.addLine(to: b) }
        }
        let t = NoorPrayers.times(place, day, madhab: madhab)
        g.marks = NoorKey.five.map { let m = t[$0.index].timeIntervalSince1970; return (CGPoint(x: x(m), y: y(alt(m))), m <= now) }
        let a = alt(now)
        g.sun = CGPoint(x: x(now), y: y(a)); g.up = a > -0.8
        return g
    }
    var body: some View {
        GeometryReader { geo in
            let g = build(geo.size)
            ZStack(alignment: .topLeading) {
                Path { $0.move(to: CGPoint(x: 0, y: g.horizon)); $0.addLine(to: CGPoint(x: geo.size.width, y: g.horizon)) }.stroke(NoorTheme.cream.opacity(0.2), lineWidth: 1)
                g.below.stroke(NoorTheme.cream.opacity(0.26), style: StrokeStyle(lineWidth: 1.6, lineCap: .round, dash: [1.5, 4]))
                g.above.stroke(NoorTheme.cream.opacity(0.42), style: StrokeStyle(lineWidth: 1.8, lineCap: .round))
                g.past.stroke(NoorTheme.gold, style: StrokeStyle(lineWidth: 2.2, lineCap: .round)).widgetAccentable()
                ForEach(Array(g.marks.enumerated()), id: \.offset) { _, m in
                    Circle().fill(m.1 ? NoorTheme.gold : NoorTheme.cream).frame(width: 6, height: 6).position(m.0)
                }
                if g.up {
                    Circle().fill(RadialGradient(colors: [Color(red: 1, green: 0.95, blue: 0.81), NoorTheme.gold.opacity(0.55), .clear], center: .center, startRadius: 0, endRadius: 21)).frame(width: 42, height: 42).position(g.sun)
                    Circle().fill(Color(red: 1, green: 0.94, blue: 0.76)).frame(width: 11, height: 11).position(g.sun).widgetAccentable()
                } else {
                    Circle().fill(NoorTheme.cream.opacity(0.14)).frame(width: 15, height: 15).position(g.sun)
                    Circle().fill(Color(red: 0.81, green: 0.88, blue: 0.86)).frame(width: 7, height: 7).position(g.sun)
                }
            }
        }
        .accessibilityHidden(true)
    }
}

// MARK: Icônes des moments

enum NoorIcon {
    static func symbol(_ name: String) -> String {
        switch name {
        case "prayer", "mosque": return "moon.stars.fill"
        case "clock": return "clock.fill"
        case "sunset": return "sunset.fill"
        case "sunrise": return "sunrise.fill"
        case "moon": return "moon.fill"
        case "stars": return "sparkles"
        case "star": return "star.fill"
        case "beads": return "circle.dotted"
        case "book": return "book.fill"
        case "sun": return "sun.max.fill"
        case "moonfull": return "moonphase.full.moon"
        case "calendar": return "calendar"
        case "hands": return "hands.sparkles.fill"
        default: return "star.fill"
        }
    }
}

// MARK: Morceaux communs

/// « Maghrib / 37 min / à 16:57 ».
struct NextBlock: View {
    let s: NoorSnapshot
    var big: CGFloat = 23
    var showCity = true
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if showCity { Text(s.city).noor(12, .semibold).foregroundStyle(NoorTheme.cream.opacity(0.88)).lineLimit(1) }
            Spacer(minLength: 0)
            Text(s.next.key.name(s.lang)).noor(big, .bold).lineLimit(1).minimumScaleFactor(0.7)
            LeftText(until: s.next.date, now: s.date, lang: s.lang, size: big * 0.74).widgetAccentable()
            Text(s.nextLine).noor(12).foregroundStyle(NoorTheme.cream.opacity(0.88)).lineLimit(1).minimumScaleFactor(0.7)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}

/// Bouton « J'ai prié ».
struct PrayedButton: View {
    let prayer: NoorPrayer, lang: String
    var body: some View {
        Button(intent: PrayedIntent(prayer)) {
            Label(lang == "fr" ? "J’ai prié" : "I prayed", systemImage: "checkmark").labelStyle(.titleAndIcon)
                .noor(13, .bold).lineLimit(1).minimumScaleFactor(0.8).foregroundStyle(NoorTheme.night)
                .frame(maxWidth: .infinity).padding(.vertical, 7).background(NoorTheme.gold, in: Capsule())
        }
        .buttonStyle(.plain)
    }
}

/// Une prière à cocher. Un interrupteur, et pas un bouton : iOS montre la coche dès le toucher, sans attendre le widget suivant.
struct PrayerTick<Cell: View>: View {
    let prayer: NoorPrayer, on: Bool, s: NoorSnapshot
    @ViewBuilder let cell: (Bool) -> Cell
    private struct Style: ToggleStyle {
        let cell: (Bool) -> Cell
        func makeBody(configuration: Configuration) -> some View { cell(configuration.isOn).contentShape(Rectangle()) }
    }
    var body: some View {
        // Le libellé donné ici n'est pas dessiné (le style montre la case), mais c'est lui que VoiceOver et la commande vocale lisent.
        let name = "\(prayer.key.name(s.lang)), \(NoorTime.clock(prayer.date, s.place.tz, s.lang))"
        Toggle(isOn: on, intent: PrayedIntent(prayer)) { Text(name) }.toggleStyle(Style(cell: cell))
            .accessibilityElement(children: .ignore).accessibilityLabel(name).accessibilityValue(on ? (s.fr ? "faite" : "done") : (s.fr ? "à cocher" : "not ticked")).accessibilityAddTraits(.isButton)
    }
}

/// Les cinq prières du jour, en colonnes. On touche une prière déjà commencée pour la cocher.
struct FiveColumns: View {
    let s: NoorSnapshot
    var tick = true
    var body: some View {
        HStack(spacing: 0) {
            ForEach(s.five, id: \.key.rawValue) { p in
                let due = p.date <= s.date
                if tick && due && !s.paused { PrayerTick(prayer: p, on: s.done(p), s: s) { cell(p, $0, due) } } else { cell(p, s.done(p), due).accessibilityElement(children: .combine) }
            }
        }
    }
    private func cell(_ p: NoorPrayer, _ on: Bool, _ due: Bool) -> some View {
        let next = p.date == s.next.date
        return VStack(spacing: 2) {
            Text(p.key.name(s.lang)).noor(11, .semibold).lineLimit(1).minimumScaleFactor(0.7)
            Text(NoorTime.short(p.date, s.place.tz, s.lang)).noor(13.5, .bold).monospacedDigit().lineLimit(1).minimumScaleFactor(0.7)
            if tick { mark(on, due).frame(height: 15) }
        }
        .foregroundStyle(next ? NoorTheme.gold : NoorTheme.cream).widgetAccentable(next).fixedSize(horizontal: false, vertical: true).frame(maxWidth: .infinity).contentShape(Rectangle())
    }
    @ViewBuilder private func mark(_ on: Bool, _ due: Bool) -> some View {
        if on {
            Image(systemName: "checkmark.circle.fill").font(.system(size: 15, weight: .bold)).symbolRenderingMode(.palette).foregroundStyle(NoorTheme.night, NoorTheme.gold)
        } else if due && !s.paused {
            Circle().strokeBorder(NoorTheme.cream.opacity(0.65), lineWidth: 1.6).frame(width: 14, height: 14)
        } else {
            Circle().fill(NoorTheme.cream.opacity(0.5)).frame(width: 4, height: 4)
        }
    }
}

/// Une ligne de lieu : nom, écart, prochaine prière, heure.
struct PlaceRow: View {
    let place: NoorPlace, me: NoorPlace, date: Date, state: NoorState
    var radius: CGFloat = 17
    var body: some View {
        let lang = state.lang, mine = place.id == me.id
        let next = NoorPrayers.upcoming(place, after: date, madhab: state.madhab).first
        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 0) {
                Text(mine ? place.city(lang) : place.title(lang)).noor(13.5, .bold).lineLimit(1).minimumScaleFactor(0.8)
                Text(mine ? (lang == "fr" ? "toi" : "you") : NoorTime.diffLabel(NoorTime.diff(place.tz, me.tz, date), lang)).noor(11).foregroundStyle(NoorTheme.cream.opacity(0.88)).lineLimit(1)
            }
            Spacer(minLength: 0)
            if let next {
                VStack(alignment: .trailing, spacing: 0) {
                    Text(next.key.name(lang)).noor(11)
                    Text(NoorTime.clock(next.date, place.tz, lang)).noor(11).monospacedDigit()
                }
                .lineLimit(1)
            }
            ClockText(tz: place.tz, date: date, lang: lang).widgetAccentable()
        }
        .padding(.horizontal, 12).frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(SkyView.band(place, date), in: RoundedRectangle(cornerRadius: radius, style: .continuous))
        .accessibilityElement(children: .combine)
    }
}

/// Texte d'un verset et sa référence.
struct VerseText: View {
    let v: NoorVerse, lang: String
    var size: CGFloat = 13
    var lines = 4
    var arabic = false
    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            if arabic {
                Text(v.ar).font(NoorTheme.arabic(size * 1.35)).lineLimit(3).minimumScaleFactor(0.6).multilineTextAlignment(.trailing).frame(maxWidth: .infinity, alignment: .trailing).environment(\.layoutDirection, .leftToRight)
            }
            Text(v.text(lang)).noor(size, .medium).multilineTextAlignment(.leading).lineLimit(lines).minimumScaleFactor(0.75)
            Text(v.reference).noor(size * 0.86, .semibold).foregroundStyle(NoorTheme.gold).lineLimit(1).widgetAccentable()
        }
        .accessibilityElement(children: .combine)
    }
}
