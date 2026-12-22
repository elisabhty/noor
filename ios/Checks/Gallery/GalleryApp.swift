import CoreText
import SwiftUI
import WidgetKit

// Dessine chaque widget en image, avec le code et les fichiers des vrais widgets, pour des instants choisis.

@main
struct GalleryApp: App {
    init() {
        setbuf(stdout, nil)
        if let u = Bundle.main.url(forResource: "AmiriQuran", withExtension: "ttf") { CTFontManagerRegisterFontsForURL(u as CFURL, .process, nil) }
        // Dès le lancement, sans attendre de fenêtre : la machine de compilation n'a pas toujours d'écran.
        DispatchQueue.main.async { MainActor.assumeIsolated { Gallery.run() } }
    }
    var body: some Scene { WindowGroup { Text("Galerie") } }
}

@MainActor enum Gallery {
    static let folder = ProcessInfo.processInfo.environment["NOOR_GALERIE"].map { URL(fileURLWithPath: $0) } ?? URL.documentsDirectory.appending(path: "widgets")
    static let sizes: [(String, WidgetFamily, CGSize)] = [("s", .systemSmall, CGSize(width: 170, height: 170)), ("m", .systemMedium, CGSize(width: 364, height: 170)), ("l", .systemLarge, CGSize(width: 364, height: 382))]

    static func places(_ lang: String) -> [NoorPlace] {
        [NoorPlace(id: "par", fr: "Paris", en: "Paris", cc: "FR", lat: 48.8534, lng: 2.3488, tz: "Europe/Paris"),
         NoorPlace(id: "mam", fr: "Casablanca", en: "Casablanca", cc: "MA", lat: 33.5883, lng: -7.6114, tz: "Africa/Casablanca", label: lang == "fr" ? "Maman" : "Mum"),
         NoorPlace(id: "mtl", fr: "Montréal", en: "Montreal", cc: "CA", lat: 45.5088, lng: -73.5878, tz: "America/Toronto", label: "Yasmine"),
         NoorPlace(id: "mec", fr: "La Mecque", en: "Mecca", cc: "SA", lat: 21.4267, lng: 39.8261, tz: "Asia/Riyadh")]
    }
    static func state(_ lang: String = "fr") -> NoorState { var s = NoorState(); s.lang = lang; s.here = "par"; s.follow = false; s.places = places(lang); s.reason = "peace"; s.flags = ["track"]; return s }
    static func at(_ iso: String) -> Date { ISO8601DateFormatter().date(from: iso)! }

    static func save(_ name: String, _ size: CGSize, _ background: some View, _ content: some View, frozen: Bool = true) {
        let view = content.frame(width: size.width, height: size.height).background(background).clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous)).environment(\.colorScheme, .dark).environment(\.noorFrozen, frozen)
        let r = ImageRenderer(content: view); r.scale = 3
        guard let png = r.uiImage?.pngData() else { print("GALERIE échec \(name)"); return }
        try? png.write(to: folder.appending(path: "\(name).png"))
    }

    static func run() {
        print("GALERIE départ, \(NoorData.verses.count) versets, \(NoorData.methods.methods.count) méthodes")
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let marks = ["2026-12-22": ["fajr": 1.0, "dhuhr": 1.0]]
        // nom, instant, langue
        let scenes: [(String, String, String)] = [("aprem", "2026-12-22T15:20:00Z", "fr"), ("asr", "2026-12-22T13:44:00Z", "fr"), ("nuit", "2026-12-22T21:10:00Z", "fr"), ("aube", "2026-12-23T07:20:00Z", "fr"), ("calme", "2026-12-22T19:00:00Z", "fr"), ("vendredi", "2026-12-25T10:05:00Z", "fr"), ("ramadan", "2027-02-18T16:40:00Z", "fr"), ("ete", "2027-06-21T18:30:00Z", "en")]
        for (n, iso, lang) in scenes {
            let d = at(iso), s = state(lang), ctx = NoorContext(madhab: "shafi", flags: s.flags, marks: marks), here = s.places[0]
            for (k, f, size) in sizes {
                let e = MomentEntry(d, s, here, ctx)
                save("\(n)-noor-\(k)", size, SkyView(place: here, date: d), MomentView(e: e, family: f))
                let p = PrayersEntry(date: d, s: NoorSnapshot(d, state: s, place: here, context: ctx), me: here)
                save("\(n)-prieres-\(k)", size, SkyView(place: here, date: d), PrayersView(e: p, family: f))
                let l = PlacesEntry(date: d, state: s, me: here)
                save("\(n)-lieux-\(k)", size, NoorTheme.night, PlacesView(e: l, family: f))
                if k != "s" { save("\(n)-monde-\(k)", size, NoorTheme.hex(0x12464f), WorldView(e: l, family: f)) }
                let v = NoorVerses.pick(here, d, s, max: VerseProvider.room(f))
                save("\(n)-verset-\(k)", size, ZStack { SkyView(place: here, date: d); NoorTheme.glass.opacity(0.55) }, VerseView(e: VerseEntry(date: d, s: s, place: here, verse: v?.verse, why: v.map { NoorVerses.why($0.why, lang) } ?? ""), family: f))
            }
            save("\(n)-date-s", sizes[0].2, SkyView(place: here, date: d), CalendarView(e: CalendarEntry(date: d, s: s, place: here), family: .systemSmall))
            if #available(iOS 27.0, *) { save("\(n)-noor-page", CGSize(width: 364, height: 594), SkyView(place: here, date: d), MomentView(e: MomentEntry(d, s, here, ctx, max: MomentProvider.letters(.systemExtraLargePortrait)), family: .systemExtraLargePortrait)) }
        }
        // Tes lieux, quand il y en a peu.
        for n in 1...3 { var x = state(); x.places = Array(x.places.prefix(n)); save("lieux-\(n)-l", sizes[2].2, NoorTheme.night, PlacesView(e: PlacesEntry(date: at("2026-12-22T15:20:00Z"), state: x, me: x.places[0]), family: .systemLarge)) }
        // Les prières d'un proche, et le dhikr.
        let d = at("2026-12-22T15:20:00Z"), s = state(), mam = s.places[1], ctx = NoorContext(madhab: "shafi", flags: s.flags, marks: marks)
        for (k, f, size) in sizes { save("proche-prieres-\(k)", size, SkyView(place: mam, date: d), PrayersView(e: PrayersEntry(date: d, s: NoorSnapshot(d, state: s, place: mam, context: ctx), me: s.places[0]), family: f)) }
        var x = NoorDhikrState(); x.seq = true; x.idx = 1; x.count = 12
        // Le mot de la prière : pendant Asr (à entendre), une fois entendu, et entre deux prières.
        for lang in ["fr", "en"] {
            let st = state(lang), here = st.places[0], words = WordProvider.sample(lang) + [NoorWord(id: "mustaqim", ar: "مُسْتَقِيم", tr: lang == "fr" ? "moustaqîm" : "mustaqeem", mean: lang == "fr" ? "droit" : "straight", n: ["maghrib": 3, "asr": 4], pct: 26)]
            let dark = LinearGradient(colors: [NoorTheme.hex(0x17403c), NoorTheme.hex(0x0d2624)], startPoint: .topLeading, endPoint: .bottomTrailing)
            for (n, iso, count, last) in [("aentendre", "2026-12-22T15:20:00Z", 0, ""), ("entendu", "2026-12-22T15:20:00Z", 1, "2026-12-22:asr"), ("avant", "2026-12-22T09:00:00Z", 0, "")] {
                for (k, f, size) in sizes.prefix(2) { save("mot-\(n)-\(lang)-\(k)", size, dark, WordView(e: WordProvider.entry(at(iso), st, here, words: words, count: count, last: last), family: f)) }
            }
        }
        let green = LinearGradient(colors: [NoorTheme.hex(0x17403c), NoorTheme.hex(0x0d2624)], startPoint: .topLeading, endPoint: .bottomTrailing)
        for (k, f, size) in sizes.prefix(2) { save("dhikr-\(k)", size, green, DhikrView(e: DhikrEntry(date: d, d: x, lang: "fr"), family: f)) }
        // Les mêmes minutes, mais vivantes : contrôle du format affiché par iOS.
        for lang in ["fr", "en"] {
            let live = HStack(spacing: 24) { LeftText(until: Date().addingTimeInterval(4320), now: Date(), lang: lang); LeftText(until: Date().addingTimeInterval(1500), now: Date(), lang: lang); ClockText(tz: "Africa/Casablanca", date: Date(), lang: lang); ClockText(tz: "Asia/Riyadh", date: Date(), lang: lang) }.noor(20, .bold).noorRoot()
            save("vivant-\(lang)", CGSize(width: 460, height: 60), NoorTheme.night, live, frozen: false)
            let still = HStack(spacing: 24) { Text(NoorTime.left(4320, lang)); Text(NoorTime.left(1500, lang)); Text(NoorTime.clock(Date(), "Africa/Casablanca", lang)); Text(NoorTime.clock(Date(), "Asia/Riyadh", lang)) }.noor(20, .bold).noorRoot()
            save("attendu-\(lang)", CGSize(width: 460, height: 60), NoorTheme.night, still)
            if #available(iOS 18.0, *) {
                let r = TimeDataSource<Range<Date>>.dateRange(endingAt: Date().addingTimeInterval(4320))
                let l = Locale(identifier: lang == "fr" ? "fr_FR" : "en_US")
                let all = VStack(alignment: .leading) { Text(r, format: .components(style: .narrow, fields: [.hour, .minute])); Text(r, format: .components(style: .condensedAbbreviated, fields: [.hour, .minute])); Text(r, format: .components(style: .abbreviated, fields: [.hour, .minute])); Text(TimeDataSource<Date>.currentDate, format: .timer(countingDownIn: Date()..<Date().addingTimeInterval(4320), maxPrecision: .seconds(60))) }.environment(\.locale, l).noor(18, .bold).noorRoot()
                save("formats-\(lang)", CGSize(width: 240, height: 130), NoorTheme.night, all, frozen: false)
            }
        }
        // Dynamic Island et écran verrouillé.
        var before = NoorIsland.content(NoorSnapshot(d, state: s, place: s.places[0], context: ctx)); let shift = Date().timeIntervalSince(d)
        before.at += shift; before.from += shift
        save("activite-avant", CGSize(width: 370, height: 104), NoorTheme.night, ActivityCard(s: before, stale: false))
        save("ile-avant", CGSize(width: 371, height: 84), Color.black, ActivityMain(s: before, stale: false).padding(.horizontal, 20))
        save("activite-heure", CGSize(width: 370, height: 128), NoorTheme.night, ActivityCard(s: NoorIsland.content(NoorSnapshot(at("2026-12-22T15:57:30Z"), state: s, place: s.places[0], context: ctx)), stale: true))
        let count = (try? FileManager.default.contentsOfDirectory(atPath: folder.path).count) ?? 0
        try? "\(count)".write(to: folder.appending(path: "fini.txt"), atomically: true, encoding: .utf8)
        print("GALERIE \(count) images")
    }
}
