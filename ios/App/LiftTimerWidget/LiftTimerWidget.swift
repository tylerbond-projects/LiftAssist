import ActivityKit
import SwiftUI
import WidgetKit

/// Keep in sync with App/RestTimerPlugin.swift (same name and fields).
struct LiftTimerAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var kind: String
        var label: String
        var next: String
        var start: Date
        var end: Date
    }
}

private let teal = Color(red: 13 / 255, green: 148 / 255, blue: 136 / 255)
private let orange = Color(red: 249 / 255, green: 115 / 255, blue: 22 / 255)

@main
struct LiftTimerWidgetBundle: WidgetBundle {
    var body: some Widget { LiftTimerLiveActivity() }
}

struct LiftTimerLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: LiftTimerAttributes.self) { context in
            LockScreenView(state: context.state, done: context.isStale)
                .activityBackgroundTint(teal)
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            let s = context.state
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Label(s.kind == "rest" ? "Rest" : "Set", systemImage: s.kind == "rest" ? "pause.circle.fill" : "timer")
                        .font(.headline)
                        .foregroundStyle(orange)
                        .padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Countdown(state: s, done: context.isStale)
                        .font(.system(.title2, design: .rounded).monospacedDigit().weight(.bold))
                        .multilineTextAlignment(.trailing)
                        .frame(maxWidth: 90, alignment: .trailing)
                        .padding(.trailing, 4)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 8) {
                        Text(subtitle(s)).font(.subheadline).lineLimit(1)
                        ProgressView(timerInterval: s.start...s.end, countsDown: true) { EmptyView() } currentValueLabel: { EmptyView() }
                            .tint(orange)
                    }
                    .padding(.horizontal, 4)
                }
            } compactLeading: {
                Image(systemName: s.kind == "rest" ? "dumbbell.fill" : "timer")
                    .foregroundStyle(orange)
            } compactTrailing: {
                Countdown(state: s, done: context.isStale)
                    .monospacedDigit()
                    .frame(maxWidth: 46)
                    .foregroundStyle(orange)
            } minimal: {
                Countdown(state: s, done: context.isStale)
                    .font(.caption2.monospacedDigit())
                    .foregroundStyle(orange)
            }
            .keylineTint(orange)
        }
    }
}

private func subtitle(_ s: LiftTimerAttributes.ContentState) -> String {
    if s.kind == "rest" { return s.next.isEmpty ? "Rest" : "Up next: \(s.next)" }
    return s.next.isEmpty ? s.label : "\(s.label) · \(s.next)"
}

/// Counts down on its own (no updates from the app needed), then says "Go!".
struct Countdown: View {
    let state: LiftTimerAttributes.ContentState
    let done: Bool
    var body: some View {
        if done || state.end <= Date() {
            Text("Go!")
        } else {
            Text(timerInterval: state.start...state.end, countsDown: true)
        }
    }
}

struct LockScreenView: View {
    let state: LiftTimerAttributes.ContentState
    let done: Bool
    var body: some View {
        HStack(alignment: .center, spacing: 14) {
            VStack(alignment: .leading, spacing: 4) {
                Text(done ? (state.kind == "rest" ? "Rest is over" : "Time’s up") : (state.kind == "rest" ? "Resting" : state.label))
                    .font(.headline)
                    .lineLimit(1)
                Text(subtitle(state))
                    .font(.subheadline)
                    .opacity(0.85)
                    .lineLimit(1)
                if !done {
                    ProgressView(timerInterval: state.start...state.end, countsDown: true) { EmptyView() } currentValueLabel: { EmptyView() }
                        .tint(orange)
                }
            }
            Spacer(minLength: 8)
            Countdown(state: state, done: done)
                .font(.system(size: 40, weight: .heavy, design: .rounded).monospacedDigit())
                .frame(maxWidth: 120, alignment: .trailing)
        }
        .foregroundStyle(.white)
        .padding(16)
    }
}
