import XCTest

// Sur le simulateur, comme une vraie personne : faire l'accueil, choisir une ville et celle d'un proche,
// puis poser de vrais widgets sur l'écran d'accueil et les photographier.
final class HomeScreenTests: XCTestCase {
    private let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    private let noor = XCUIApplication(bundleIdentifier: "com.hormend.noor")

    override func setUp() { continueAfterFailure = true }

    private func shot(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = name; a.lifetime = .keepAlways; add(a)
        print("CAPTURE \(name)")
    }
    @discardableResult private func tap(_ label: String, _ wait: TimeInterval = 8) -> Bool {
        let q = noor.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", label)).firstMatch
        guard q.waitForExistence(timeout: wait) else { print("ABSENT \(label)"); return false }
        q.tap(); usleep(600_000); return true
    }
    private func springTap(_ labels: [String], _ wait: TimeInterval = 5) -> Bool {
        let p = NSPredicate(format: "label IN %@", labels), q = home.descendants(matching: .any).matching(p).firstMatch
        guard q.waitForExistence(timeout: wait) else { print("ABSENT \(labels)"); return false }
        q.tap(); usleep(900_000); return true
    }

    func test1Onboarding() {
        noor.launch()
        XCTAssertTrue(noor.webViews.firstMatch.waitForExistence(timeout: 60), "la page web ne s'affiche pas")
        shot("01-accueil")
        guard tap("Commencer", 40) else { shot("01-echec"); print(noor.debugDescription.prefix(3000)); return XCTFail("accueil") }
        let name = noor.webViews.textFields.firstMatch
        if name.waitForExistence(timeout: 5) { name.tap(); name.typeText("Elisa\n") }
        tap("J’ai besoin de paix"); tap("Continuer"); tap("C’est récent"); tap("Continuer"); tap("Je déchiffre lentement"); tap("Continuer"); tap("Continuer"); tap("Mes heures de prière"); tap("Continuer")
        sleep(2); shot("02-ville")
        tap("Paris"); sleep(1); shot("03-ciel"); tap("Continuer")
        tap("Ajouter sa ville"); sleep(1)
        let search = noor.webViews.searchFields.firstMatch.exists ? noor.webViews.searchFields.firstMatch : noor.webViews.textFields.firstMatch
        if search.waitForExistence(timeout: 5) { search.tap(); search.typeText("Casablanca") }
        sleep(1); tap("Casablanca Maroc", 4) || tap("Casablanca", 3); tap("Maman"); shot("04-proche"); tap("Ajouter")
        sleep(1); tap("Continuer"); tap("Continuer"); tap("Créer mon parcours"); sleep(4); tap("Commencer mon parcours"); sleep(1); tap("Essayer gratuitement"); sleep(2)
        shot("05-aujourdhui")
        tap("Prières"); sleep(1); shot("06-prieres"); tap("Widgets"); sleep(1); shot("07-widgets"); tap("Accueil")
        sleep(1)
    }

    func test2Widgets() {
        XCUIDevice.shared.press(.home); sleep(2)
        XCUIDevice.shared.press(.home); sleep(1)
        shot("10-ecran")
        for (i, page) in [0, 1, 2, 3].enumerated() { add(page: page, step: i) }
        XCUIDevice.shared.press(.home); sleep(4); shot("20-ecran-widgets")
    }

    private func add(page: Int, step: Int) {
        // Appui long sur une zone vide, puis Modifier > Ajouter un widget.
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.72)).press(forDuration: 2.2); sleep(1)
        if step == 0 { shot("11-edition"); print("ARBRE1 \(home.debugDescription.prefix(6000))") }
        _ = springTap(["Modifier", "Edit"]); if step == 0 { shot("12-menu") }
        _ = springTap(["Ajouter un widget", "Add Widget"]); sleep(2); if step == 0 { shot("13-galerie") }
        let f = home.searchFields.firstMatch
        if f.waitForExistence(timeout: 6) { f.tap(); f.typeText("Noor"); sleep(2) }
        if step == 0 { shot("14-recherche"); print("ARBRE2 \(home.debugDescription.prefix(9000))") }
    }
}
