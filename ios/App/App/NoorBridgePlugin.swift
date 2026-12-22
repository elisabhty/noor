import Capacitor
import CoreLocation
import Foundation
import UIKit
import UserNotifications
import WidgetKit

/// Pont entre la page web et iOS : données des widgets, Dynamic Island, rappels, réveil, boussole, compréhension d'une phrase.
@objc(NoorBridgePlugin)
public class NoorBridgePlugin: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate {
    public let identifier = "NoorBridgePlugin"
    public let jsName = "NoorBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        "setItems", "getItems", "startIsland", "stopIsland", "planReminders", "remindAt", "capabilities", "openSettings", "understand", "startHeading", "stopHeading", "keepAwake", "startSujud", "stopSujud",
    ].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    private lazy var compass = CLLocationManager()

    override public func load() { NoorRouter.attach(self) }

    // MARK: Données partagées

    @objc func setItems(_ call: CAPPluginCall) {
        let d = NoorStore.defaults
        var changed = Set<String>()
        for (key, value) in call.getObject("items") ?? [:] {
            guard let text = value as? String, d.string(forKey: key) != text else { continue }
            d.set(text, forKey: key); changed.insert(key)
        }
        // iOS compte les rechargements : on ne touche qu'aux widgets concernés.
        if changed.contains("noor.v2") {
            WidgetCenter.shared.reloadAllTimelines()
            NoorShortcuts.updateAppShortcutParameters()
            DispatchQueue.main.async { NoorRouter.quickActions(NoorStore.state) }
        } else {
            if changed.contains("marks") || changed.contains("done") { for k in [NoorKind.moment, NoorKind.prayers] { WidgetCenter.shared.reloadTimelines(ofKind: k) } }
            if changed.contains("words") || changed.contains("wordLast") { WidgetCenter.shared.reloadTimelines(ofKind: NoorKind.word) }
            if changed.contains("dhikr") { WidgetCenter.shared.reloadTimelines(ofKind: NoorKind.dhikr) }
        }
        if #available(iOS 18.0, *), changed.contains("dhikr") { ControlCenter.shared.reloadControls(ofKind: "com.hormend.noor.control.dhikr") }
        call.resolve()
    }

    @objc func getItems(_ call: CAPPluginCall) {
        var out = JSObject()
        for key in call.getArray("keys", String.self) ?? [] { out[key] = NoorStore.string(key) }
        call.resolve(["items": out])
    }

    // MARK: Dynamic Island, rappels, réveil

    @objc func startIsland(_ call: CAPPluginCall) { Task { let ok = await NoorIsland.refresh(start: true); call.resolve(["ok": ok]) } }
    @objc func stopIsland(_ call: CAPPluginCall) { Task { await NoorIsland.stop(); call.resolve() } }

    @objc func planReminders(_ call: CAPPluginCall) {
        let ask = call.getBool("ask") ?? false
        Task {
            let alarm = await NoorAlarms.plan(ask: ask), r = await NoorPlanner.shared.plan(ask: ask)
            call.resolve(["ok": r.ok, "count": r.count, "alarm": alarm])
        }
    }

    @objc func remindAt(_ call: CAPPluginCall) {
        guard let at = call.getDouble("at"), let title = call.getString("title") else { call.reject("at et title sont requis"); return }
        let body = call.getString("body") ?? "", url = call.getString("url") ?? "today"
        Task { let ok = await NoorPlanner.shared.once(at: Date(timeIntervalSince1970: at), title: title, body: body, url: url); call.resolve(["ok": ok]) }
    }

    /// `denied` : la personne a refusé les notifications ; l'app le dit et propose les Réglages, au lieu de promettre des rappels muets.
    @objc func capabilities(_ call: CAPPluginCall) {
        Task {
            let status = await UNUserNotificationCenter.current().notificationSettings().authorizationStatus
            call.resolve(["alarm": NoorAlarms.supported, "understand": NoorUnderstand.available, "denied": status == .denied])
        }
    }
    @objc func openSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async { if let u = URL(string: UIApplication.openNotificationSettingsURLString) { UIApplication.shared.open(u) }; call.resolve() }
    }

    @objc func understand(_ call: CAPPluginCall) {
        let text = call.getString("text") ?? ""
        let topics: [(id: String, name: String)] = (call.getArray("topics") ?? []).compactMap { x in
            guard let o = x as? JSObject, let id = o["id"] as? String, let name = o["name"] as? String else { return nil }
            return (id, name)
        }
        Task { let t = await NoorUnderstand.topic(for: text, among: topics); call.resolve(t.map { ["topic": $0] } ?? [:]) }
    }

    // MARK: Prière guidée

    @objc func keepAwake(_ call: CAPPluginCall) { let on = call.getBool("on") ?? false; DispatchQueue.main.async { UIApplication.shared.isIdleTimerDisabled = on; call.resolve() } }

    /// Compteur de prosternations. L'iPhone est posé à plat devant soi : son capteur de proximité sent le visage s'approcher.
    /// iOS éteint l'écran tant qu'on est près, et le rallume quand on se relève.
    @objc func startSujud(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let d = UIDevice.current
            d.isProximityMonitoringEnabled = true
            // Sur un appareil sans capteur, le réglage reste à faux.
            guard d.isProximityMonitoringEnabled else { call.resolve(["ok": false]); return }
            NotificationCenter.default.removeObserver(self, name: UIDevice.proximityStateDidChangeNotification, object: nil)
            NotificationCenter.default.addObserver(self, selector: #selector(self.near), name: UIDevice.proximityStateDidChangeNotification, object: nil)
            call.resolve(["ok": true])
        }
    }
    @objc func stopSujud(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            NotificationCenter.default.removeObserver(self, name: UIDevice.proximityStateDidChangeNotification, object: nil)
            UIDevice.current.isProximityMonitoringEnabled = false; call.resolve()
        }
    }
    /// On compte quand la personne se relève : une prosternation finie, une seule fois.
    @objc private func near() { if !UIDevice.current.proximityState { notifyListeners("sujud", data: [:]) } }

    // MARK: Boussole

    @objc func startHeading(_ call: CAPPluginCall) {
        guard CLLocationManager.headingAvailable() else { call.reject("Pas de boussole"); return }
        DispatchQueue.main.async {
            self.compass.delegate = self
            self.compass.headingFilter = 1
            // Le nord géographique demande une position approximative ; sans elle, iOS donne le nord magnétique.
            if self.compass.authorizationStatus == .notDetermined { self.compass.requestWhenInUseAuthorization() }
            self.compass.desiredAccuracy = kCLLocationAccuracyThreeKilometers
            self.compass.startUpdatingLocation(); self.compass.startUpdatingHeading()
            call.resolve()
        }
    }
    @objc func stopHeading(_ call: CAPPluginCall) { DispatchQueue.main.async { self.compass.stopUpdatingHeading(); self.compass.stopUpdatingLocation(); call.resolve() } }

    public func locationManager(_ manager: CLLocationManager, didUpdateHeading h: CLHeading) {
        guard h.headingAccuracy >= 0 else { return }
        notifyListeners("heading", data: ["deg": h.trueHeading >= 0 ? h.trueHeading : h.magneticHeading, "accuracy": h.headingAccuracy])
    }
    public func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {}
    public func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {}
}
