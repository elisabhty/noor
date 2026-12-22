import AppIntents
import SwiftUI

// Siri, Raccourcis, Spotlight et bouton Action. Chaque réponse se suffit : pas besoin d'ouvrir l'app.

private func say(_ s: String) -> IntentDialog { IntentDialog(stringLiteral: s) }
private func find(_ e: NoorPlaceEntity?, _ s: NoorState) -> NoorPlace? { e.flatMap { x in s.places.first { $0.id == x.id } } }

/// La carte montrée sous la réponse de Siri.
struct SkySnippet: View {
    let s: NoorSnapshot
    var title: String?
    var body: some View {
        VStack(spacing: 0) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 1) {
                    Text(title ?? s.city).noor(14, .semibold).foregroundStyle(NoorTheme.cream.opacity(0.9))
                    Text(s.next.key.name(s.lang)).noor(30, .bold)
                    Text("\(NoorTime.left(s.next.date.timeIntervalSince(s.date), s.lang)), \(s.nextLine)").noor(15)
                }
                Spacer()
                Lantern(height: 52, mood: s.night ? .sleepy : .happy)
            }
            .lineLimit(1).minimumScaleFactor(0.8).padding(18)
            SunArc(place: s.place, date: s.date, madhab: s.state.madhab).frame(height: 80)
            FiveColumns(s: s, tick: false).padding(.vertical, 12).background(NoorTheme.glass)
        }
        .foregroundStyle(NoorTheme.cream).background(SkyView(place: s.place, date: s.date, veil: 0)).clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous)).padding(8)
    }
}

struct NextPrayerIntent: AppIntent {
    static var title: LocalizedStringResource = "Next prayer"
    static var description = IntentDescription("Tells you the next prayer, where you are or where a loved one lives.")
    @Parameter(title: "Place") var place: NoorPlaceEntity?

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let state = NoorStore.state, there = find(place, state), s = NoorSnapshot(Date(), state: state, place: there)
        let left = NoorTime.left(s.next.date.timeIntervalSince(s.date), s.lang), name = s.next.key.name(s.lang)
        let whereTo = there.map { s.fr ? " chez \($0.title(s.lang))" : " for \($0.title(s.lang))" } ?? ""
        return .result(dialog: say(s.fr ? "\(name)\(whereTo) est dans \(left), \(s.nextLine)." : "\(name)\(whereTo) is in \(left), \(s.nextLine)."), view: SkySnippet(s: s, title: there?.title(s.lang)))
    }
}

struct TimeThereIntent: AppIntent {
    static var title: LocalizedStringResource = "Time for a loved one"
    static var description = IntentDescription("Tells you the time and next prayer in one of your places.")
    @Parameter(title: "Place") var place: NoorPlaceEntity

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let state = NoorStore.state, s = NoorSnapshot(Date(), state: state, place: find(place, state)), clock = NoorTime.clock(s.date, s.place.tz, s.lang)
        let diff = NoorTime.diff(s.place.tz, NoorSnapshot.here(state).tz, s.date), gap = diff == 0 ? "" : " (\(NoorTime.diffLabel(diff, s.lang)))"
        return .result(dialog: say(s.fr ? "Il est \(clock) chez \(place.title)\(gap). Prochaine prière là-bas : \(s.next.key.name("fr")) \(s.nextLine)." : "It’s \(clock) for \(place.title)\(gap). Next prayer there: \(s.next.key.name("en")) \(s.nextLine)."), view: SkySnippet(s: s, title: "\(place.title), \(clock)"))
    }
}

struct CallWindowIntent: AppIntent {
    static var title: LocalizedStringResource = "When to call"
    static var description = IntentDescription("Finds a time to call when no one is asleep or praying.")
    @Parameter(title: "Place") var place: NoorPlaceEntity

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let s = NoorStore.state, fr = s.lang == "fr", me = NoorSnapshot.here(s)
        guard let them = find(place, s), let w = NoorCall.best(me, them, from: Date(), madhab: s.madhab) else {
            return .result(dialog: say(fr ? "Je ne trouve pas de bon moment dans les prochaines heures." : "I can’t find a good time in the next few hours."))
        }
        let today = NoorTime.day(Date(), me.tz) == NoorTime.day(w.from, me.tz), day = today ? (fr ? "aujourd’hui" : "today") : (fr ? "demain" : "tomorrow")
        let a = NoorTime.clock(w.from, me.tz, s.lang), b = NoorTime.clock(w.to, me.tz, s.lang), t = NoorTime.clock(w.from, them.tz, s.lang)
        return .result(dialog: say(fr ? "Pour appeler \(place.title) : \(day), de \(a) à \(b). Il sera \(t) là-bas." : "To call \(place.title): \(day), from \(a) to \(b). It will be \(t) there."))
    }
}

struct VerseIntent: AppIntent {
    static var title: LocalizedStringResource = "A verse"
    static var description = IntentDescription("Reads a verse that fits the moment.")

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let s = NoorStore.state, place = NoorSnapshot.here(s), v = NoorVerses.pick(place, Date(), s, max: 260)?.verse
        let view = ZStack { SkyView(place: place, date: Date()); NoorTheme.glass.opacity(0.6); if let v { VerseText(v: v, lang: s.lang, size: 16, lines: 9, arabic: true).foregroundStyle(NoorTheme.cream).padding(20) } }
            .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous)).padding(8)
        return .result(dialog: say(v.map { "\($0.text(s.lang)) \($0.reference)" } ?? "Noor"), view: view)
    }
}

struct OpenDhikrIntent: AppIntent {
    static var title: LocalizedStringResource = "Dhikr"
    static var description = IntentDescription("Opens the dhikr counter.")
    static var openAppWhenRun: Bool = true
    @MainActor func perform() async throws -> some IntentResult { NoorHooks.open?("dhikr?seq=1"); return .result() }
}

struct AskNoorIntent: AppIntent {
    static var title: LocalizedStringResource = "Ask Noor"
    static var description = IntentDescription("A time, a city, or how you feel: Noor answers or finds a passage.")
    static var openAppWhenRun: Bool = true
    @Parameter(title: "Question", requestValueDialog: "What would you like to know?") var question: String
    @MainActor func perform() async throws -> some IntentResult {
        NoorHooks.open?("ask?q=\(question.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? "")")
        return .result()
    }
}

struct NoorShortcuts: AppShortcutsProvider {
    static var shortcutTileColor: ShortcutTileColor = .teal
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: NextPrayerIntent(), phrases: ["Next prayer in \(.applicationName)", "Next prayer with \(.applicationName)", "When is the next prayer in \(.applicationName)", "Next prayer for \(\.$place) in \(.applicationName)"], shortTitle: "Next prayer", systemImageName: "moon.stars.fill")
        AppShortcut(intent: PrayedNowIntent(), phrases: ["I prayed in \(.applicationName)", "Tick my prayer in \(.applicationName)"], shortTitle: "I prayed", systemImageName: "checkmark.circle.fill")
        AppShortcut(intent: CallWindowIntent(), phrases: ["When to call \(\.$place) with \(.applicationName)", "When to call with \(.applicationName)"], shortTitle: "When to call", systemImageName: "phone.fill")
        AppShortcut(intent: TimeThereIntent(), phrases: ["What time is it for \(\.$place) in \(.applicationName)", "Time for a loved one in \(.applicationName)"], shortTitle: "Time for a loved one", systemImageName: "globe.europe.africa.fill")
        AppShortcut(intent: VerseIntent(), phrases: ["A verse from \(.applicationName)", "Read me a verse with \(.applicationName)"], shortTitle: "A verse", systemImageName: "book.fill")
        AppShortcut(intent: AskNoorIntent(), phrases: ["Ask \(.applicationName)", "Ask \(.applicationName) a question"], shortTitle: "Ask Noor", systemImageName: "magnifyingglass")
        AppShortcut(intent: OpenDhikrIntent(), phrases: ["Dhikr in \(.applicationName)", "Count my dhikr in \(.applicationName)"], shortTitle: "Dhikr", systemImageName: "circle.dotted")
        AppShortcut(intent: OpenQiblaIntent(), phrases: ["Qibla in \(.applicationName)", "Where is the qibla with \(.applicationName)"], shortTitle: "Qibla", systemImageName: "location.north.line.fill")
    }
}
