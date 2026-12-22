import AppKit
import SwiftUI
struct LeftStyle: DiscreteFormatStyle, Codable, Hashable {
    let until: Date, fr: Bool
    func format(_ d: Date) -> String { let m = max(0, Int((until.timeIntervalSince(d) / 60).rounded(.up))); return m >= 60 ? (fr ? "\(m / 60) h \(String(format: "%02d", m % 60))" : "\(m / 60)h \(m % 60)m") : "\(m) min" }
    func discreteInput(before d: Date) -> Date? { let m = (until.timeIntervalSince(d) / 60).rounded(.up); return until.addingTimeInterval(-m * 60 - 0.001) }
    func discreteInput(after d: Date) -> Date? { let m = (until.timeIntervalSince(d) / 60).rounded(.up); return m <= 0 ? nil : until.addingTimeInterval(-(m - 1) * 60) }
    func input(before d: Date) -> Date? { d.addingTimeInterval(-0.001) }
    func input(after d: Date) -> Date? { d.addingTimeInterval(0.001) }
}
@main struct M {
    @MainActor static func main() {
        let now = Date()
        for (n, sec) in [("long", 40500.0), ("heure", 4350.0), ("court", 1530.0)] {
            let end = now.addingTimeInterval(sec)
            let v = VStack(alignment: .leading, spacing: 10) {
                ForEach(["fr_FR", "en_US"], id: \.self) { loc in
                    ForEach([56.0, 72, 90, 110, 130, 150, 180, 230], id: \.self) { w in
                        HStack(spacing: 14) {
                            Text("\(Int(w))").frame(width: 40)
                            Text(TimeDataSource<Date>.currentDate, format: .timer(countingDownIn: now..<end, showsHours: true, maxFieldCount: 2, maxPrecision: .seconds(60))).textVariant(.sizeDependent).lineLimit(1).frame(width: w, alignment: .leading).border(.gray)
                            Text(TimeDataSource<Date>.currentDate, format: .offset(to: end, allowedFields: [.hour, .minute], maxFieldCount: 2, sign: .never)).textVariant(.sizeDependent).lineLimit(1).frame(width: w, alignment: .leading).border(.gray)
                            Text(end, style: .relative).lineLimit(1).frame(width: w, alignment: .leading).border(.gray)
                            Text(TimeDataSource<Date>.currentDate, format: LeftStyle(until: end, fr: loc == "fr_FR")).lineLimit(1).frame(width: w, alignment: .leading).border(.gray)
                        }.environment(\.locale, Locale(identifier: loc))
                    }
                }
            }.font(.system(size: 17, weight: .bold, design: .rounded)).foregroundStyle(.white).padding(16).background(.black)
            let r = ImageRenderer(content: v); r.scale = 2
            if let i = r.nsImage, let t = i.tiffRepresentation, let b = NSBitmapImageRep(data: t)?.representation(using: .png, properties: [:]) { try? b.write(to: URL(fileURLWithPath: "\(n).png")); print("ok \(n)") }
        }
    }
}
