import SwiftUI
import WidgetKit

@main
struct NoorWidgetsBundle: WidgetBundle {
    var body: some Widget {
        MomentWidget()
        PrayersWidget()
        WordWidget()
        PlacesWidget()
        WorldWidget()
        VerseWidget()
        DhikrWidget()
        CalendarWidget()
        NoorLiveActivity()
        controls
    }
    @WidgetBundleBuilder private var controls: some Widget {
        if #available(iOS 18.0, *) {
            PrayedControl()
            DhikrControl()
            QiblaControl()
        }
    }
}
