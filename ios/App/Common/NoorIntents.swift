import AppIntents
import Foundation
import WidgetKit

/// Noms des widgets : l'app s'en sert pour ne rafraîchir que ceux qui changent.
enum NoorKind {
    static let moment = "NoorMoment", prayers = "NoorPrayers", places = "NoorPlaces", world = "NoorWorld"
    static let verse = "NoorVerse", dhikr = "NoorDhikr", calendar = "NoorCalendar", word = "NoorWord"
}

/// L'app branche ici ce que seul son processus peut faire : retirer un rappel, avancer la Dynamic Island, prévenir la page.
enum NoorHooks {
    static var prayed: ((NoorPrayer, Bool) async -> Void)?
    static var open: ((String) -> Void)?
}

/// « J'ai prié », depuis un widget, l'écran verrouillé ou la Dynamic Island.
/// `LiveActivityIntent` : iOS l'exécute dans l'app, qui peut alors retirer le rappel devenu inutile.
struct PrayedIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Tick a prayer"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Day") var day: String
    @Parameter(title: "Prayer") var prayer: String

    init() {}
    init(_ p: NoorPrayer) { day = p.day.key; prayer = p.key.rawValue }

    func perform() async throws -> some IntentResult {
        guard let k = NoorKey(rawValue: prayer), let d = NoorDay(key: day) else { return .result() }
        let p = NoorPrayer(key: k, date: Date(), day: d)
        NoorStore.toggleMark(p)
        // Les widgets d'abord : les rappels et la Dynamic Island peuvent attendre une seconde.
        NoorIntentSupport.redraw()
        await NoorHooks.prayed?(p, NoorStore.marks[d.key]?[k.rawValue] != nil)
        return .result()
    }
}

/// Coche la prière en cours : Siri, Centre de contrôle, bouton Action.
struct PrayedNowIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "I prayed"
    static var description = IntentDescription("Ticks the current prayer in Noor.")

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let s = NoorSnapshot(Date()), p = s.current ?? s.previous, name = p.key.name(s.lang)
        if s.done(p) { return .result(dialog: IntentDialog(stringLiteral: s.fr ? "\(name) est déjà cochée." : "\(name) is already ticked.")) }
        NoorStore.toggleMark(p)
        NoorIntentSupport.redraw()
        await NoorHooks.prayed?(p, true)
        return .result(dialog: IntentDialog(stringLiteral: s.fr ? "C’est noté pour \(name). Qu’Allah accepte." : "\(name) is ticked. May Allah accept."))
    }
}

/// Ouvre la boussole.
struct OpenQiblaIntent: AppIntent {
    static var title: LocalizedStringResource = "Qibla"
    static var description = IntentDescription("Opens the compass in Noor.")
    static var openAppWhenRun: Bool = true
    @MainActor func perform() async throws -> some IntentResult { NoorHooks.open?("qibla"); return .result() }
}

/// +1 sur le compteur de dhikr, sans ouvrir l'app.
struct DhikrTapIntent: AppIntent {
    static var title: LocalizedStringResource = "Count a dhikr"
    static var isDiscoverable: Bool = false

    func perform() async throws -> some IntentResult {
        NoorIntentSupport.countDhikr()
        return .result()
    }
}

enum NoorIntentSupport {
    /// Les seuls widgets qui montrent les prières cochées.
    static func redraw() { for k in [NoorKind.prayers, NoorKind.moment] { WidgetCenter.shared.reloadTimelines(ofKind: k) } }
    @discardableResult static func countDhikr() -> NoorDhikrState {
        let s = NoorStore.state, place = NoorSnapshot.here(s), now = Date(), today = NoorTime.day(now, place.tz).key
        let was = NoorStore.dhikr.on(today), next = NoorStore.dhikr.plusOne(today)
        NoorStore.dhikr = next
        if next.finished && !was.finished, let p = NoorPrayers.previous(place, before: now, madhab: s.madhab) {
            var done = NoorStore.done; done["tasbih"] = "\(p.day.key):\(p.key.rawValue)"; NoorStore.done = done
        }
        NoorStore.touched()
        WidgetCenter.shared.reloadTimelines(ofKind: NoorKind.dhikr)
        if next.finished { WidgetCenter.shared.reloadTimelines(ofKind: NoorKind.moment) }
        return next
    }
}

// MARK: - Les lieux, pour régler un widget ou parler à Siri

struct NoorPlaceEntity: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Place"
    static var defaultQuery = NoorPlaceQuery()

    let id: String
    let title: String
    let city: String

    init(_ p: NoorPlace, _ lang: String) { id = p.id; title = p.title(lang); city = p.city(lang) }

    var displayRepresentation: DisplayRepresentation {
        title == city ? DisplayRepresentation(title: "\(title)") : DisplayRepresentation(title: "\(title)", subtitle: "\(city)")
    }
}

struct NoorPlaceQuery: EntityStringQuery {
    private var all: [NoorPlaceEntity] { let s = NoorStore.state; return s.places.map { NoorPlaceEntity($0, s.lang) } }

    func entities(for identifiers: [String]) async throws -> [NoorPlaceEntity] { all.filter { identifiers.contains($0.id) } }
    func suggestedEntities() async throws -> [NoorPlaceEntity] { all }
    func entities(matching string: String) async throws -> [NoorPlaceEntity] {
        let q = string.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil)
        return all.filter { "\($0.title) \($0.city)".folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil).contains(q) }
    }
}

struct PlaceConfiguration: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Place"
    static var description = IntentDescription("The place this widget follows.")
    @Parameter(title: "Place", description: "Leave empty to follow you, even when you travel.") var place: NoorPlaceEntity?
}

enum VerseTheme: String, AppEnum {
    case auto, peace, hope, patience, gratitude, trust, forgiveness, prayer, closeness, guidance, kindness, effort, family, time

    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Theme"
    static var caseDisplayRepresentations: [VerseTheme: DisplayRepresentation] = [
        .auto: "Fits the moment", .peace: "Peace", .hope: "Hope", .patience: "Patience", .gratitude: "Gratitude", .trust: "Trust",
        .forgiveness: "Forgiveness", .prayer: "Prayer", .closeness: "Closeness to Allah", .guidance: "Guidance", .kindness: "Kindness",
        .effort: "Effort", .family: "Family", .time: "Time",
    ]
}

struct VerseConfiguration: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Verse"
    static var description = IntentDescription("The theme of the verses shown.")
    @Parameter(title: "Theme", default: .auto) var theme: VerseTheme
}
