import XCTest

// Sur le simulateur, comme une vraie personne : faire l'accueil, choisir une ville et celle d'un proche, accepter un rappel,
// lancer la Dynamic Island, puis poser de vrais widgets sur l'écran d'accueil et les photographier.
final class HomeScreenTests: XCTestCase {
    private let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    private let noor = XCUIApplication(bundleIdentifier: "com.hormend.noor")
    private static let start = Date()

    override func setUp() { continueAfterFailure = true }

    private func say(_ s: String) { print("ETAPE \(Int(Date().timeIntervalSince(Self.start))) s : \(s)") }
    private func shot(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = name; a.lifetime = .keepAlways; add(a)
        say("CAPTURE \(name)")
    }
    /// Garde l'arbre d'accessibilité, pour comprendre un échec sans tout relancer.
    private func tree(_ name: String, _ app: XCUIApplication) {
        let a = XCTAttachment(string: app.debugDescription); a.name = name; a.lifetime = .keepAlways; add(a)
    }

    // MARK: L'app

    /// Touche un élément de la page, trouvé par le début de son libellé.
    @discardableResult private func tap(_ label: String, _ wait: TimeInterval = 10) -> Bool {
        let p = NSPredicate(format: "label BEGINSWITH %@", label), web = noor.webViews.firstMatch
        let button = web.buttons.matching(p).firstMatch
        let q = button.waitForExistence(timeout: wait) ? button : web.descendants(matching: .any).matching(p).firstMatch
        guard q.exists else { say("ABSENT \(label)"); return false }
        q.tap(); usleep(500_000); return true
    }
    private func allow() {
        for label in ["Autoriser", "Allow"] { let b = home.alerts.buttons[label]; if b.waitForExistence(timeout: 4) { shot("autorisation"); b.tap(); say("autorisé"); return } }
        say("ABSENT demande d'autorisation")
    }

    func test1Onboarding() {
        noor.launch(); say("lancée")
        XCTAssertTrue(noor.webViews.firstMatch.waitForExistence(timeout: 90), "la page web ne s'affiche pas")
        guard tap("Commencer", 60) else { shot("01-echec"); tree("arbre-app", noor); return XCTFail("l'accueil ne s'affiche pas") }
        let name = noor.webViews.textFields.firstMatch
        if name.waitForExistence(timeout: 8) { name.tap(); name.typeText("Elisa\n") }
        tap("J’ai besoin de paix"); tap("Continuer"); tap("C’est récent"); tap("Continuer"); tap("Je déchiffre lentement"); tap("Continuer")
        tap("Continuer"); tap("Mes heures de prière"); tap("Continuer")
        sleep(1); shot("02-ville")
        tap("Paris"); sleep(1); shot("03-ciel"); tap("Continuer")
        tap("Ajouter sa ville"); sleep(1)
        let fields = noor.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Chercher une ville"))
        if fields.firstMatch.waitForExistence(timeout: 6) { fields.firstMatch.tap(); fields.firstMatch.typeText("Casablanca") } else { say("ABSENT champ ville") }
        sleep(1); tap("Casablanca"); tap("Maman"); shot("04-proche"); tap("Ajouter"); sleep(1); tap("Continuer")
        shot("05-rappel"); tap("Activer"); allow(); tap("Continuer")
        tap("Créer mon parcours"); sleep(4); tap("Commencer mon parcours"); sleep(1); shot("06-essai"); tap("Essayer gratuitement"); sleep(2)
        shot("07-aujourdhui")
        if !noor.webViews.buttons["Prières"].exists { tree("arbre-app", noor) }
        tap("Prières"); sleep(1); shot("08-prieres")
        tap("Widgets"); sleep(1); shot("09-widgets")
        tap("Accueil"); sleep(1)
    }

    func test2Island() {
        noor.activate(); sleep(2)
        tap("Widgets"); sleep(1)
        let island = noor.webViews.switches["Dynamic Island"].firstMatch
        if island.waitForExistence(timeout: 5) { island.tap() } else { tap("Dynamic Island") }
        sleep(3); shot("10-ile-app")
        XCUIDevice.shared.press(.home); sleep(4); shot("11-ile")
        // Appui long sur la Dynamic Island : la version étendue.
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.03)).press(forDuration: 1.4); sleep(1); shot("12-ile-etendue")
        XCUIDevice.shared.press(.home); sleep(1)
    }

    // MARK: Les widgets

    private func spring(_ labels: [String], _ wait: TimeInterval = 6, contains: Bool = false) -> Bool {
        let p: NSPredicate = contains ? NSCompoundPredicate(orPredicateWithSubpredicates: labels.map { NSPredicate(format: "label CONTAINS[c] %@", $0) }) : NSPredicate(format: "label IN %@", labels)
        let button = home.buttons.matching(p).firstMatch
        let q = button.waitForExistence(timeout: wait) ? button : home.descendants(matching: .any).matching(p).firstMatch
        guard q.exists else { say("ABSENT \(labels)"); return false }
        if q.isHittable { q.tap() } else { q.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
        usleep(900_000); return true
    }
    private var editing: Bool { home.buttons.matching(NSPredicate(format: "label IN %@", ["Modifier", "Edit"])).firstMatch.exists }

    /// Ouvre la page de Noor dans la galerie de widgets.
    private func gallery(_ first: Bool) -> Bool {
        if !editing {
            for y in [0.62, 0.5, 0.74] {
                home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: y)).press(forDuration: 1.8); sleep(1)
                // Tombé sur une icône : son menu propose de modifier l'écran.
                if !editing { _ = spring(["Modifier l’écran d’accueil", "Modifier l'écran d'accueil", "Edit Home Screen"], 1.5) }
                if editing { break }
                home.coordinate(withNormalizedOffset: CGVector(dx: 0.02, dy: 0.5)).tap(); sleep(1)
            }
        }
        if first { shot("20-edition"); if !editing { tree("arbre-edition", home) } }
        guard spring(["Modifier", "Edit"]) else { return false }
        if first { shot("21-menu") }
        guard spring(["Ajouter un widget", "Add Widget"]) else { if first { tree("arbre-menu", home) }; return false }
        sleep(1)
        let f = home.searchFields.firstMatch
        guard f.waitForExistence(timeout: 10) else { shot("22-galerie"); tree("arbre-galerie", home); return false }
        f.tap(); f.typeText("Noor"); sleep(2)
        if first { shot("22-recherche"); tree("arbre-recherche", home) }
        let hit = home.descendants(matching: .any).matching(NSPredicate(format: "(label == 'Noor' OR label BEGINSWITH 'Noor,') AND elementType != %ld", Int(XCUIElement.ElementType.searchField.rawValue)))
        for i in (0..<min(hit.count, 12)).reversed() {
            let e = hit.element(boundBy: i)
            guard e.exists, e.isHittable, e.frame.minY > 120, e.elementType != .icon else { continue }
            e.tap(); sleep(1)
            if home.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'Ajouter le widget' OR label CONTAINS[c] 'Add Widget'")).firstMatch.waitForExistence(timeout: 4) { return true }
        }
        shot("23-echec"); tree("arbre-app-galerie", home); return false
    }
    private func page(_ n: Int) {
        for _ in 0..<n { home.coordinate(withNormalizedOffset: CGVector(dx: 0.86, dy: 0.5)).press(forDuration: 0.02, thenDragTo: home.coordinate(withNormalizedOffset: CGVector(dx: 0.1, dy: 0.5)), withVelocity: .fast, thenHoldForDuration: 0); usleep(700_000) }
    }

    func test3Widgets() {
        XCUIDevice.shared.press(.home); sleep(1); XCUIDevice.shared.press(.home); sleep(2)
        home.swipeLeft(); sleep(1); shot("19-ecran")
        // Une première visite de la galerie, page par page, telle qu'une personne la voit.
        guard gallery(true) else { return XCTFail("la galerie de widgets ne s'ouvre pas") }
        for i in 0..<20 { shot(String(format: "galerie-%02d", i)); page(1) }
        XCUIDevice.shared.press(.home); sleep(1)
        // Ordre de la galerie : Noor P M G (et pleine page), Les cinq prières P M G, Tes lieux P M G, Le monde M G, Verset P M G, Dhikr P M, Date P.
        for (i, n) in [1, 8, 5, 10].enumerated() {
            if i == 0 { home.swipeLeft(); sleep(1) }
            guard gallery(false) else { break }
            page(n); guard spring(["Ajouter le widget", "Add Widget"], 5, contains: true) else { break }
            sleep(2); shot("3\(i)-pose")
        }
        XCUIDevice.shared.press(.home); sleep(3); shot("40-page-a"); home.swipeLeft(); sleep(3); shot("41-page-b"); home.swipeLeft(); sleep(3); shot("42-page-c")
        // Une minute plus tard : les horloges ont avancé, chacune dans son fuseau.
        sleep(65); shot("43-une-minute-apres"); home.swipeRight(); sleep(2); shot("44-une-minute-apres-b")
    }
}
