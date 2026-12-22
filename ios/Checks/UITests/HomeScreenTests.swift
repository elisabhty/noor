import XCTest

// Sur le simulateur, comme une vraie personne : faire l'accueil, choisir une ville et celle d'un proche, accepter un rappel,
// lancer la Dynamic Island, puis poser de vrais widgets sur l'écran d'accueil et les photographier.
final class HomeScreenTests: XCTestCase {
    private let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    private let noor = XCUIApplication(bundleIdentifier: "com.hormend.noor")
    private static let start = Date()
    /// Les boutons de l'app introuvables : un essai où il en manque un n'est pas réussi.
    private var missing: [String] = []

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

    /// Touche un élément de la page, trouvé par le début de son libellé. S'il y en a plusieurs, celui qu'on peut vraiment toucher.
    @discardableResult private func tap(_ label: String, _ wait: TimeInterval = 10) -> Bool {
        let p = NSPredicate(format: "label BEGINSWITH %@", label), web = noor.webViews.firstMatch, end = Date().addingTimeInterval(wait)
        repeat {
            for q in [web.buttons.matching(p), web.descendants(matching: .any).matching(p)] {
                for i in (0..<min(q.count, 4)).reversed() where q.element(boundBy: i).isHittable { q.element(boundBy: i).tap(); usleep(500_000); return true }
            }
            // Il est là mais plus bas : on fait défiler, comme avec le doigt.
            if web.buttons.matching(p).firstMatch.exists { web.swipeUp(); usleep(600_000) } else { usleep(400_000) }
        } while Date() < end
        say("ABSENT \(label)"); missing.append(label); return false
    }
    /// Une ville où l'on est en début d'après-midi au moment de l'essai : Dhuhr est commencé, le widget du mot a son bouton.
    private var city: String {
        let utc = Double(Calendar(identifier: .gregorian).dateComponents(in: TimeZone(secondsFromGMT: 0)!, from: Date()).hour ?? 12)
        let all: [(String, Double)] = [("Paris", 1), ("Dubaï", 4), ("Jakarta", 7), ("Tokyo", 9), ("Nouméa", 11), ("Auckland", 13), ("Honolulu", -10), ("Los Angeles", -8), ("New York", -5), ("Dakar", 0)]
        return all.min { a, b in gap(utc + a.1) < gap(utc + b.1) }!.0
    }
    private func gap(_ h: Double) -> Double { let d = abs((h + 24).truncatingRemainder(dividingBy: 24) - 13); return min(d, 24 - d) }
    private func search(_ text: String) {
        let f = noor.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Chercher une ville")).firstMatch
        if f.waitForExistence(timeout: 6) { f.tap(); f.typeText(text); sleep(1) } else { say("ABSENT champ ville"); missing.append("champ ville") }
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
        tap("J’ai besoin de paix"); tap("Continuer"); tap("Je prie de temps en temps"); tap("Continuer"); tap("Je déchiffre lentement"); tap("Continuer")
        tap("Continuer"); tap("Mes heures de prière"); tap("Continuer")
        sleep(1); shot("02-ville")
        let here = city; say("ville \(here)"); if here != "Paris" { search(here) }; tap(here); sleep(1); shot("03-ciel"); tap("Continuer")
        tap("Ajouter sa ville"); sleep(1)
        search("Casablanca")
        // La première ville proposée, comme le ferait une personne : au Maroc.
        sleep(1); let maroc = noor.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Casablanca' AND label CONTAINS 'Maroc'")).firstMatch
        if maroc.waitForExistence(timeout: 6) { maroc.tap(); usleep(500_000) } else { say("ABSENT Casablanca, Maroc") }
        tap("Maman"); shot("04-proche"); tap("Ajouter"); sleep(1); tap("Continuer")
        shot("05-rappel"); tap("Activer"); allow(); tap("Continuer")
        tap("Créer mon parcours"); sleep(4); tap("Commencer mon parcours"); sleep(1); shot("06-essai"); tap("Essayer gratuitement"); sleep(2)
        shot("07-aujourdhui")
        if !noor.webViews.buttons["Prières"].exists { tree("arbre-app", noor) }
        tap("Prières"); sleep(1); shot("08-prieres")
        // L'espace Apprendre : quelques étapes de la prière guidée, puis le mot du moment.
        tap("Apprendre"); sleep(1); shot("09-apprendre")
        tap("Prier avec Noor"); sleep(1); tap("Commencer"); sleep(1); shot("09-priere-1"); for _ in 0..<5 { tap("Suivant") }; shot("09-priere-2"); tap("Arrêter"); sleep(1)
        tap("La voix des miens"); sleep(1); tap("Enregistrer"); allow(); sleep(3); shot("09-voix"); tap("Terminer"); sleep(1); shot("09-voix-fin"); tap("Fermer"); sleep(1)
        tap("Accueil"); sleep(1); tap("Tes widgets"); sleep(1); shot("09-widgets"); tap("Fermer"); sleep(1)
        XCTAssertEqual(missing, [], "des boutons de l'app sont introuvables")
    }

    func test2Island() {
        noor.activate(); sleep(2)
        tap("Tes widgets"); sleep(1)
        let island = noor.webViews.switches["Dynamic Island"].firstMatch
        if island.waitForExistence(timeout: 5) { island.tap() } else { tap("Dynamic Island") }
        sleep(3); shot("10-ile-app")
        XCUIDevice.shared.press(.home); sleep(4); shot("11-ile")
        // Appui long sur la Dynamic Island : la version étendue.
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.03)).press(forDuration: 1.2); usleep(1_500_000); shot("12-ile-etendue"); sleep(1); shot("13-ile-etendue")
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
        let add = home.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'Ajouter le widget' OR label CONTAINS[c] 'Add Widget'")).firstMatch
        // La ligne « Noor » de la galerie : dans la liste, ou par la recherche si elle n'y est pas encore.
        let row = home.cells.matching(NSPredicate(format: "label == 'Noor' OR label BEGINSWITH 'Noor,'")).firstMatch
        if !row.waitForExistence(timeout: 6) || !row.isHittable {
            let f = home.searchFields.matching(NSPredicate(format: "label CONTAINS[c] 'widget' OR placeholderValue CONTAINS[c] 'widget'")).firstMatch
            if f.waitForExistence(timeout: 6) { f.tap(); _ = home.keyboards.firstMatch.waitForExistence(timeout: 6); sleep(1); home.typeText("Noor"); sleep(2) }
        }
        if first { shot("22-recherche") }
        if row.waitForExistence(timeout: 6) { row.tap(); if add.waitForExistence(timeout: 8) { return true } }
        shot("23-echec"); tree("arbre-galerie", home); return false
    }
    private func page(_ n: Int) {
        for _ in 0..<n { home.coordinate(withNormalizedOffset: CGVector(dx: 0.86, dy: 0.5)).press(forDuration: 0.02, thenDragTo: home.coordinate(withNormalizedOffset: CGVector(dx: 0.1, dy: 0.5)), withVelocity: .fast, thenHoldForDuration: 0); usleep(700_000) }
    }

    func test3Widgets() {
        XCUIDevice.shared.press(.home); sleep(1); XCUIDevice.shared.press(.home); sleep(2)
        home.swipeLeft(); sleep(1); shot("19-ecran")
        // Ordre de la galerie : Noor P M G, Les cinq prières P M G, Le mot P M, Tes lieux P M G, Le monde M G, Verset P M G, Dhikr P M, Date P.
        let all = [("noor-m", 1), ("mot-m", 7), ("prieres-m", 4), ("dhikr-p", 16), ("date-p", 18), ("lieux-m", 9), ("monde-m", 11), ("lieux-g", 10), ("prieres-g", 5)]
        // NOOR_COURT : seulement ceux qu'on touche ensuite.
        // L'ordre compte : trois widgets tiennent sur le premier écran.
        let wanted = ProcessInfo.processInfo.environment["NOOR_COURT"] == nil ? all : [all[3], all[2], all[1]]
        for (i, (name, n)) in wanted.enumerated() {
            guard gallery(i == 0) else { say("ABSENT galerie pour \(name)"); if i == 0 { return XCTFail("la galerie de widgets ne s'ouvre pas") }; continue }
            page(n); shot("30-galerie-\(name)"); if spring(["Ajouter le widget", "Add Widget"], 5, contains: true) { say("posé \(name)") }
            sleep(1)
        }
        XCUIDevice.shared.press(.home); sleep(2); XCUIDevice.shared.press(.home); sleep(2)
        for i in 0..<6 { shot("40-page-\(i)"); home.swipeLeft(); sleep(2) }
        XCUIDevice.shared.press(.home); sleep(1); XCUIDevice.shared.press(.home); sleep(2)
        // Une à deux minutes plus tard : les horloges et les durées ont avancé, chacune dans son fuseau.
        sleep(60); for i in 0..<6 { shot("50-plus-tard-\(i)"); home.swipeLeft(); sleep(2) }
    }

    /// Cocher et compter depuis l'écran d'accueil, sans ouvrir l'app, puis vérifier que l'app le sait.
    func test4Interact() {
        XCUIDevice.shared.press(.home); sleep(1); XCUIDevice.shared.press(.home); sleep(2)
        var prayed = false, counted = false, heard = false
        func find(_ text: String) -> XCUIElement? {
            let q = home.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", text))
            return (0..<min(q.count, 8)).map { q.element(boundBy: $0) }.reversed().first { $0.isHittable }
        }
        tree("arbre-widgets", home); shot("60-avant")
        // L'écran d'accueil rouvre la dernière page vue : les autres sont à gauche.
        for i in 0..<5 {
            if !prayed, let p = find("Dhuhr") { p.tap(); usleep(700_000); shot("60-coche-\(i)-aussitot"); sleep(15); shot("60-coche-\(i)-apres"); prayed = true }
            if !counted, let d = find("Subhan") { for _ in 0..<3 { d.tap(); sleep(2) }; shot("61-dhikr-\(i)-aussitot"); sleep(12); shot("61-dhikr-\(i)-apres"); counted = true }
            if !heard, let w = find("J’ai entendu") { w.tap(); sleep(1); shot("61-mot-\(i)-aussitot"); sleep(12); shot("61-mot-\(i)-apres"); heard = true }
            if prayed && counted && heard { break }
            home.swipeRight(); sleep(2)
        }
        say("coché \(prayed), compté \(counted), mot entendu \(heard)")
        noor.activate(); sleep(3); tap("Prières"); sleep(1); shot("62-app-prieres"); tap("Dhikr"); sleep(1); shot("63-app-dhikr"); tap("Apprendre"); sleep(1); shot("64-app-mot")
    }

    /// Les phrases de Siri apparaissent dans l'app Raccourcis.
    func test5Shortcuts() {
        let app = XCUIApplication(bundleIdentifier: "com.apple.shortcuts"); app.launch(); sleep(6); shot("70-raccourcis")
        for label in ["Continuer", "Continue"] { let b = app.buttons[label]; if b.exists { b.tap(); sleep(2) } }
        for label in ["Raccourcis d’app", "App Shortcuts", "Raccourcis"] { let b = app.buttons[label]; if b.exists && b.isHittable { b.tap(); sleep(1) } }
        for _ in 0..<5 { if app.staticTexts["Noor"].exists { break }; app.swipeUp(); sleep(1) }
        shot("71-raccourcis"); say("Raccourcis : Noor \(app.staticTexts["Noor"].exists ? "présent" : "absent")"); if !app.staticTexts["Noor"].exists { tree("arbre-raccourcis", app) }
    }
}
