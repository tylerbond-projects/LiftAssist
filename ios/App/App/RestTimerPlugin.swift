import Foundation
import Capacitor
import UserNotifications
import ActivityKit

/// Registers LiftAssist's own native plugin with the Capacitor bridge.
class LiftBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(RestTimerPlugin())
    }
}

/// Rest and timed-set countdowns that keep working when you leave the app:
/// a local notification at zero, and a Live Activity on the Lock Screen and
/// in the Dynamic Island. JS: Capacitor.registerPlugin('RestTimer').
@objc(RestTimerPlugin)
public class RestTimerPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RestTimerPlugin"
    public let jsName = "RestTimer"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "requestPermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancel", returnType: CAPPluginReturnPromise)
    ]

    private let notificationId = "liftassist.timer"

    @objc func requestPermission(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            call.resolve(["granted": granted])
        }
    }

    @objc func start(_ call: CAPPluginCall) {
        let endsAt = Date(timeIntervalSince1970: (call.getDouble("endsAt") ?? 0) / 1000)
        let startedAt = Date(timeIntervalSince1970: (call.getDouble("startedAt") ?? Date().timeIntervalSince1970 * 1000) / 1000)
        let title = call.getString("title") ?? "Rest is over"
        let body = call.getString("body") ?? ""
        let kind = call.getString("kind") ?? "rest"
        let label = call.getString("label") ?? "Rest"
        let next = call.getString("next") ?? ""

        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [notificationId])
        let wait = endsAt.timeIntervalSinceNow
        if wait > 0.5 {
            let content = UNMutableNotificationContent()
            content.title = title
            content.body = body
            content.sound = .default
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: wait, repeats: false)
            center.add(UNNotificationRequest(identifier: notificationId, content: content, trigger: trigger))
        }

        if #available(iOS 16.2, *) {
            LiveTimer.start(kind: kind, label: label, next: next, start: startedAt, end: endsAt)
        }
        call.resolve()
    }

    @objc func cancel(_ call: CAPPluginCall) {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [notificationId])
        center.removeDeliveredNotifications(withIdentifiers: [notificationId])
        if #available(iOS 16.2, *) { LiveTimer.end() }
        call.resolve()
    }
}

/// Keep in sync with LiftTimerWidget/LiftTimerWidget.swift (same name and fields).
struct LiftTimerAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var kind: String      // "rest" or "set"
        var label: String     // "Rest" or the exercise name
        var next: String      // what's up next
        var start: Date
        var end: Date
    }
}

@available(iOS 16.2, *)
enum LiveTimer {
    static func start(kind: String, label: String, next: String, start: Date, end: Date) {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        let state = LiftTimerAttributes.ContentState(kind: kind, label: label, next: next, start: start, end: end)
        let content = ActivityContent(state: state, staleDate: end)
        Task {
            let running = Activity<LiftTimerAttributes>.activities
            if let current = running.first {
                await current.update(content)
                for extra in running.dropFirst() { await extra.end(nil, dismissalPolicy: .immediate) }
            } else {
                _ = try? Activity.request(attributes: LiftTimerAttributes(), content: content, pushType: nil)
            }
        }
    }

    static func end() {
        Task {
            for activity in Activity<LiftTimerAttributes>.activities {
                await activity.end(nil, dismissalPolicy: .immediate)
            }
        }
    }
}
