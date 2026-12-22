import Foundation
import SwiftUI
let now = Date(timeIntervalSince1970: 1_798_000_000), end = now.addingTimeInterval(4320), r = now..<end
func f(_ d: Date?) -> String { d.map { String(Int($0.timeIntervalSince(now))) } ?? "nil" }
func f(_ x: Range<Date>?) -> String { x.map { "\(f($0.lowerBound))..\(f($0.upperBound))" } ?? "nil" }
for loc in ["fr_FR", "en_US"] {
    let l = Locale(identifier: loc)
    print("== \(loc)")
    for (n, st) in [("narrow", Date.ComponentsFormatStyle.Style.narrow), ("condensed", .condensedAbbreviated), ("abbr", .abbreviated)] {
        let s = Date.ComponentsFormatStyle(style: st, locale: l, fields: [.hour, .minute])
        print("components \(n): \(s.format(r)) | \(s.format(now..<now.addingTimeInterval(1500))) | après \(f(s.discreteInput(after: r))) avant \(f(s.discreteInput(before: r)))")
    }
    if #available(macOS 15, *) {
        func show<S: DiscreteFormatStyle>(_ n: String, _ s: S) where S.FormatInput == Date, S.FormatOutput == AttributedString {
            let out = [0.0, 40, 2820, 4290, 4320, 4400].map { String(s.format(now.addingTimeInterval($0)).characters) }
            print("\(n): \(out) | après \(f(s.discreteInput(after: now))) avant \(f(s.discreteInput(before: now)))")
        }
        show("offset", SystemFormatStyle.DateOffset.offset(to: end, allowedFields: [.hour, .minute], maxFieldCount: 2, sign: .never).locale(l))
        show("timer60", SystemFormatStyle.Timer.timer(countingDownIn: now..<end, showsHours: true, maxFieldCount: 2, maxPrecision: .seconds(60)).locale(l))
        show("timer1", SystemFormatStyle.Timer.timer(countingDownIn: now..<end, showsHours: true, maxFieldCount: 3, maxPrecision: .seconds(1)).locale(l))
        let u = Duration.UnitsFormatStyle(allowedUnits: [.hours, .minutes], width: .narrow).locale(l)
        print("units: \(u.format(.seconds(-4320))) | \(u.format(.seconds(4320)))")
    }
}
