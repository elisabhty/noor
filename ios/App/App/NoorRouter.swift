import UIKit

/// Amène la page web au bon endroit, même si l'app vient d'être lancée par une notification, Siri ou une action rapide.
enum NoorRouter {
    static weak var plugin: NoorBridgePlugin?
    private static var pending: String?

    static func open(_ path: String) {
        let url = path.hasPrefix("noor://") ? path : "noor://\(path)"
        DispatchQueue.main.async {
            if let plugin { plugin.notifyListeners("open", data: ["url": url], retainUntilConsumed: true) } else { pending = url }
        }
    }
    static func attach(_ p: NoorBridgePlugin) { plugin = p; if let url = pending { pending = nil; open(url) } }
    /// Une prière vient d'être cochée depuis l'extérieur : la page relit.
    static func touched() { plugin?.notifyListeners("widget", data: [:]) }

    /// Actions rapides de l'icône.
    static func quickActions(_ s: NoorState) {
        let fr = s.lang == "fr"
        func item(_ path: String, _ title: String, _ icon: String) -> UIApplicationShortcutItem { UIApplicationShortcutItem(type: path, localizedTitle: title, localizedSubtitle: nil, icon: UIApplicationShortcutIcon(systemImageName: icon)) }
        UIApplication.shared.shortcutItems = [
            item("ask", fr ? "Demander à Noor" : "Ask Noor", "magnifyingglass"),
            item("world", fr ? "Mes lieux" : "My places", "globe.europe.africa.fill"),
            item("qibla", "Qibla", "location.north.line.fill"),
            item("dhikr", "Dhikr", "circle.dotted"),
        ]
    }
}
