import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    @Environment(\.scenePhase) private var scenePhase

    var body: some Scene {
        WindowGroup {
            CapacitorView()
                .ignoresSafeArea()
                // iOS fotografía la app para el selector de apps: que no salgan importes.
                .overlay {
                    if scenePhase != .active {
                        Color(red: 0.07, green: 0.07, blue: 0.075).ignoresSafeArea()
                    }
                }
                .onOpenURL { url in
                    SceneDelegateProxy.shared.handle(openURL: url)
                }
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    SceneDelegateProxy.shared.handle(userActivity: activity)
                }
        }
    }
}
