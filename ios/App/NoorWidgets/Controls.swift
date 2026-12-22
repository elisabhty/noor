import AppIntents
import SwiftUI
import WidgetKit

// Centre de contrôle, bouton Action et bas de l'écran verrouillé (iOS 18).

@available(iOS 18.0, *)
struct PrayedControl: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "com.hormend.noor.control.prayed") {
            ControlWidgetButton(action: PrayedNowIntent()) { Label("I prayed", systemImage: "checkmark.circle") }
        }
        .displayName("I prayed").description("Tick the current prayer.")
    }
}

@available(iOS 18.0, *)
struct DhikrControl: ControlWidget {
    struct Provider: ControlValueProvider {
        var previewValue: Int { 0 }
        func currentValue() async throws -> Int { let s = NoorStore.state; return NoorStore.dhikr.on(NoorTime.day(Date(), NoorSnapshot.here(s).tz).key).count }
    }
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "com.hormend.noor.control.dhikr", provider: Provider()) { n in
            ControlWidgetButton(action: DhikrTapIntent()) { Label("Dhikr \(n)", systemImage: "circle.dotted") }
        }
        .displayName("Dhikr").description("Tap to count, without opening the app.")
    }
}

@available(iOS 18.0, *)
struct QiblaControl: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "com.hormend.noor.control.qibla") {
            ControlWidgetButton(action: OpenQiblaIntent()) { Label("Qibla", systemImage: "location.north.line.fill") }
        }
        .displayName("Qibla").description("Open the compass.")
    }
}
