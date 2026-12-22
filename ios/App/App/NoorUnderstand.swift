import Foundation
import FoundationModels

/// Avec Apple Intelligence, le modèle du téléphone range une phrase libre dans un des thèmes de Noor.
/// Il choisit un thème, il n'écrit rien : les versets affichés viennent toujours du Coran embarqué dans l'app.
enum NoorUnderstand {
    static var available: Bool {
        if #available(iOS 26.0, *) { return SystemLanguageModel.default.availability == .available }
        return false
    }

    static func topic(for text: String, among topics: [(id: String, name: String)]) async -> String? {
        guard #available(iOS 26.0, *), available, !topics.isEmpty else { return nil }
        do {
            let ids = topics.map(\.id) + ["none"]
            let schema = try GenerationSchema(root: DynamicGenerationSchema(name: "Topic", anyOf: ids), dependencies: [])
            let session = LanguageModelSession(instructions: "You sort what a person writes into one topic of a Quran app. Answer with the id of the closest topic, or \"none\" if nothing fits. Topics: " + topics.map { "\($0.id) = \($0.name)" }.joined(separator: "; "))
            let answer = try await session.respond(to: String(text.prefix(400)), schema: schema, options: GenerationOptions(sampling: .greedy))
            let id = try answer.content.value(String.self)
            return ids.contains(id) && id != "none" ? id : nil
        } catch { return nil }
    }
}
