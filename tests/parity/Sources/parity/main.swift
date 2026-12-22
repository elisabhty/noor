import Foundation

let root = URL(fileURLWithPath: CommandLine.arguments[1])
NoorData.directory = root.appendingPathComponent("ios/App/NoorWidgets/Data")
let json = try JSONSerialization.jsonObject(with: Data(contentsOf: root.appendingPathComponent("tests/parity/cases.json"))) as! [String: [[String: Any]]]
var failed = 0
func check(_ name: String, _ n: Int, _ bad: Int, _ sample: String) { print("\(bad == 0 ? "ok " : "NON") \(name) : \(n - bad)/\(n)\(bad > 0 ? "  ex. \(sample)" : "")"); failed += bad }
func place(_ x: Any) -> NoorPlace { try! JSONDecoder().decode(NoorPlace.self, from: JSONSerialization.data(withJSONObject: x)) }
func num(_ x: Any?) -> Double { (x as! NSNumber).doubleValue }
func date(_ x: Any?) -> Date { Date(timeIntervalSince1970: num(x)) }
func run(_ name: String, _ f: ([String: Any]) -> String?) { let l = json[name]!; var bad = 0, s = ""; for x in l { if let e = f(x) { bad += 1; if s.isEmpty { s = e } } }; check(name, l.count, bad, s) }

run("times") { x in
    let p = place(x["p"]!), t = NoorPrayers.times(p, NoorDay(key: x["c"] as! String)!, madhab: x["madhab"] as! String).map { Int($0.timeIntervalSince1970) }
    let w = (x["t"] as! [NSNumber]).map(\.intValue)
    return t == w ? nil : "\(p.fr) \(p.lat) \(x["c"]!) \(NoorPrayers.methodId(p)) \(zip(t, w).map { $0 - $1 })"
}
run("hijri") { x in let h = NoorHijri(NoorDay(key: x["c"] as! String)!, adjust: Int(num(x["adjust"]))); return [h.day, h.month, h.year] == (x["h"] as! [NSNumber]).map(\.intValue) ? nil : "\(x) \(h)" }
run("offsets") { x in
    let tz = x["tz"] as! String, d = date(x["t"])
    let got = [String(NoorTime.offset(tz, d)), NoorTime.clock(d, tz, "fr"), NoorTime.clock(d, tz, "en"), NoorTime.day(d, tz).key], want = [String(Int(num(x["o"]))), x["fr"] as! String, x["en"] as! String, x["day"] as! String]
    return got == want ? nil : "\(tz) \(got) \(want)"
}
func context(_ c: [String: Any]) -> NoorContext {
    NoorContext(madhab: c["madhab"] as! String, adjust: Int(num(c["adjust"])), flags: c["flags"] as! [String], marks: (c["marks"] as! [String: [String: NSNumber]]).mapValues { $0.mapValues(\.doubleValue) },
                done: c["done"] as! [String: String], weights: (c["weights"] as! [String: NSNumber]).mapValues(\.intValue), hidden: [:], qada: Int(num(c["qada"])))
}
run("moments") { x in
    let p = place(x["p"]!), t = date(x["t"]), ctx = context(x["ctx"] as! [String: Any]), got = NoorMoments.at(p, t, ctx), want = x["m"] as! [[String: Any]]
    guard got.count == want.count else { return "\(p.fr) \(t) \(got.map(\.rule.id)) / \(want.map { $0["id"]! })" }
    for (g, w) in zip(got, want) {
        let a = "\(g.rule.id) \(g.p) \(Int(g.from.timeIntervalSince1970.rounded(.down))) \(Int(g.to.timeIntervalSince1970.rounded(.down))) \(g.key) \(g.prayer?.rawValue ?? "-") \(g.count.map { String(Int($0.timeIntervalSince1970.rounded(.down))) } ?? "-")"
        let b = "\(w["id"]!) \(Int(num(w["p"]))) \(Int(num(w["from"]))) \(Int(num(w["to"]))) \(w["key"]!) \(w["k"] as? String ?? "-") \((w["count"] as? NSNumber).map { String($0.intValue) } ?? "-")"
        if a != b { return "\(p.fr) \(t) : \(a) / \(b)" }
        for l in ["fr", "en"] { let s = NoorMoments.text(g, p, t, l, ctx); if [s.title, s.sub, s.source] != w[l] as! [String] { return "\(s) / \(w[l]!)" } }
    }
    return nil
}
run("boundaries") { x in let p = place(x["p"]!), b = NoorMoments.boundaries(p, from: date(x["t"]), hours: num(x["hours"]), NoorContext()).map { Int($0.timeIntervalSince1970.rounded(.down)) }; return b == (x["b"] as! [NSNumber]).map(\.intValue) ? nil : "\(p.fr) \(b.count) \((x["b"] as! [NSNumber]).count)" }
run("verses") { x in
    var s = NoorState(); s.lang = x["lang"] as! String; s.every = x["every"] as! String; s.reason = x["reason"] as? String; s.adjust = Int(num(x["adjust"]))
    let p = place(x["p"]!), v = NoorVerses.pick(p, date(x["t"]), s, theme: x["theme"] as? String, max: Int(num(x["max"])))
    let got = "\(v?.verse.r ?? "-") \(v?.why ?? "-") \(v?.window ?? "-")", want = "\(x["r"]!) \(x["why"]!) \(x["w"]!)"
    return got == want ? nil : "\(p.fr) \(x["every"]!) \(got) / \(want)"
}
run("calls") { x in let w = NoorCall.best(place(x["a"]!), place(x["b"]!), from: date(x["t"]), madhab: "shafi"); let got = w.map { [Int($0.from.timeIntervalSince1970), Int($0.to.timeIntervalSince1970)] }, want = (x["w"] as? [NSNumber])?.map(\.intValue); return got == want ? nil : "\(String(describing: got)) \(String(describing: want))" }
run("sun") { x in
    let a = NoorSun.altitude(date(x["t"]), lat: num(x["lat"]), lng: num(x["lng"])); if abs(a - num(x["alt"])) > 1e-6 { return "\(a) \(num(x["alt"]))" }
    let hex = NoorSun.sky(a).map { c in "#" + [c.0, c.1, c.2].map { String(format: "%02x", Int(($0 * 255 + 0.5).rounded(.down))) }.joined() }
    return hex == x["sky"] as! [String] ? nil : "\(hex) \(x["sky"]!)"
}
do { var s = NoorDhikrState(); s.seq = true; var bad = 0, e = ""; for x in json["dhikr"]! { if x["off"] as! Bool { s.seq = false }; s = s.plusOne(x["d"] as! String); let w = x["s"] as! [Any], got = "\(s.idx) \(s.count) \(s.total) \(s.finished)", want = "\(Int(num(w[0]))) \(Int(num(w[1]))) \(Int(num(w[2]))) \((w[3] as! NSNumber).boolValue)"; if got != want { bad += 1; if e.isEmpty { e = "\(got) / \(want)" } } }; check("dhikr", json["dhikr"]!.count, bad, e) }

run("reminders") { x in
    let s = try! JSONDecoder().decode(NoorState.self, from: JSONSerialization.data(withJSONObject: x["state"]!)), now = date(x["t"])
    let marks = (x["marks"] as! [String: [String: NSNumber]]).mapValues { $0.mapValues(\.doubleValue) }
    let wake = (x["alarm"] as! [NSNumber]).last.map { Date(timeIntervalSince1970: $0.doubleValue) }
    let all = NoorReminder.list(s, marks: marks, done: x["done"] as! [String: String], alarmsEnd: wake, from: now, limit: 9999)
    let got = all.map { "\($0.id) \(Int($0.at.timeIntervalSince1970.rounded(.down)))" }.sorted(), want = (x["want"] as! [[Any]]).map { "\($0[0]) \(Int(num($0[1])))" }.sorted()
    if got != want { return "\(s.places[0].fr) \(Set(got).symmetricDifference(want).sorted().prefix(4))" }
    if zip(all, all.dropFirst()).contains(where: { $0.at > $1.at }) { return "pas dans l'ordre" }
    if all.contains(where: { $0.title.isEmpty || $0.body.isEmpty || $0.title.contains("{") }) { return "texte vide" }
    let kept = NoorReminder.list(s, marks: marks, done: [:], alarmsEnd: wake, from: now)
    if kept.count > 59 { return "trop de rappels" }
    if all.contains(where: { $0.id == "renew" }), !kept.contains(where: { $0.id == "renew" }) { return "relance absente" }
    let alarm = NoorReminder.alarms(s, from: now).map { Int($0.timeIntervalSince1970.rounded(.down)) }
    return alarm == (x["alarm"] as! [NSNumber]).map(\.intValue) ? nil : "réveil \(alarm) \(x["alarm"]!)"
}

// Voyage : le téléphone change de fuseau, l'app n'a pas été ouverte.
do {
    var s = NoorState(); s.phoneZone = "Europe/Paris"; s.here = "a"
    s.places = [NoorPlace(id: "a", fr: "Paris", en: "Paris", cc: "FR", lat: 48.85, lng: 2.35, tz: "Europe/Paris"), NoorPlace(id: "b", fr: "Casablanca", en: "Casablanca", cc: "MA", lat: 33.59, lng: -7.61, tz: "Africa/Casablanca")]
    let got = [s.resolve(phone: "Europe/Paris")!.title("fr"), s.resolve(phone: "Africa/Casablanca")!.title("fr"), s.resolve(phone: "America/New_York")!.title("fr"), NoorPrayers.methodId(s.resolve(phone: "America/New_York")!)]
    check("voyage", 1, got == ["Paris", "Casablanca", "≈ New York", "isna"] ? 0 : 1, "\(got)")
}
print(failed == 0 ? "Widgets et app répondent pareil." : "\(failed) écarts")
exit(failed == 0 ? 0 : 1)
