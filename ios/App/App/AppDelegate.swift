import BackgroundTasks
import Capacitor
import UIKit
import UserNotifications

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    static let refreshTask = "com.hormend.noor.refresh"

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        UNUserNotificationCenter.current().delegate = NoorPlanner.shared
        // Ce que les widgets, Siri et la Dynamic Island demandent à l'app.
        NoorHooks.prayed = { prayer, on in
            await NoorPlanner.shared.prayed(prayer, on)
            await NoorIsland.refresh(start: false)
            await MainActor.run { NoorRouter.touched() }
        }
        NoorHooks.open = { NoorRouter.open($0) }
        // Une fois par jour environ, iOS réveille Noor : rappels, réveil et Dynamic Island repartent pour plusieurs jours.
        BGTaskScheduler.shared.register(forTaskWithIdentifier: AppDelegate.refreshTask, using: nil) { task in
            AppDelegate.scheduleRefresh()
            let work = Task { await NoorPlanner.shared.refreshEverything(); task.setTaskCompleted(success: true) }
            task.expirationHandler = { work.cancel() }
        }
        for name in [NSNotification.Name.NSSystemTimeZoneDidChange, UIApplication.significantTimeChangeNotification] {
            NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { _ in Task { await NoorPlanner.shared.refreshEverything() } }
        }
        return true
    }

    static func scheduleRefresh() {
        let r = BGAppRefreshTaskRequest(identifier: refreshTask)
        r.earliestBeginDate = Date(timeIntervalSinceNow: 5 * 3600)
        try? BGTaskScheduler.shared.submit(r)
    }

    func application(_ application: UIApplication, configurationForConnecting connectingSceneSession: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration", sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}
