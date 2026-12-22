import Foundation

// Position du soleil (algorithme de la NOAA) et couleurs du ciel. Mêmes calculs que src/lib/sun.js.
enum NoorSun {
    private static let r = Double.pi / 180
    static func wrap(_ x: Double, _ n: Double) -> Double { x - n * (x / n).rounded(.down) }

    /// Le point de la Terre où le soleil est au zénith.
    static func subsolar(_ date: Date) -> (lat: Double, lng: Double) {
        let t = date.timeIntervalSince1970
        let T = (t / 86_400 + 2_440_587.5 - 2_451_545) / 36_525
        let L0 = wrap(280.46646 + T * (36_000.76983 + T * 0.0003032), 360)
        let M = 357.52911 + T * (35_999.05029 - 0.0001537 * T)
        let e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T)
        let c1 = sin(M * r) * (1.914602 - T * (0.004817 + 0.000014 * T))
        let c2 = sin(2 * M * r) * (0.019993 - 0.000101 * T)
        let C = c1 + c2 + sin(3 * M * r) * 0.000289
        let om = 125.04 - 1934.136 * T
        let lam = L0 + C - 0.00569 - 0.00478 * sin(om * r)
        let sec = 21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))
        let eps = 23 + (26 + sec / 60) / 60 + 0.00256 * cos(om * r)
        let dec = asin(sin(eps * r) * sin(lam * r)) / r
        let y = pow(tan((eps / 2) * r), 2)
        let q1 = y * sin(2 * L0 * r) - 2 * e * sin(M * r)
        let q2 = 4 * e * y * sin(M * r) * cos(2 * L0 * r)
        let q3 = 0.5 * y * y * sin(4 * L0 * r) + 1.25 * e * e * sin(2 * M * r)
        let eot = (4 / r) * (q1 + q2 - q3)
        let minutes = wrap(t / 60, 1440)
        return (dec, wrap(-(minutes + eot - 720) / 4 + 180, 360) - 180)
    }

    static func altitude(_ date: Date, lat: Double, lng: Double) -> Double {
        let s = subsolar(date), h = (lng - s.lng) * r, p = lat * r, d = s.lat * r
        return asin(max(-1, min(1, sin(p) * sin(d) + cos(p) * cos(d) * cos(h)))) / r
    }

    /// [haut, milieu, horizon] en composantes 0…1.
    static func sky(_ alt: Double) -> [(Double, Double, Double)] {
        let s = NoorData.sky
        guard s.count > 1 else { return [(0.04, 0.12, 0.12), (0.04, 0.12, 0.12), (0.04, 0.12, 0.12)] }
        var i = 0
        while i < s.count - 2 && alt > s[i + 1].alt { i += 1 }
        let k = max(0, min(1, (alt - s[i].alt) / (s[i + 1].alt - s[i].alt)))
        return (0..<3).map { j in
            let a = rgb(s[i].colors[j]), b = rgb(s[i + 1].colors[j])
            return (a.0 + (b.0 - a.0) * k, a.1 + (b.1 - a.1) * k, a.2 + (b.2 - a.2) * k)
        }
    }
    private static func rgb(_ hex: String) -> (Double, Double, Double) {
        let v = Int(hex.dropFirst(), radix: 16) ?? 0
        return (Double((v >> 16) & 255) / 255, Double((v >> 8) & 255) / 255, Double(v & 255) / 255)
    }
}

// Qibla
enum NoorQibla {
    static let lat = 21.4225, lng = 39.8262
    static func degrees(lat a: Double, lng o: Double) -> Double {
        let r = Double.pi / 180, d = (lng - o) * r
        let y = sin(d) * cos(lat * r), x = cos(a * r) * sin(lat * r) - sin(a * r) * cos(lat * r) * cos(d)
        return NoorSun.wrap(atan2(y, x) / r, 360)
    }
}
