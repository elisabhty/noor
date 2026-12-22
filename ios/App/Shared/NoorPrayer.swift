import Foundation

// Heures de prière. Portage de la bibliothèque Adhan (batoulapps/adhan-js, licence MIT) : le widget calcule seul,
// sans attendre l'app, pour n'importe quel lieu et n'importe quel jour. Les tests comparent les deux, minute par minute.

enum NoorKey: String, CaseIterable, Codable {
    case fajr, sunrise, dhuhr, asr, maghrib, isha
    static let five: [NoorKey] = [.fajr, .dhuhr, .asr, .maghrib, .isha]
    var index: Int { NoorKey.allCases.firstIndex(of: self)! }
    func name(_ lang: String) -> String {
        switch self {
        case .fajr: return "Fajr"
        case .sunrise: return lang == "fr" ? "Chourouq" : "Sunrise"
        case .dhuhr: return "Dhuhr"
        case .asr: return "Asr"
        case .maghrib: return "Maghrib"
        case .isha: return lang == "fr" ? "Icha" : "Isha"
        }
    }
    /// « d’Asr », « de Fajr ».
    var de: String { self == .asr || self == .isha ? "d’\(name("fr"))" : "de \(name("fr"))" }
}

private enum Astro {
    static let r = Double.pi / 180
    static func norm(_ n: Double, _ m: Double) -> Double { n - m * (n / m).rounded(.down) }
    static func unwind(_ a: Double) -> Double { norm(a, 360) }
    static func shift(_ a: Double) -> Double { a >= -180 && a <= 180 ? a : a - 360 * (a / 360 + 0.5).rounded(.down) }

    static func julianDay(_ y: Int, _ m: Int, _ d: Int) -> Double {
        let Y = m > 2 ? y : y - 1, M = m > 2 ? m : m + 12
        let A = Y / 100, B = 2 - A + A / 4
        let i0 = (365.25 * Double(Y + 4716)).rounded(.towardZero), i1 = (30.6001 * Double(M + 1)).rounded(.towardZero)
        return i0 + i1 + Double(d) + Double(B) - 1524.5
    }

    struct Sun {
        let dec: Double, ra: Double, theta: Double
        init(_ jd: Double) {
            let T = (jd - 2_451_545) / 36_525, T2 = T * T, T3 = T * T * T
            let L0 = unwind(280.4664567 + 36_000.76983 * T + 0.0003032 * T2)
            let Lp = unwind(218.3165 + 481_267.8813 * T)
            let Om = unwind(125.04452 - 1934.136261 * T + 0.0020708 * T2 + T3 / 450_000)
            let M = unwind(357.52911 + 35_999.05029 * T - 0.0001537 * T2) * r
            let c1 = (1.914602 - 0.004817 * T - 0.000014 * T2) * sin(M)
            let c2 = (0.019993 - 0.000101 * T) * sin(2 * M)
            let C = c1 + c2 + 0.000289 * sin(3 * M)
            let O = (125.04 - 1934.136 * T) * r
            let lam = unwind(L0 + C - 0.00569 - 0.00478 * sin(O)) * r
            let jd2 = T * 36_525
            let th1 = 280.46061837 + 360.98564736629 * jd2
            let theta0 = unwind(th1 + 0.000387933 * T2 - T3 / 38_710_000)
            let p1 = (-17.2 / 3600) * sin(Om * r), p2 = (1.32 / 3600) * sin(2 * L0 * r)
            let p3 = (0.23 / 3600) * sin(2 * Lp * r), p4 = (0.21 / 3600) * sin(2 * Om * r)
            let dPsi = p1 - p2 - p3 + p4
            let e1 = (9.2 / 3600) * cos(Om * r), e2 = (0.57 / 3600) * cos(2 * L0 * r)
            let e3 = (0.1 / 3600) * cos(2 * Lp * r), e4 = (0.09 / 3600) * cos(2 * Om * r)
            let dEps = e1 + e2 + e3 - e4
            let eps0 = 23.439291 - 0.013004167 * T - 0.0000001639 * T2 + 0.0000005036 * T3
            let eps = (eps0 + 0.00256 * cos(O)) * r
            dec = asin(sin(eps) * sin(lam)) / r
            ra = unwind(atan2(cos(eps) * sin(lam), cos(lam)) / r)
            theta = theta0 + dPsi * 3600 * cos((eps0 + dEps) * r) / 3600
        }
    }

    static func mix(_ y2: Double, _ y1: Double, _ y3: Double, _ n: Double) -> Double { let a = y2 - y1, b = y3 - y2; return y2 + (n / 2) * (a + b + n * (b - a)) }
    static func mixAngles(_ y2: Double, _ y1: Double, _ y3: Double, _ n: Double) -> Double { let a = unwind(y2 - y1), b = unwind(y3 - y2); return y2 + (n / 2) * (a + b + n * (b - a)) }

    struct Day {
        let lat: Double, lng: Double, m0: Double
        let s: Sun, p: Sun, n: Sun
        let transit: Double, sunrise: Double, sunset: Double

        init(_ c: NoorDay, lat: Double, lng: Double) {
            let jd = julianDay(c.y, c.m, c.d)
            self.lat = lat; self.lng = lng
            s = Sun(jd); p = Sun(jd - 1); n = Sun(jd + 1)
            var m = norm((s.ra - lng - s.theta) / 360, 1)
            let expected = norm((12 - lng / 15) / 24, 1)
            if m - expected > 0.5 { m -= 1 } else if expected - m > 0.5 { m += 1 }
            m0 = m
            let th = unwind(s.theta + 360.985647 * m), a = unwind(mixAngles(s.ra, p.ra, n.ra, m))
            transit = (m + shift(th + lng - a) / -360) * 24
            sunrise = Day.hour(m, -50.0 / 60, lat, lng, false, s, p, n)
            sunset = Day.hour(m, -50.0 / 60, lat, lng, true, s, p, n)
        }

        static func hour(_ m0: Double, _ h0: Double, _ lat: Double, _ lng: Double, _ after: Bool, _ s: Sun, _ p: Sun, _ n: Sun) -> Double {
            let t1 = sin(h0 * r) - sin(lat * r) * sin(s.dec * r), t2 = cos(lat * r) * cos(s.dec * r)
            let H0 = acos(t1 / t2) / r // NaN si l'angle n'est jamais atteint
            let m = after ? m0 + H0 / 360 : m0 - H0 / 360
            let th = unwind(s.theta + 360.985647 * m), a = unwind(mixAngles(s.ra, p.ra, n.ra, m))
            let d = mix(s.dec, p.dec, n.dec, m), H = th + lng - a
            let h = asin(sin(lat * r) * sin(d * r) + cos(lat * r) * cos(d * r) * cos(H * r)) / r
            return (m + (h - h0) / (360 * cos(d * r) * cos(lat * r) * sin(H * r))) * 24
        }
        func hourAngle(_ angle: Double, _ after: Bool) -> Double { Day.hour(m0, angle, lat, lng, after, s, p, n) }
        func afternoon(_ shadow: Double) -> Double { hourAngle(atan(1 / (shadow + tan(abs(lat - s.dec) * r))) / r, true) }
        var ok: Bool { !sunrise.isNaN && !sunset.isNaN }
    }

    /// Heures décimales UTC → secondes depuis 1970, tronquées comme dans Adhan.
    static func stamp(_ c: NoorDay, _ hours: Double) -> Double {
        guard hours.isFinite else { return .nan }
        let h = hours.rounded(.down), mi = ((hours - h) * 60).rounded(.down), s = ((hours - (h + mi / 60)) * 3600).rounded(.down)
        return Double(c.epoch) * 86_400 + h * 3600 + mi * 60 + s
    }

    static func daysSinceSolstice(_ c: NoorDay, _ lat: Double) -> Double {
        let leap = (c.y % 4 == 0 && c.y % 100 != 0) || c.y % 400 == 0, total = leap ? 366 : 365
        let doy = c.epoch - NoorDay(c.y, 1, 1).epoch + 1
        var d = lat >= 0 ? doy + 10 : doy - (leap ? 173 : 172)
        if lat >= 0 { if d >= total { d -= total } } else if d < 0 { d += total }
        return Double(d)
    }
    static func season(_ a: Double, _ b: Double, _ c: Double, _ d: Double, _ dyy: Double) -> Double {
        if dyy < 91 { return a + (b - a) / 91 * dyy }
        if dyy < 137 { return b + (c - b) / 46 * (dyy - 91) }
        if dyy < 183 { return c + (d - c) / 46 * (dyy - 137) }
        if dyy < 229 { return d + (c - d) / 46 * (dyy - 183) }
        if dyy < 275 { return c + (b - c) / 46 * (dyy - 229) }
        return b + (a - b) / 91 * (dyy - 275)
    }
}

enum NoorPrayers {
    static func methodId(_ p: NoorPlace) -> String {
        if let m = p.method, NoorData.methods.methods[m] != nil { return m }
        return NoorData.methods.countries[p.cc] ?? NoorData.methods.default
    }

    /// Les six heures (fajr, lever, dhuhr, asr, maghrib, icha) d'une journée civile du lieu.
    static func times(_ place: NoorPlace, _ day: NoorDay, madhab: String) -> [Date] {
        var t = raw(place, day, day, madhab)
        // Près de la ligne de changement de date, le midi calculé peut tomber la veille ou le lendemain.
        let off = NoorTime.day(Date(timeIntervalSince1970: t[2]), place.tz).epoch - day.epoch
        if off != 0 { t = raw(place, day.adding(-off), day, madhab) }
        return t.map { Date(timeIntervalSince1970: $0) }
    }

    private static func raw(_ place: NoorPlace, _ c: NoorDay, _ civil: NoorDay, _ madhab: String) -> [Double] {
        guard let m = NoorData.methods.methods[methodId(place)] else { return Array(repeating: 0, count: 6) }
        let moon = m.moon ?? false, lat = place.lat, lng = place.lng, tomorrow = c.adding(1)
        let fajrAngle = place.custom?.f ?? m.f, ishaAngle = place.custom?.i ?? m.i ?? 0
        var interval = m.int ?? 0
        if let r = m.ramadanInt, NoorHijri(civil).month == 9 { interval = r }
        if place.custom != nil { interval = 0 }

        var sun = Astro.Day(c, lat: lat, lng: lng), next = Astro.Day(tomorrow, lat: lat, lng: lng)
        if !sun.ok || next.sunrise.isNaN {
            // Au-delà du cercle polaire : la latitude la plus proche où le soleil se lève et se couche.
            var l = lat - (lat < 0 ? -0.5 : 0.5)
            while true {
                let a = Astro.Day(c, lat: l, lng: lng), b = Astro.Day(tomorrow, lat: l, lng: lng)
                if a.ok && b.ok { sun = a; next = b; break }
                if abs(l) < 65 { break }
                l -= l < 0 ? -0.5 : 0.5
            }
        }
        let dhuhr = Astro.stamp(c, sun.transit), sunrise = Astro.stamp(c, sun.sunrise), sunset = Astro.stamp(c, sun.sunset)
        let asr = Astro.stamp(c, sun.afternoon(madhab == "hanafi" ? 2 : 1))
        let night = Astro.stamp(tomorrow, next.sunrise) - sunset
        let far = moon && lat >= 55
        let portion: (Double) -> Double = { angle in abs(lat) > 48 ? angle / 60 : 0.5 }

        var fajr = Astro.stamp(c, sun.hourAngle(-fajrAngle, false))
        if far { fajr = sunrise - night / 7 }
        let safeFajr: Double
        if moon {
            let l = abs(lat), v = Astro.season(75 + 28.65 / 55 * l, 75 + 19.44 / 55 * l, 75 + 32.74 / 55 * l, 75 + 48.1 / 55 * l, Astro.daysSinceSolstice(c, lat))
            safeFajr = sunrise + (v * -60 + 0.5).rounded(.down)
        } else { safeFajr = sunrise - portion(fajrAngle) * night }
        if fajr.isNaN || safeFajr > fajr { fajr = safeFajr }

        var isha: Double
        if interval > 0 { isha = sunset + interval * 60 } else {
            isha = Astro.stamp(c, sun.hourAngle(-ishaAngle, true))
            if far { isha = sunset + night / 7 }
            let safeIsha: Double
            if moon {
                let l = abs(lat), v = Astro.season(75 + 25.6 / 55 * l, 75 + 2.05 / 55 * l, 75 - 9.21 / 55 * l, 75 + 6.14 / 55 * l, Astro.daysSinceSolstice(c, lat))
                safeIsha = sunset + (v * 60 + 0.5).rounded(.down)
            } else { safeIsha = sunset + portion(ishaAngle) * night }
            if isha.isNaN || safeIsha < isha { isha = safeIsha }
        }
        var maghrib = sunset
        if let a = m.m { let x = Astro.stamp(c, sun.hourAngle(-a, true)); if sunset < x && isha > x { maghrib = x } }

        let up = m.round == "up"
        func finish(_ t: Double, _ k: NoorKey) -> Double {
            let v = t + ((place.adj?[k.rawValue] ?? 0) + (m.adj?[k.rawValue] ?? 0)) * 60
            let ms = (v * 1000).rounded(.down) / 1000, s = NoorSun.wrap(ms.rounded(.down), 60)
            // Comme Adhan : les fractions de seconde restent, puis la minute s'arrondit (ou monte, à Singapour).
            return ms + (up ? 60 - s : s >= 30 ? 60 - s : -s)
        }
        return [finish(fajr, .fajr), finish(sunrise, .sunrise), finish(dhuhr, .dhuhr), finish(asr, .asr), finish(maghrib, .maghrib), finish(isha, .isha)].map { $0.rounded(.down) }
    }

    static func five(_ place: NoorPlace, _ day: NoorDay, madhab: String) -> [NoorPrayer] {
        let t = times(place, day, madhab: madhab)
        return NoorKey.five.map { NoorPrayer(key: $0, date: t[$0.index], day: day) }
    }

    /// La nuit qui suit le Maghrib d'une journée.
    static func night(_ place: NoorPlace, _ day: NoorDay, madhab: String) -> (midnight: Date, lastThird: Date, fajr: Date) {
        let from = times(place, day, madhab: madhab)[4].timeIntervalSince1970
        let to = times(place, day.adding(1), madhab: madhab)[0].timeIntervalSince1970, n = to - from
        return (Date(timeIntervalSince1970: from + n / 2), Date(timeIntervalSince1970: from + n * 2 / 3), Date(timeIntervalSince1970: to))
    }

    static func end(of p: NoorPrayer, _ place: NoorPlace, madhab: String) -> Date {
        let t = times(place, p.day, madhab: madhab)
        switch p.key {
        case .isha: return night(place, p.day, madhab: madhab).midnight
        case .fajr: return t[1]
        default: return t[p.key.index + 1]
        }
    }

    static func upcoming(_ place: NoorPlace, after date: Date, madhab: String, days: Int = 2) -> [NoorPrayer] {
        let d = NoorTime.day(date, place.tz)
        return (-1...days).flatMap { five(place, d.adding($0), madhab: madhab) }.filter { $0.date > date }
    }
    static func previous(_ place: NoorPlace, before date: Date, madhab: String) -> NoorPrayer? {
        let d = NoorTime.day(date, place.tz)
        return (-1...1).flatMap { five(place, d.adding($0), madhab: madhab) }.last { $0.date <= date }
    }
}

struct NoorPrayer: Hashable {
    let key: NoorKey
    let date: Date
    let day: NoorDay
}
