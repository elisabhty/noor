import Foundation

/// Un mot de la prière à écouter. L'app calcule la liste (src/lib/salah.js) ; le widget avance d'un cran à chaque « entendu ».
struct NoorWord: Codable, Hashable {
    var id: String
    var ar: String, tr: String, mean: String
    /// Combien de fois ce mot est dit dans chaque prière.
    var n: [String: Int]
    /// La part des cinq prières déjà comprise, en pour cent, quand ce mot arrive.
    var pct: Int
}

/// Ce que le widget montre à un instant donné.
struct NoorWordNow {
    let word: NoorWord, prayer: NoorPrayer
    /// C'est l'heure de cette prière, et le mot n'a pas encore été entendu : le bouton est là.
    let open: Bool
    /// Le mot précédent vient d'être entendu.
    let heard: Bool
    /// Noor est en pause : on garde le mot, sans parler de la prochaine prière.
    let rest: Bool

    init?(_ s: NoorSnapshot, words: [NoorWord], count: Int, last: String) {
        guard !words.isEmpty else { return nil }
        let slot = s.current.map(NoorWordNow.slot), done = slot != nil && slot == last
        word = words[min(count, words.count - 1)]
        prayer = done ? s.next : s.current ?? s.next
        rest = s.paused
        open = !done && s.current != nil && !s.paused
        heard = done
    }
    static func slot(_ p: NoorPrayer) -> String { "\(p.day.key):\(p.key.rawValue)" }
}

extension NoorStore {
    struct Heard: Codable, Hashable { var id: String, key: String, at: Double }
    static var words: [NoorWord] { string("words").data(using: .utf8).flatMap { try? JSONDecoder().decode([NoorWord].self, from: $0) } ?? [] }
    /// Les mots entendus depuis le widget, que l'app relira à sa prochaine ouverture.
    static var heard: [Heard] { string("wordHeard").data(using: .utf8).flatMap { try? JSONDecoder().decode([Heard].self, from: $0) } ?? [] }
    /// La dernière prière pour laquelle on a répondu, dans l'app ou dans le widget.
    static var wordLast: String { string("wordLast") }

    static func hear(_ id: String, _ slot: String, now: Date = Date()) {
        guard slot != wordLast, let key = slot.split(separator: ":").last else { return }
        let all = heard + [Heard(id: id, key: String(key), at: now.timeIntervalSince1970.rounded(.down))]
        guard let d = try? JSONEncoder().encode(all), let s = String(data: d, encoding: .utf8) else { return }
        defaults.set(s, forKey: "wordHeard"); defaults.set(slot, forKey: "wordLast"); touched()
    }
}
