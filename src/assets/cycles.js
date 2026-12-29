// The arithmetic behind every page. Plain functions, no dependencies,
// all running in the reader's browser. Dates are JavaScript Date objects
// in UTC unless a function says otherwise.

const DAY_MS = 86400000;
const RAD = Math.PI / 180;

export const SYNODIC_MONTH = 29.530588861; // days, Meeus, Astronomical Algorithms ch. 49
export const SIDEREAL_MONTH = 27.321661; // days

// Julian Day from a Date, and back. JD 2440587.5 is 1970-01-01 00:00 UTC.
export function toJD(date) {
  return date.getTime() / DAY_MS + 2440587.5;
}
export function fromJD(jd) {
  return new Date((jd - 2440587.5) * DAY_MS);
}

// ---------- The Moon (true phases) ----------
// Meeus, Astronomical Algorithms, ch. 49. A principal phase is numbered
// k: whole k for new moons counted from 2000 January 6, k + 0.25 first
// quarter, k + 0.5 full, k + 0.75 last quarter. The mean phase follows
// the steady average month (eq. 49.1); the true phase adds the periodic
// terms, which Meeus gives as good to a minute or so for years near ours.
const NEW_MOON_EPOCH = 2451550.09766;

const norm = (deg) => ((deg % 360) + 360) % 360 * RAD;

// The mean phase, as a Julian Ephemeris Day (Dynamical Time).
export function meanPhaseJDE(k) {
  const T = k / 1236.85;
  return NEW_MOON_EPOCH + SYNODIC_MONTH * k +
    0.00015437 * T * T - 0.00000015 * T ** 3 + 0.00000000073 * T ** 4;
}

// The fundamental arguments of the Moon's motion at phase k, in radians.
function phaseArgs(k) {
  const T = k / 1236.85;
  return {
    T,
    E: 1 - 0.002516 * T - 0.0000074 * T * T, // shrinking eccentricity of the Earth's orbit
    M: norm(2.5534 + 29.1053567 * k - 0.0000014 * T * T - 0.00000011 * T ** 3), // Sun's anomaly
    Mp: norm(201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * T ** 3 - 0.000000058 * T ** 4), // Moon's anomaly
    F: norm(160.7108 + 390.67050284 * k - 0.0016118 * T * T - 0.00000227 * T ** 3 + 0.000000011 * T ** 4), // Moon's argument of latitude
    O: norm(124.7746 - 1.56375588 * k + 0.0020672 * T * T + 0.00000215 * T ** 3), // longitude of the ascending node
  };
}

// The periodic terms, as [coefficient in days, power of E, M, M', F, Ω]
// multiples inside the sine. Meeus prints one list for new moons, one for
// full moons and one for the quarters.
const NEW_TERMS = [
  [-0.40720, 0, 0, 1, 0, 0], [0.17241, 1, 1, 0, 0, 0], [0.01608, 0, 0, 2, 0, 0],
  [0.01039, 0, 0, 0, 2, 0], [0.00739, 1, -1, 1, 0, 0], [-0.00514, 1, 1, 1, 0, 0],
  [0.00208, 2, 2, 0, 0, 0], [-0.00111, 0, 0, 1, -2, 0], [-0.00057, 0, 0, 1, 2, 0],
  [0.00056, 1, 1, 2, 0, 0], [-0.00042, 0, 0, 3, 0, 0], [0.00042, 1, 1, 0, 2, 0],
  [0.00038, 1, 1, 0, -2, 0], [-0.00024, 1, -1, 2, 0, 0], [-0.00017, 0, 0, 0, 0, 1],
  [-0.00007, 0, 2, 1, 0, 0], [0.00004, 0, 0, 2, -2, 0], [0.00004, 0, 3, 0, 0, 0],
  [0.00003, 0, 1, 1, -2, 0], [0.00003, 0, 0, 2, 2, 0], [-0.00003, 0, 1, 1, 2, 0],
  [0.00003, 0, -1, 1, 2, 0], [-0.00002, 0, -1, 1, -2, 0], [-0.00002, 0, 1, 3, 0, 0],
  [0.00002, 0, 0, 4, 0, 0],
];
const FULL_TERMS = NEW_TERMS.map((t, i) => [
  [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209, -0.00111, -0.00057,
    0.00056, -0.00042, 0.00042, 0.00038, -0.00024, -0.00017][i] ?? t[0], ...t.slice(1),
]);
const QUARTER_TERMS = [
  [-0.62801, 0, 0, 1, 0, 0], [0.17172, 1, 1, 0, 0, 0], [-0.01183, 1, 1, 1, 0, 0],
  [0.00862, 0, 0, 2, 0, 0], [0.00804, 0, 0, 0, 2, 0], [0.00454, 1, -1, 1, 0, 0],
  [0.00204, 2, 2, 0, 0, 0], [-0.00180, 0, 0, 1, -2, 0], [-0.00070, 0, 0, 1, 2, 0],
  [-0.00040, 0, 0, 3, 0, 0], [-0.00034, 1, -1, 2, 0, 0], [0.00032, 1, 1, 0, 2, 0],
  [0.00032, 1, 1, 0, -2, 0], [-0.00028, 2, 2, 1, 0, 0], [0.00027, 1, 1, 2, 0, 0],
  [-0.00017, 0, 0, 0, 0, 1], [-0.00005, 0, -1, 1, -2, 0], [0.00004, 0, 0, 2, 2, 0],
  [-0.00004, 0, 1, 1, 2, 0], [0.00004, 0, -2, 1, 0, 0], [0.00003, 0, 1, 1, -2, 0],
  [0.00003, 0, 3, 0, 0, 0], [0.00002, 0, 0, 2, -2, 0], [0.00002, 0, -1, 1, 2, 0],
  [-0.00002, 0, 1, 3, 0, 0],
];
// Small pulls of the planets, the same for every phase: [coefficient, A0, A1 per k].
const PLANET_TERMS = [
  [0.000325, 299.77, 0.107408], [0.000165, 251.88, 0.016321], [0.000164, 251.83, 26.651886],
  [0.000126, 349.42, 36.412478], [0.000110, 84.66, 18.206239], [0.000062, 141.74, 53.303771],
  [0.000060, 207.14, 2.453732], [0.000056, 154.84, 7.30686], [0.000047, 34.52, 27.261239],
  [0.000042, 207.19, 0.121824], [0.000040, 291.34, 1.844379], [0.000037, 161.72, 24.198154],
  [0.000035, 239.56, 25.513099], [0.000023, 331.55, 3.592518],
];

// Every correction for phase k, largest first, each as
// { days, args } where args is [M, M', F, Ω] multiples ("planets" for
// the planetary sum and "quarter" for the quarters' extra W term).
export function phaseCorrections(k) {
  const a = phaseArgs(k);
  const q = ((k % 1) + 1) % 1;
  const list = q === 0 ? NEW_TERMS : q === 0.5 ? FULL_TERMS : QUARTER_TERMS;
  const out = list.map(([c, e, m, mp, f, o]) => ({
    days: c * a.E ** e * Math.sin(m * a.M + mp * a.Mp + f * a.F + o * a.O),
    args: [m, mp, f, o],
  }));
  if (q === 0.25 || q === 0.75) {
    const W = 0.00306 - 0.00038 * a.E * Math.cos(a.M) + 0.00026 * Math.cos(a.Mp) -
      0.00002 * Math.cos(a.Mp - a.M) + 0.00002 * Math.cos(a.Mp + a.M) + 0.00002 * Math.cos(2 * a.F);
    out.push({ days: q === 0.25 ? W : -W, args: "quarter" });
  }
  let planets = 0.000325 * Math.sin(norm(299.77 + 0.107408 * k - 0.009173 * a.T * a.T));
  for (const [c, a0, a1] of PLANET_TERMS.slice(1)) planets += c * Math.sin(norm(a0 + a1 * k));
  out.push({ days: planets, args: "planets" });
  return out.sort((x, y) => Math.abs(y.days) - Math.abs(x.days));
}

export function truePhaseJDE(k) {
  return meanPhaseJDE(k) + phaseCorrections(k).reduce((s, t) => s + t.days, 0);
}

// ΔT, the lag of Universal Time behind Dynamical Time, in seconds:
// the polynomials of Espenak and Meeus for 2005 to 2050, and their
// long-term parabola outside that span.
export function deltaT(year) {
  if (year >= 2005 && year <= 2050) {
    const t = year - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t * t;
  }
  const u = (year - 1820) / 100;
  return -20 + 32 * u * u;
}

const jdeToDate = (jde) => {
  const approx = fromJD(jde);
  return fromJD(jde - deltaT(approx.getUTCFullYear() + approx.getUTCMonth() / 12) / 86400);
};
export const meanPhase = (k) => jdeToDate(meanPhaseJDE(k));
export const truePhase = (k) => jdeToDate(truePhaseJDE(k));

// The number of the latest principal phase (in quarters: phase k = q/4)
// at or before `date`.
function quarterBefore(date) {
  let q = Math.floor((toJD(date) - NEW_MOON_EPOCH) / (SYNODIC_MONTH / 4));
  while (truePhase(q / 4) > date) q--;
  while (truePhase((q + 1) / 4) <= date) q++;
  return q;
}

// Fraction of the way through the lunation, 0 = new, 0.5 = full,
// interpolated between the true principal phases either side of `date`,
// so the quarters and the full moon fall at their true moments.
export function moonPhase(date) {
  const q = quarterBefore(date);
  const t0 = truePhase(q / 4), t1 = truePhase((q + 1) / 4);
  const p = (q + (date - t0) / (t1 - t0)) / 4;
  return ((p % 1) + 1) % 1;
}

// Days since the last true new moon.
export function moonAge(date) {
  const q = quarterBefore(date);
  return (date - truePhase(Math.floor(q / 4))) / DAY_MS;
}

// Fraction of the disc lit, approximated from the phase.
export function moonIllumination(phase) {
  return (1 - Math.cos(2 * Math.PI * phase)) / 2;
}

export function phaseName(phase) {
  const names = [
    "New moon", "Waxing crescent", "First quarter", "Waxing gibbous",
    "Full moon", "Waning gibbous", "Last quarter", "Waning crescent",
  ];
  return names[Math.floor(phase * 8 + 0.5) % 8];
}

// The number k of the next phase of kind `which` (0 new, 0.25 first
// quarter, 0.5 full, 0.75 last quarter) at or after `date`.
export function nextPhaseK(date, which) {
  let k = Math.floor((toJD(date) - NEW_MOON_EPOCH) / SYNODIC_MONTH) - 1 + which;
  while (truePhase(k) < date) k += 1;
  return k;
}

// The next true phase at or after `date`, as a Date.
export function nextPhase(date, which) {
  return truePhase(nextPhaseK(date, which));
}

// SVG path for the lit part of the disc as seen from the northern
// hemisphere (waxing on the right). Centre (c, c), radius r.
export function moonPath(phase, c, r) {
  const rx = Math.abs(Math.cos(2 * Math.PI * phase)) * r;
  const waxing = phase < 0.5;
  const outer = waxing ? 1 : 0;
  const inner = (waxing ? phase < 0.25 : phase < 0.75) ? 0 : 1;
  const f = (n) => n.toFixed(3);
  return `M ${f(c)} ${f(c - r)} A ${f(r)} ${f(r)} 0 0 ${outer} ${f(c)} ${f(c + r)} ` +
    `A ${f(rx)} ${f(r)} 0 0 ${inner} ${f(c)} ${f(c - r)} Z`;
}

export function moonSVG(phase, size = 120, label = "") {
  const c = size / 2, r = size / 2 - 1;
  return `<svg class="moon" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${label || phaseName(phase)}">` +
    `<circle cx="${c}" cy="${c}" r="${r}" class="moon-dark"/>` +
    `<path d="${moonPath(phase, c, r)}" class="moon-lit"/></svg>`;
}

// ---------- Eclipses ----------
// Meeus, Astronomical Algorithms, ch. 54. An eclipse can happen only at
// a new moon (of the Sun) or a full moon (of the Moon) that falls near
// one of the nodes, where the Moon's tilted orbit crosses the ecliptic.
// The chapter tests each phase k for that, then finds the time of
// greatest eclipse, γ (the least distance of the Moon's shadow axis from
// the Earth's centre, in Earth radii, positive northward) and u (the
// radius of the umbral cone in the fundamental plane).
export const DRACONIC_MONTH = 27.212220817; // node to node, days
export const ANOMALISTIC_MONTH = 27.554549878; // perigee to perigee, days
export const ECLIPSE_YEAR = 346.620075883; // the Sun from a node back to it, days

export function eclipseAt(k) {
  const solar = ((k % 1) + 1) % 1 === 0;
  const { T, E, M, Mp, F, O } = phaseArgs(k);
  // Too far from the node: no eclipse of any kind.
  if (Math.abs(Math.sin(F)) > 0.36) return null;
  const F1 = F - 0.02665 * RAD * Math.sin(O);
  const A1 = norm(299.77 + 0.107408 * k - 0.009173 * T * T);
  const s = Math.sin, c = Math.cos;
  const corr = (solar ? -0.4075 * s(Mp) + 0.1721 * E * s(M) : -0.4065 * s(Mp) + 0.1727 * E * s(M)) +
    0.0161 * s(2 * Mp) - 0.0097 * s(2 * F1) + 0.0073 * E * s(Mp - M) - 0.0050 * E * s(Mp + M) -
    0.0023 * s(Mp - 2 * F1) + 0.0021 * E * s(2 * M) + 0.0012 * s(Mp + 2 * F1) +
    0.0006 * E * s(2 * Mp + M) - 0.0004 * s(3 * Mp) - 0.0003 * E * s(M + 2 * F1) +
    0.0003 * s(A1) - 0.0002 * E * s(M - 2 * F1) - 0.0002 * E * s(2 * Mp - M) - 0.0002 * s(O);
  const jde = meanPhaseJDE(k) + corr;
  const P = 0.2070 * E * s(M) + 0.0024 * E * s(2 * M) - 0.0392 * s(Mp) + 0.0116 * s(2 * Mp) -
    0.0073 * E * s(Mp + M) + 0.0067 * E * s(Mp - M) + 0.0118 * s(2 * F1);
  const Q = 5.2207 - 0.0048 * E * c(M) + 0.0020 * E * c(2 * M) - 0.3299 * c(Mp) -
    0.0060 * E * c(Mp + M) + 0.0041 * E * c(Mp - M);
  const W = Math.abs(c(F1));
  const gamma = (P * c(F1) + Q * s(F1)) * (1 - 0.0048 * W);
  const u = 0.0059 + 0.0046 * E * c(M) - 0.0182 * c(Mp) + 0.0004 * c(2 * Mp) - 0.0005 * c(M + Mp);
  const g = Math.abs(gamma);
  const out = { k, solar, jde, date: jdeToDate(jde), F: (F / RAD), sinF: s(F), P, Q, gamma, u };

  if (solar) {
    if (g > 1.5433 + u) return null;
    if (g < 0.9972) {
      // The shadow's axis meets the Earth: a central eclipse.
      const omega = 0.00464 * Math.sqrt(1 - g * g);
      out.kind = u < 0 ? "total" : u > 0.0047 ? "annular" : u < omega ? "hybrid" : "annular";
      out.central = true;
    } else if (g < 0.9972 + Math.abs(u)) {
      // The axis misses, but an edge of the umbra grazes the polar regions.
      out.kind = u < 0 ? "total" : "annular";
      out.central = false;
    } else {
      out.kind = "partial";
      out.magnitude = (1.5433 + u - g) / (0.5461 + 2 * u);
    }
    return out;
  }
  // Lunar: the Moon in the Earth's penumbra and umbra.
  out.penumbral = (1.5573 + u - g) / 0.5450;
  out.magnitude = (1.0128 - u - g) / 0.5450;
  if (out.penumbral <= 0) return null;
  out.kind = out.magnitude >= 1 ? "total" : out.magnitude > 0 ? "partial" : "penumbral";
  // Semidurations in minutes of each stage, where it happens.
  const n = 0.5458 + 0.0400 * c(Mp);
  const semi = (h) => (h > g ? (60 / n) * Math.sqrt(h * h - g * g) : 0);
  out.semi = { penumbral: semi(1.5573 + u), partial: semi(1.0128 - u), total: semi(0.4678 - u) };
  return out;
}

// Every eclipse, solar and lunar, from `date` on, in time order, until
// `count` have been found.
export function eclipsesFrom(date, count) {
  const out = [];
  let k = Math.floor((toJD(date) - NEW_MOON_EPOCH) / SYNODIC_MONTH) - 1;
  for (; out.length < count; k += 0.5) {
    const e = eclipseAt(k);
    if (e && e.date >= date) out.push(e);
  }
  return out;
}

// Saros series numbers. Eclipses 223 lunations apart belong to one
// series; one lunation later is always 38 series on (mod 223). Anchored
// on NASA's numbering: the total solar eclipse of 2024 April 8 (k = 300)
// is saros 139, the total lunar eclipse of 2025 March 14 (k = 311.5) saros 123.
export function sarosNumber(k) {
  const [k0, s0] = ((k % 1) + 1) % 1 === 0 ? [300, 139] : [311.5, 123];
  const n = ((s0 + 38 * Math.round(k - k0)) % 223 + 223) % 223;
  return n === 0 ? 223 : n;
}

// ---------- The Sun (low-precision position) ----------
// The Astronomical Almanac's low-precision formulae, good to about
// 0.01 degree between 1950 and 2050.
export function sunPosition(date) {
  const n = toJD(date) - 2451545.0;
  const L = (280.460 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const decl = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const lon = (((lambda / RAD) % 360) + 360) % 360;
  return { decl: decl / RAD, lon };
}

// Hours of daylight at a latitude on a date, using the generalised
// sunrise equation with h0 = -0.833 degrees for refraction and the
// Sun's half-width. Returns 0 for polar night and 24 for polar day.
export function dayLength(date, lat) {
  const { decl } = sunPosition(date);
  const phi = lat * RAD, d = decl * RAD, h0 = -0.833 * RAD;
  const cosH = (Math.sin(h0) - Math.sin(phi) * Math.sin(d)) / (Math.cos(phi) * Math.cos(d));
  if (cosH >= 1) return 0;
  if (cosH <= -1) return 24;
  return (2 * Math.acos(cosH) / RAD) / 15;
}

// The moment the Sun's ecliptic longitude next reaches `target` degrees
// (0 March equinox, 90 June solstice, 180 September equinox,
// 270 December solstice), found by bisection.
export function nextSunLongitude(date, target) {
  const ahead = (d) => (((target - sunPosition(d).lon) % 360) + 360) % 360;
  // The Sun moves just under a degree a day; step to within a day, then bisect.
  let lo = date.getTime();
  let hi = lo + (ahead(date) / 0.9856 + 3) * DAY_MS;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (ahead(new Date(mid)) < 180) lo = mid; else hi = mid;
  }
  return new Date((lo + hi) / 2);
}

export const SEASON_MARKS = [
  { lon: 0, name: "March equinox" },
  { lon: 90, name: "June solstice" },
  { lon: 180, name: "September equinox" },
  { lon: 270, name: "December solstice" },
];

export function nextSeasonMark(date) {
  return SEASON_MARKS
    .map((m) => ({ ...m, date: nextSunLongitude(date, m.lon) }))
    .sort((a, b) => a.date - b.date)[0];
}

// ---------- Easter ----------
// The "Anonymous Gregorian algorithm" (Meeus/Jones/Butcher). Returns
// every intermediate value so pages can show the working.
export function easterSteps(Y) {
  const a = Y % 19, b = Math.floor(Y / 100), c = Y % 100;
  const d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = Math.floor((h + l - 7 * m + 114) / 31);
  const o = (h + l - 7 * m + 114) % 31;
  return { a, b, c, d, e, f, g, h, i, k, l, m, n, o, month: n, day: o + 1 };
}

export function easter(Y) {
  const s = easterSteps(Y);
  return new Date(Date.UTC(Y, s.month - 1, s.day));
}

// ---------- The calendar ----------
// The Gregorian rule: every fourth year is leap, except century years,
// except those divisible by 400. The Julian rule stops at the first test.
export const isLeapGregorian = (Y) => (Y % 4 === 0 && Y % 100 !== 0) || Y % 400 === 0;
export const isLeapJulian = (Y) => Y % 4 === 0;

// Days the Julian calendar runs behind the Gregorian, for dates from
// 1 March of year Y (the gap changes on Julian 29 February of century years).
export function julianLag(Y) {
  const b = Math.floor(Y / 100);
  return b - Math.floor(b / 4) - 2;
}

// Day of the week (0 Sunday) of a Gregorian date, from the proleptic
// calendar that JavaScript's Date uses.
export const weekday = (Y, m, d) => {
  const t = new Date(Date.UTC(2000, m - 1, d));
  t.setUTCFullYear(Y);
  return t.getUTCDay();
};

// How many times the 13th of a month falls on each weekday in one
// 400-year Gregorian cycle (4,800 months).
export function thirteenths(start = 2001) {
  const n = [0, 0, 0, 0, 0, 0, 0];
  for (let Y = start; Y < start + 400; Y++) for (let m = 1; m <= 12; m++) n[weekday(Y, m, 13)]++;
  return n;
}

// The next year after Y whose calendar is the same, date for date:
// the same weekday on 1 January and the same kind of year.
export function sameCalendarAfter(Y) {
  const w = weekday(Y, 1, 1), leap = isLeapGregorian(Y);
  for (let y = Y + 1; ; y++) if (weekday(y, 1, 1) === w && isLeapGregorian(y) === leap) return y;
}

// ---------- The week ----------
// The Chaldean order of the seven planets, slowest first. Each hour of
// the day is ruled by the next planet in it; the ruler of a day's first
// hour names the day. 24 hours = 3 weeks of hours and 3 hours more, so
// each day's ruler is three places on (Wikipedia, "Planetary hours").
export const CHALDEAN = ["Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon"];
// The ruler (index into CHALDEAN) of hour h (0-23) of the d-th day,
// counting from a Saturday (d = 0) whose first hour is Saturn's.
export const hourRuler = (d, h) => (d * 24 + h) % 7;

// Julian Day Number of the Gregorian date (the day whose noon it names).
// (JDN + 1) mod 7 is the weekday, 0 = Sunday.
export function julianDayNumber(Y, m, d) {
  const a = Math.floor((14 - m) / 12), y = Y + 4800 - a, mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

// Conway's Doomsday rule (1973), with the working. Every year, 4/4, 6/6,
// 8/8, 10/10, 12/12, 9/5, 5/9, 11/7, 7/11, the last day of February and
// 3 or 4 January fall on the same weekday, the year's "doomsday".
export function doomsdaySteps(Y, m, d) {
  const c = Math.floor(Y / 100), yy = ((Y % 100) + 100) % 100;
  const anchor = (2 + 5 * (((c % 4) + 4) % 4)) % 7;
  const a = Math.floor(yy / 12), b = yy % 12, q = Math.floor(b / 4);
  const doomsday = (anchor + a + b + q) % 7;
  const leap = isLeapGregorian(Y);
  const ref = [leap ? 4 : 3, leap ? 29 : 28, 14, 4, 9, 6, 11, 8, 5, 10, 7, 12][m - 1];
  const dow = (((doomsday + d - ref) % 7) + 7) % 7;
  return { c, yy, anchor, a, b, q, doomsday, leap, ref, dow };
}

// ISO 8601 week date: weeks start on Monday, and week 1 is the one
// holding the year's first Thursday. Returns the ISO year and week.
export function isoWeek(Y, m, d) {
  const t = new Date(Date.UTC(2000, m - 1, d));
  t.setUTCFullYear(Y);
  const dow = t.getUTCDay() || 7; // Monday 1 ... Sunday 7
  t.setUTCDate(t.getUTCDate() + 4 - dow); // the Thursday of this week
  const year = t.getUTCFullYear();
  const jan1 = new Date(Date.UTC(2000, 0, 1));
  jan1.setUTCFullYear(year);
  return { year, week: Math.floor((t - jan1) / DAY_MS / 7) + 1, dow };
}
// A year has 53 ISO weeks if it starts on a Thursday, or is leap and
// starts on a Wednesday.
export const isoWeeksInYear = (Y) => {
  const w = weekday(Y, 1, 1);
  return w === 4 || (w === 3 && isLeapGregorian(Y)) ? 53 : 52;
};

// ---------- Formatting ----------
const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

export function fmtDate(date, { year = true, utc = false } = {}) {
  const d = utc ? date.getUTCDate() : date.getDate();
  const m = MONTHS[utc ? date.getUTCMonth() : date.getMonth()];
  const y = utc ? date.getUTCFullYear() : date.getFullYear();
  return year ? `${d} ${m} ${y}` : `${d} ${m}`;
}

export function fmtTime(date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function fmtHours(h) {
  let hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  if (mm === 60) { hh += 1; mm = 0; }
  return `${hh} h ${String(mm).padStart(2, "0")} min`;
}

export function daysUntil(date, from = new Date()) {
  return Math.ceil((date - from) / DAY_MS);
}

// The reader's chosen latitude, kept only in their own browser.
export function savedLatitude(fallback = 51.5) {
  try {
    const v = parseFloat(localStorage.getItem("latitude"));
    if (Number.isFinite(v) && v >= -90 && v <= 90) return v;
  } catch (_) { /* storage unavailable */ }
  return fallback;
}
export function saveLatitude(v) {
  try { localStorage.setItem("latitude", String(v)); } catch (_) { /* ignore */ }
}

// ---------- The Hebrew calendar ----------
// The fixed (arithmetic) Hebrew calendar. Time is counted in parts:
// 1,080 to the hour, 25,920 to the day. The mean lunation, the molad
// interval, is 29 days 12 hours 793 parts. Hebrew days run from 6 pm
// to 6 pm, local time in Jerusalem. Day numbers D used here count from
// the Sunday before the epoch, so D mod 7 is the weekday (0 = Sunday)
// and day D = 1 is Monday 7 October 3761 BC (proleptic Julian), the
// day of the first molad, "molad tohu": day 2, 5 hours, 204 parts.
export const PARTS_HOUR = 1080, PARTS_DAY = 25920;
export const MOLAD_INTERVAL = 29 * PARTS_DAY + 12 * PARTS_HOUR + 793; // 765,433 parts
const MOLAD_TOHU = 1 * PARTS_DAY + 5 * PARTS_HOUR + 204; // parts from the start of day 0
const HEB_EPOCH_RD = 1373428; // D minus this is the Rata Die day number (RD 1 = 1 January AD 1, Gregorian)
const RD_1970 = 719163; // Rata Die of 1 January 1970
const JERUSALEM_MS = (2 * 60 + 21) * 60000; // mean solar time in Jerusalem, about UT + 2 h 21 min

export const isLeapHebrew = (Y) => (7 * Y + 1) % 19 < 7; // years 3, 6, 8, 11, 14, 17, 19 of the cycle
export const hebrewCycleYear = (Y) => ((Y - 1) % 19) + 1;
export const monthsBeforeYear = (Y) => Math.floor((235 * Y - 234) / 19);

// The molad of the n-th month since the epoch: day number and parts.
export function molad(n) {
  const p = MOLAD_TOHU + n * MOLAD_INTERVAL;
  return { day: Math.floor(p / PARTS_DAY), parts: p % PARTS_DAY };
}
// The molad as a moment, in UT. Day D begins at 6 pm the evening before.
export function moladDate(n) {
  const { day, parts } = molad(n);
  const civil = (day - HEB_EPOCH_RD - RD_1970) * DAY_MS;
  return new Date(civil - 6 * 3600000 + (parts / PARTS_DAY) * DAY_MS - JERUSALEM_MS);
}

// Rosh Hashanah of year Y: the molad of Tishri and the four
// postponements (dehiyyot), each with whether it applied.
export function roshHashanahSteps(Y) {
  const m = molad(monthsBeforeYear(Y));
  let D = m.day;
  const dow = D % 7, p = m.parts, leap = isLeapHebrew(Y), prevLeap = isLeapHebrew(Y - 1);
  const steps = [];
  const zaken = p >= 18 * PARTS_HOUR;
  steps.push({ rule: "molad zaken", test: "molad at or after noon (18 h)", applies: zaken, add: zaken ? 1 : 0 });
  const gatarad = !leap && dow === 2 && p >= 9 * PARTS_HOUR + 204;
  steps.push({ rule: "GaTaRaD", test: "common year, molad on Tuesday at or after 9 h 204 p", applies: gatarad, add: gatarad ? 2 : 0 });
  const betutakpat = prevLeap && dow === 1 && p >= 15 * PARTS_HOUR + 589;
  steps.push({ rule: "BeTUTaKPaT", test: "after a leap year, molad on Monday at or after 15 h 589 p", applies: betutakpat, add: betutakpat ? 1 : 0 });
  if (zaken) D += 1;
  else if (gatarad) D += 2;
  else if (betutakpat) D += 1;
  const adu = [0, 3, 5].includes(D % 7);
  steps.push({ rule: "lo ADU Rosh", test: "not on Sunday, Wednesday or Friday", applies: adu, add: adu ? 1 : 0 });
  if (adu) D += 1;
  return { molad: m, leap, prevLeap, steps, day: D };
}
const hebDayToDate = (D) => new Date((D - HEB_EPOCH_RD - RD_1970) * DAY_MS);
export const roshHashanahDay = (Y) => roshHashanahSteps(Y).day;
export const roshHashanah = (Y) => hebDayToDate(roshHashanahDay(Y)); // 1 Tishri, UTC midnight of its daytime
export const hebrewYearLength = (Y) => roshHashanahDay(Y + 1) - roshHashanahDay(Y);
// 15 Nisan of year Y always falls 163 days before the next 1 Tishri:
// Nisan to Elul is fixed at 30 + 29 + 30 + 29 + 30 + 29 = 177 days.
export const passover = (Y) => hebDayToDate(roshHashanahDay(Y + 1) - 163);
export function hebrewYearOf(date) {
  let Y = date.getUTCFullYear() + 3761;
  while (roshHashanah(Y) > date) Y--;
  return Y;
}
// The months of year Y and their lengths. Tishri, Shevat, Adar I, Nisan,
// Sivan and Av have 30 days; Tevet, Adar (Adar II), Iyar, Tammuz and Elul
// 29. Heshvan and Kislev make up the year: both 29 in a deficient year
// (353 or 383 days), 29 and 30 in a regular one (354, 384), both 30 in a
// complete one (355, 385).
export const HEBREW_MONTHS = ["Tishri", "Heshvan", "Kislev", "Tevet", "Shevat", "Adar", "Nisan", "Iyar", "Sivan", "Tammuz", "Av", "Elul"];
export function hebrewMonths(Y) {
  const k = hebrewYearLength(Y) % 10, leap = isLeapHebrew(Y); // 3, 4 or 5
  const len = [30, k === 5 ? 30 : 29, k === 3 ? 29 : 30, 29, 30, ...(leap ? [30, 29] : [29]), 30, 29, 30, 29, 30, 29];
  const names = leap ? [...HEBREW_MONTHS.slice(0, 5), "Adar I", "Adar II", ...HEBREW_MONTHS.slice(6)] : HEBREW_MONTHS;
  return names.map((name, i) => ({ name, days: len[i] }));
}
// The Hebrew date of the daytime of a moment's UTC day (the Hebrew day
// began at the evening before): year, month (1 = Tishri, in the order of
// that year's months) with its name, and day.
export function hebrewFromDate(date) {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const Y = hebrewYearOf(day), months = hebrewMonths(Y);
  let n = Math.round((day - roshHashanah(Y)) / DAY_MS), m = 0;
  while (n >= months[m].days) n -= months[m++].days;
  return { year: Y, month: m + 1, name: months[m].name, day: n + 1 };
}

// ---------- The Islamic calendar ----------
// The tabular (arithmetic) Islamic calendar: twelve months alternately
// of 30 and 29 days, with a 30th day added to the last month, Dhu
// al-Hijja, in years 2, 5, 7, 10, 13, 16, 18, 21, 24, 26 and 29 of each
// thirty. The epoch is the civil one, 1 Muharram AH 1 = Friday 16 July
// 622 (Julian), Rata Die 227,015 (Reingold and Dershowitz,
// Calendrical Calculations). Observed and Umm al-Qura dates can differ
// from it by a day or two.
const ISLAMIC_EPOCH_RD = 227015;
export const ISLAMIC_MONTHS = ["Muharram", "Safar", "Rabi‘ al-Awwal", "Rabi‘ al-Thani", "Jumada al-Ula", "Jumada al-Akhira",
  "Rajab", "Sha‘ban", "Ramadan", "Shawwal", "Dhu al-Qa‘da", "Dhu al-Hijja"];
export const ISLAMIC_CYCLE_DAYS = 30 * 354 + 11; // 10,631
export const isLeapIslamic = (Y) => (((14 + 11 * Y) % 30) + 30) % 30 < 11;
export const islamicCycleYear = (Y) => ((((Y - 1) % 30) + 30) % 30) + 1;
export const islamicMonthLength = (Y, m) => (m % 2 === 1 || (m === 12 && isLeapIslamic(Y)) ? 30 : 29);
export const islamicYearLength = (Y) => (isLeapIslamic(Y) ? 355 : 354);
// Rata Die of day d of month m of year Y.
export function islamicRD(Y, m, d) {
  return ISLAMIC_EPOCH_RD - 1 + (Y - 1) * 354 + Math.floor((3 + 11 * Y) / 30) + 29 * (m - 1) + Math.floor((6 * m - 1) / 11) + d;
}
export const rdToDate = (rd) => new Date((rd - RD_1970) * DAY_MS); // UTC midnight
export const dateToRD = (date) => Math.floor(date.getTime() / DAY_MS) + RD_1970; // by its UTC day
export const islamicToDate = (Y, m, d) => rdToDate(islamicRD(Y, m, d));
// The tabular Islamic date of the UTC day of a moment, with the working.
export function islamicFromDate(date) {
  const rd = dateToRD(date), days = rd - ISLAMIC_EPOCH_RD; // whole days since 1 Muharram 1
  const Y = Math.floor((30 * days + 10646) / 10631);
  const m = Math.min(12, Math.ceil((rd - 29 - islamicRD(Y, 1, 1)) / 29.5) + 1);
  const d = rd - islamicRD(Y, m, 1) + 1;
  return { year: Y, month: m, day: d, days, cycles: Math.floor(days / ISLAMIC_CYCLE_DAYS), rest: ((days % ISLAMIC_CYCLE_DAYS) + ISLAMIC_CYCLE_DAYS) % ISLAMIC_CYCLE_DAYS };
}

// ---------- The planets ----------
// Keplerian elements and their rates per Julian century, referred to the
// mean ecliptic and equinox of J2000, from E. M. Standish, "Approximate
// Positions of the Planets", JPL Solar System Dynamics, table 1, valid
// 1800 to 2050. Each row: a (au), e, I, L, long. perihelion, long. node
// (degrees), then the six rates. "Earth" is the Earth–Moon barycentre.
export const PLANET_ELEMENTS = {
  Mercury: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593,
    0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  Venus: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255,
    0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
  Earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0,
    0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0],
  Mars: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891,
    0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  Jupiter: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909,
    -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  Saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448,
    -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
};
export const NAKED_EYE = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
export const INFERIOR = (p) => p === "Mercury" || p === "Venus";

// Mean sidereal period in days, from the rate of the mean longitude.
export const siderealPeriod = (p) => 36525 * 360 / PLANET_ELEMENTS[p][9];
// Mean synodic period: the time for the planet to gain or lose one whole
// lap on the Earth, 1/S = |1/P - 1/E|.
export const synodicPeriod = (p) => 1 / Math.abs(1 / siderealPeriod(p) - 1 / siderealPeriod("Earth"));

// Heliocentric ecliptic coordinates (au, J2000) at a Julian Day, by
// Standish's recipe: the elements at the date, Kepler's equation for the
// eccentric anomaly, then rotation from the orbit into the ecliptic.
// Dynamical Time and UT differ by about a minute; that is ignored.
export function heliocentric(p, jd) {
  const E0 = PLANET_ELEMENTS[p], T = (jd - 2451545.0) / 36525;
  const [a, e, I, L, w, O] = E0.slice(0, 6).map((v, i) => v + E0[i + 6] * T);
  const omega = (w - O) * RAD, inc = I * RAD, node = O * RAD;
  let M = (((L - w) % 360) + 540) % 360 - 180; // degrees, -180..180
  M *= RAD;
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 20; i++) {
    const dE = (M - (E - e * Math.sin(E))) / (1 - e * Math.cos(E));
    E += dE;
    if (Math.abs(dE) < 1e-12) break;
  }
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(omega), sw = Math.sin(omega), cO = Math.cos(node), sO = Math.sin(node), cI = Math.cos(inc), sI = Math.sin(inc);
  return {
    x: (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
    y: (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
    z: (sw * sI) * xp + (cw * sI) * yp,
  };
}

// The planet as seen from the Earth at a Date: geocentric ecliptic
// longitude and latitude (degrees), distance (au), the Sun's longitude,
// the elongation (angle from the Sun) and which side of the Sun it is on.
// Light-time and aberration are ignored; for timing conjunctions they
// shift both bodies' positions alike to within a few minutes of arc.
export function planetFromEarth(p, date) {
  const jd = toJD(date), P = heliocentric(p, jd), G = heliocentric("Earth", jd);
  const x = P.x - G.x, y = P.y - G.y, z = P.z - G.z;
  const dist = Math.hypot(x, y, z);
  const lon = ((Math.atan2(y, x) / RAD) + 360) % 360, lat = Math.asin(z / dist) / RAD;
  const sunLon = ((Math.atan2(-G.y, -G.x) / RAD) + 360) % 360;
  const cosEl = -(x * G.x + y * G.y + z * G.z) / (dist * Math.hypot(G.x, G.y, G.z));
  const diff = ((lon - sunLon) % 360 + 360) % 360; // 0..360, east of the Sun when < 180
  return { lon, lat, dist, sunLon, elong: Math.acos(Math.max(-1, Math.min(1, cosEl))) / RAD, east: diff < 180, diff, x, y, z,
    helioLon: ((Math.atan2(P.y, P.x) / RAD) + 360) % 360, sunDist: Math.hypot(P.x, P.y, P.z) };
}

// The planet's events between two Dates, in order: conjunctions with the
// Sun (inferior or superior for Mercury and Venus), oppositions (the
// outer planets), and greatest elongations east and west (Mercury and
// Venus). Found by stepping a day at a time and refining by bisection
// (crossings) or golden-section search (maxima). Each event:
// { date, kind, ...planetFromEarth at that moment }.
export function planetEvents(p, from, to) {
  const out = [], step = 86400000, inner = INFERIOR(p);
  const d = (t) => planetFromEarth(p, new Date(t)).diff;
  const el = (t) => planetFromEarth(p, new Date(t)).elong;
  const wrap = (v) => ((v + 540) % 360) - 180; // -180..180
  const push = (t, kind) => { const at = new Date(t); out.push({ date: at, kind, ...planetFromEarth(p, at) }); };
  let t0 = from.getTime(), d0 = d(t0), e0 = el(t0), e1 = el(t0 + step);
  for (let t = t0 + step; t <= to.getTime(); t += step) {
    const d1 = d(t);
    for (const target of inner ? [0] : [0, 180]) {
      const a = wrap(d0 - target), b = wrap(d1 - target);
      if (a !== b && Math.sign(a) !== Math.sign(b) && Math.abs(a - b) < 90) {
        let lo = t - step, hi = t, fa = a;
        for (let i = 0; i < 40; i++) {
          const mid = (lo + hi) / 2, fm = wrap(d(mid) - target);
          if (Math.sign(fm) === Math.sign(fa)) { lo = mid; fa = fm; } else hi = mid;
        }
        const tc = (lo + hi) / 2;
        if (target === 180) push(tc, "opposition");
        else if (inner) push(tc, planetFromEarth(p, new Date(tc)).dist < 1 ? "inferior conjunction" : "superior conjunction");
        else push(tc, "conjunction");
      }
    }
    if (inner) {
      const e2 = el(t + step);
      if (e1 > e0 && e1 >= e2) {
        let lo = t - 2 * step, hi = t + step;
        const g = (Math.sqrt(5) - 1) / 2;
        for (let i = 0; i < 50; i++) {
          const m1 = hi - g * (hi - lo), m2 = lo + g * (hi - lo);
          if (el(m1) < el(m2)) lo = m1; else hi = m2;
        }
        const tm = (lo + hi) / 2;
        push(tm, planetFromEarth(p, new Date(tm)).east ? "greatest elongation east" : "greatest elongation west");
      }
      e0 = e1; e1 = e2;
    }
    d0 = d1;
  }
  return out.sort((x, y) => x.date - y.date);
}

// ---------- retrograde motion ----------
// General precession in ecliptic longitude, degrees per day (5029.1
// seconds of arc a century). planetFromEarth gives longitudes referred to
// the fixed equinox of J2000; adding this turns them into longitudes of
// date, the frame in which stations are usually tabulated.
export const PRECESSION_PER_DAY = 5029.0966 / 3600 / 36525;
const wrap180 = (v) => ((v % 360) + 540) % 360 - 180;

// The planet's apparent daily motion in ecliptic longitude of date at a
// Date, in degrees per day: positive direct (eastward), negative
// retrograde. A central difference over two hours either side.
export function dailyMotion(p, date) {
  const h = 2 * 3600000, t = date.getTime();
  const a = planetFromEarth(p, new Date(t - h)).lon, b = planetFromEarth(p, new Date(t + h)).lon;
  return wrap180(b - a) / (2 * h / 86400000) + PRECESSION_PER_DAY;
}
// Longitude of date, degrees 0..360.
export const longitudeOfDate = (p, date) =>
  (planetFromEarth(p, date).lon + PRECESSION_PER_DAY * (toJD(date) - 2451545.0) + 360) % 360;

// The stations between two Dates: the moments the daily motion passes
// through zero, found by stepping a day at a time and halving the step
// forty times. Each: { date, kind: "retrograde" (the planet stops and
// turns west) or "direct" (it stops and turns east again), lon }.
export function planetStations(p, from, to) {
  const out = [], step = 86400000;
  let t0 = from.getTime(), v0 = dailyMotion(p, from);
  for (let t = t0 + step; t <= to.getTime(); t += step) {
    const v1 = dailyMotion(p, new Date(t));
    if (Math.sign(v1) !== Math.sign(v0)) {
      let lo = t - step, hi = t, fa = v0;
      for (let i = 0; i < 40; i++) {
        const mid = (lo + hi) / 2, fm = dailyMotion(p, new Date(mid));
        if (Math.sign(fm) === Math.sign(fa)) { lo = mid; fa = fm; } else hi = mid;
      }
      const at = new Date((lo + hi) / 2);
      out.push({ date: at, kind: v0 > 0 ? "retrograde" : "direct", lon: longitudeOfDate(p, at) });
    }
    v0 = v1;
  }
  return out;
}

// The retrograde spells that begin between two Dates, each with the
// station that begins it, the one that ends it, its length in days and
// the arc it runs back, in degrees. A spell under way at `from` is
// included, found by looking back one synodic period.
export function retrogrades(p, from, to) {
  const back = new Date(from.getTime() - synodicPeriod(p) * 86400000);
  const ahead = new Date(to.getTime() + 200 * 86400000);
  const st = planetStations(p, back, ahead), out = [];
  for (let i = 0; i + 1 < st.length; i++) {
    const a = st[i], b = st[i + 1];
    if (a.kind !== "retrograde" || b.kind !== "direct") continue;
    if (b.date < from || a.date > to) continue;
    out.push({ start: a.date, end: b.date, days: (b.date - a.date) / 86400000, arc: -wrap180(b.lon - a.lon), startLon: a.lon, endLon: b.lon });
  }
  return out;
}

// ---------- The Moon's nodes and declination ----------
// The mean longitude of the ascending node and the Moon's position from
// Meeus, Astronomical Algorithms, ch. 47 (eqs. 47.1–47.7), with the
// fourteen largest terms of the longitude table and the ten largest of
// the latitude, plus the additive terms. That keeps the position to a
// few hundredths of a degree, ample for declinations to a tenth. The
// position is geocentric and ignores nutation (under 20″).
const jdeOf = (date) => toJD(date) + deltaT(date.getUTCFullYear() + date.getUTCMonth() / 12) / 86400;
const centuries = (date) => (jdeOf(date) - 2451545) / 36525;

export const moonNode = (date) => {
  const t = centuries(date);
  return ((125.0445479 - 1934.1362891 * t + 0.0020754 * t * t) % 360 + 360) % 360;
};
// Days for the mean node to go once round, against the equinox.
export const NODE_PERIOD = 36525 * 360 / 1934.1362891;

// Multipliers of D, M, M′, F and the coefficient in millionths of a degree.
const MOON_LON = [[0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618],
  [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322],
  [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720], [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327]];
const MOON_LAT = [[0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237],
  [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822]];

export function moonPosition(date) {
  const t = centuries(date);
  const Lp = 218.3164477 + 481267.88123421 * t - 0.0015786 * t * t;
  const D = 297.8501921 + 445267.1114034 * t - 0.0018819 * t * t;
  const M = 357.5291092 + 35999.0502909 * t - 0.0001536 * t * t;
  const Mp = 134.9633964 + 477198.8675055 * t + 0.0087414 * t * t;
  const F = 93.2720950 + 483202.0175233 * t - 0.0036539 * t * t;
  const A1 = 119.75 + 131.849 * t, A2 = 53.09 + 479264.290 * t, A3 = 313.45 + 481266.484 * t;
  const E = 1 - 0.002516 * t - 0.0000074 * t * t;
  const s = (deg) => Math.sin(deg * RAD);
  const sum = (rows) => rows.reduce((acc, [d, m, mp, f, c]) =>
    acc + c * (Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1) * s(d * D + m * M + mp * Mp + f * F), 0);
  const sl = sum(MOON_LON) + 3958 * s(A1) + 1962 * s(Lp - F) + 318 * s(A2);
  const sb = sum(MOON_LAT) - 2235 * s(Lp) + 382 * s(A3) + 175 * s(A1 - F) + 175 * s(A1 + F) + 127 * s(Lp - Mp) - 115 * s(Lp + Mp);
  const lon = ((Lp + sl / 1e6) % 360 + 360) % 360, lat = sb / 1e6;
  const eps = (23.4392911 - 0.0130042 * t) * RAD; // mean obliquity, Meeus eq. 22.2
  const decl = Math.asin(Math.sin(lat * RAD) * Math.cos(eps) + Math.cos(lat * RAD) * Math.sin(eps) * Math.sin(lon * RAD)) / RAD;
  return { lon, lat, decl };
}

// The Moon's greatest declinations north and south between two dates,
// one of each in every tropical month: found on a six-hour grid and
// refined by golden-section search to about a minute.
export function moonExtremes(from, to) {
  const step = 0.25 * DAY_MS, out = [];
  const dec = (t) => moonPosition(new Date(t)).decl;
  let a = dec(from.getTime() - step), b = dec(from.getTime());
  for (let t = from.getTime(); t <= to.getTime(); t += step) {
    const c = dec(t + step);
    const north = b > a && b >= c, south = b < a && b <= c;
    if (north || south) {
      let lo = t - step, hi = t + step;
      const g = (x) => (north ? -dec(x) : dec(x));
      for (let i = 0; i < 30; i++) {
        const m1 = hi - (hi - lo) * 0.618, m2 = lo + (hi - lo) * 0.618;
        if (g(m1) < g(m2)) hi = m2; else lo = m1;
      }
      const at = (lo + hi) / 2;
      out.push({ date: new Date(at), decl: dec(at), north });
    }
    a = b; b = c;
  }
  return out;
}

// The next moment the mean node reaches `target` degrees of longitude:
// 0 for a major standstill (the ascending node at the March equinox,
// where the Moon's tilt adds to the Earth's), 180 for a minor one.
export function nextNodeAt(date, target) {
  const behind = (((moonNode(date) - target) % 360) + 360) % 360; // the node runs backwards
  let t = date.getTime() + (behind / 360) * NODE_PERIOD * DAY_MS;
  for (let i = 0; i < 3; i++) {
    const d = ((moonNode(new Date(t)) - target + 540) % 360) - 180;
    t += (d / 360) * NODE_PERIOD * DAY_MS;
  }
  return new Date(t);
}

// ---------- The Moon's distance ----------
// Meeus, Astronomical Algorithms, ch. 47: the distance from the Earth's
// centre to the Moon's, 385,000.56 km plus the sum of the distance terms
// of table 47.A (all of them: 46 cosine terms, in metres). Good to well
// under a kilometre. Rows: multipliers of D, M, M′, F and the coefficient.
const MOON_R = [[0, 0, 1, 0, -20905355], [2, 0, -1, 0, -3699111], [2, 0, 0, 0, -2955968], [0, 0, 2, 0, -569925],
  [0, 1, 0, 0, 48888], [0, 0, 0, 2, -3149], [2, 0, -2, 0, 246158], [2, -1, -1, 0, -152138], [2, 0, 1, 0, -170733],
  [2, -1, 0, 0, -204586], [0, 1, -1, 0, -129620], [1, 0, 0, 0, 108743], [0, 1, 1, 0, 104755], [2, 0, 0, -2, 10321],
  [0, 0, 1, -2, 79661], [4, 0, -1, 0, -34782], [0, 0, 3, 0, -23210], [4, 0, -2, 0, -21636], [2, 1, -1, 0, 24208],
  [2, 1, 0, 0, 30824], [1, 0, -1, 0, -8379], [1, 1, 0, 0, -16675], [2, -1, 1, 0, -12831], [2, 0, 2, 0, -10445],
  [4, 0, 0, 0, -11650], [2, 0, -3, 0, 14403], [0, 1, -2, 0, -7003], [2, -1, -2, 0, 10056], [1, 0, 1, 0, 6322],
  [2, -2, 0, 0, -9884], [0, 1, 2, 0, 5751], [2, -2, -1, 0, -4950], [2, 0, 1, -2, 4130], [4, -1, -1, 0, -3958],
  [3, 0, -1, 0, 3258], [2, 1, 1, 0, 2616], [4, -1, -2, 0, -1897], [0, 2, -1, 0, -2117], [2, 2, -1, 0, 2354],
  [4, 0, 1, 0, -1423], [0, 0, 4, 0, -1117], [4, -1, 0, 0, -1571], [1, 0, -2, 0, -1739], [0, 0, 2, -2, -4421],
  [0, 2, 1, 0, 1165], [2, 0, -1, -2, 8752]];
export const MOON_RADIUS = 1737.4; // km, mean

// The distance in km at T Julian centuries of dynamical time from J2000.
export function moonDistanceT(t) {
  const D = 297.8501921 + 445267.1114034 * t - 0.0018819 * t * t;
  const M = 357.5291092 + 35999.0502909 * t - 0.0001536 * t * t;
  const Mp = 134.9633964 + 477198.8675055 * t + 0.0087414 * t * t;
  const F = 93.2720950 + 483202.0175233 * t - 0.0036539 * t * t;
  const E = 1 - 0.002516 * t - 0.0000074 * t * t;
  let sr = 0;
  for (const [d, m, mp, f, c] of MOON_R) {
    sr += c * (Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1) * Math.cos((d * D + m * M + mp * Mp + f * F) * RAD);
  }
  return 385000.56 + sr / 1000;
}
export const moonDistance = (date) => moonDistanceT(centuries(date));
// The Moon's apparent diameter from the Earth's centre, in minutes of arc.
export const moonDiameter = (km) => 2 * Math.asin(MOON_RADIUS / km) / RAD * 60;

// Mean lengths: the line of apsides turns once (against the stars) while
// the Moon gains one sidereal month on it; the Sun laps it, and full moon
// meets perigee again, in the "full moon cycle".
export const APSIDES_PERIOD = 1 / (1 / SIDEREAL_MONTH - 1 / ANOMALISTIC_MONTH);
export const FULL_MOON_CYCLE = 1 / (1 / ANOMALISTIC_MONTH - 1 / SYNODIC_MONTH);

// Every perigee and apogee between two dates: turning points of the
// distance on a six-hour grid, refined by golden-section search.
export function moonApsides(from, to) {
  const step = 0.25 * DAY_MS, out = [];
  const r = (t) => moonDistance(new Date(t));
  let a = r(from.getTime() - step), b = r(from.getTime());
  for (let t = from.getTime(); t <= to.getTime(); t += step) {
    const c = r(t + step);
    const perigee = b < a && b <= c, apogee = b > a && b >= c;
    if (perigee || apogee) {
      let lo = t - step, hi = t + step;
      const g = (x) => (perigee ? r(x) : -r(x));
      for (let i = 0; i < 30; i++) {
        const m1 = hi - (hi - lo) * 0.618, m2 = lo + (hi - lo) * 0.618;
        if (g(m1) < g(m2)) hi = m2; else lo = m1;
      }
      const at = (lo + hi) / 2;
      out.push({ date: new Date(at), km: r(at), perigee });
    }
    a = b; b = c;
  }
  return out;
}

// Full moons (or new, with `full` false) between two dates, each with
// the Moon's distance at that moment.
export function phasesWithDistance(from, to, full = true) {
  const out = [];
  let k = Math.floor((toJD(from) - NEW_MOON_EPOCH) / SYNODIC_MONTH) - 1 + (full ? 0.5 : 0);
  for (;; k++) {
    const date = truePhase(k);
    if (date > to) break;
    if (date >= from) out.push({ date, km: moonDistance(date), k });
  }
  return out;
}

// ---------- The new crescent ----------
// B. D. Yallop, "A Method for Predicting the First Sighting of the New
// Crescent Moon", NAO Technical Note 69 (1997, rev. 1998). At the "best
// time", four ninths of the way from sunset to moonset (eq. 4.1), take
// the arc of light ARCL (the Sun–Moon angle at the Earth's centre), the
// arc of vision ARCV (the Moon's geocentric altitude above the Sun's,
// ignoring the air) and the topocentric width of the crescent W′ in
// minutes of arc (eqs. 3.8–3.10). Then q = (ARCV − f(W′)) / 10 (eq. 6.1).

// Mean sidereal time at Greenwich, degrees (Meeus eq. 12.4; UT).
export function siderealTime(date) {
  const jd = toJD(date), t = (jd - 2451545) / 36525;
  return ((280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * t * t - t * t * t / 38710000) % 360 + 360) % 360;
}

// Right ascension and declination, degrees, from ecliptic longitude and
// latitude, with the mean obliquity (Meeus eqs. 13.3, 13.4, 22.2).
function equatorial(lon, lat, date) {
  const eps = (23.4392911 - 0.0130042 * (toJD(date) - 2451545) / 36525) * RAD;
  const l = lon * RAD, b = lat * RAD;
  const ra = Math.atan2(Math.sin(l) * Math.cos(eps) - Math.tan(b) * Math.sin(eps), Math.cos(l)) / RAD;
  const dec = Math.asin(Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l)) / RAD;
  return { ra: (ra + 360) % 360, dec };
}

// Geocentric altitude and azimuth (from north, through east), degrees,
// for an observer at latitude `lat` and longitude `lon` (east positive).
function horizontal({ ra, dec }, date, lat, lon) {
  const H = (siderealTime(date) + lon - ra) * RAD, d = dec * RAD, p = lat * RAD;
  const alt = Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H)) / RAD;
  const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.sin(p) * Math.cos(H)) / RAD;
  return { alt, az: (az + 360) % 360 };
}

// The Sun and Moon in the sky of a place at a moment: geocentric
// altitudes and azimuths, the Moon's horizontal parallax, and ARCL.
export function skyAt(date, lat, lon) {
  const s = sunPosition(date), m = moonPosition(date), km = moonDistance(date);
  const sunEq = equatorial(s.lon, 0, date), moonEq = equatorial(m.lon, m.lat, date);
  const sun = horizontal(sunEq, date, lat, lon), moon = horizontal(moonEq, date, lat, lon);
  const parallax = Math.asin(6378.14 / km) / RAD; // degrees
  const d1 = sunEq.dec * RAD, d2 = moonEq.dec * RAD;
  const arcl = Math.acos(Math.sin(d1) * Math.sin(d2) + Math.cos(d1) * Math.cos(d2) * Math.cos((sunEq.ra - moonEq.ra) * RAD)) / RAD;
  return { sun, moon, parallax, arcl, km };
}

// The first moment after `from`, within `hours`, that `f` (a function of
// the time in ms) falls through zero; stepped every ten minutes and then
// bisected to under a second. Null if it does not.
function setting(f, from, hours) {
  const step = 600000;
  let a = from, fa = f(a);
  for (let t = from + step; t <= from + hours * 3600000; t += step) {
    const ft = f(t);
    if (fa > 0 && ft <= 0) {
      let lo = a, hi = t;
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) / 2;
        if (f(mid) > 0) lo = mid; else hi = mid;
      }
      return new Date((lo + hi) / 2);
    }
    a = t; fa = ft;
  }
  return null;
}

export const SUNSET_ALTITUDE = -0.8333; // the Sun's upper limb on the horizon, with refraction
// The Moon's centre at moonset: 0.7275 of its parallax, less 34′ of refraction (Meeus ch. 15).
export const moonsetAltitude = (parallax) => 0.7275 * parallax - 34 / 60;

export const YALLOP = [
  { code: "A", min: 0.216, text: "Easily visible" },
  { code: "B", min: -0.014, text: "Visible under perfect conditions" },
  { code: "C", min: -0.160, text: "May need optical aid to find the crescent" },
  { code: "D", min: -0.232, text: "Will need optical aid to find the crescent" },
  { code: "E", min: -0.293, text: "Not visible with a telescope" },
  { code: "F", min: -Infinity, text: "Not visible, below the Danjon limit" },
];
export const yallopPolynomial = (w) => 11.8371 - 6.3226 * w + 0.7319 * w * w - 0.1018 * w * w * w;
export const yallopClass = (q) => YALLOP.find((c) => q > c.min);

// The evening of a local calendar day (`date` is any moment on it, local
// noon is best) at a place: sunset, moonset, the lag, the best time and
// the crescent's figures there. `moonFirst` is true when the Moon sets
// before the Sun, and then nothing else is given.
export function crescentEvening(date, lat, lon) {
  const noon = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12) - (lon / 15) * 3600000;
  const sunAlt = (t) => skyAt(new Date(t), lat, lon).sun.alt - SUNSET_ALTITUDE;
  const moonAlt = (t) => { const s = skyAt(new Date(t), lat, lon); return s.moon.alt - moonsetAltitude(s.parallax); };
  const sunset = setting(sunAlt, noon, 14);
  if (!sunset) return null; // polar day or night
  const moonset = setting(moonAlt, noon - 6 * 3600000, 30);
  if (!moonset || moonset <= sunset) return { sunset, moonset, moonFirst: true };
  const lag = (moonset - sunset) / 60000; // minutes
  const best = new Date(sunset.getTime() + (4 / 9) * (moonset - sunset));
  const s = skyAt(best, lat, lon);
  const arcv = s.moon.alt - s.sun.alt;
  let daz = s.sun.az - s.moon.az;
  daz = ((daz + 540) % 360) - 180;
  const sd = 0.27245 * s.parallax * 60; // minutes of arc
  const sdTopo = sd * (1 + Math.sin(s.moon.alt * RAD) * Math.sin(s.parallax * RAD));
  const w = sdTopo * (1 - Math.cos(s.arcl * RAD));
  const q = (arcv - yallopPolynomial(w)) / 10;
  return { sunset, moonset, lag, best, arcl: s.arcl, arcv, daz, w, q, sky: s, cls: yallopClass(q), moonFirst: false };
}

// One of Yallop's recorded evenings, given as he lists it: the new moon's
// Julian Date less 2,400,000 and the Moon's age in hours at the best
// time. The evening is the local day of that moment at the place.
export function yallopCase(jd, age, lat, lon) {
  const t = fromJD(2400000 + jd + age / 24).getTime() + (lon / 15) * 3600000;
  const d = new Date(t);
  return crescentEvening(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())), lat, lon);
}

// The local calendar day of a moment at a longitude, as a UTC midnight Date.
export const localDay = (t, lon) => {
  const d = new Date(+t + (lon / 15) * 3600000);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};
// The first `n` evenings after a new moon at a place, from the new moon's
// local day on: each { d, e (crescentEvening), before (sunset came before
// the new moon) }.
export function crescentEvenings(conj, lat, lon, n) {
  const d0 = localDay(conj, lon), out = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(d0.getTime() + i * DAY_MS);
    const e = crescentEvening(d, lat, lon);
    out.push({ d, e, before: !e || e.sunset < conj });
  }
  return out;
}
// An evening on which the q-test gives the naked eye a chance (bands A, B).
export const crescentSeen = (r) => r.e && !r.before && !r.e.moonFirst && (r.e.cls.code === "A" || r.e.cls.code === "B");

// ---------- Sirius and the Egyptian year ----------
// The Egyptian civil year: twelve months of thirty days and five days
// over, 365 days with no leap day. Days are counted from 1 Thoth of the
// first year of the era of Nabonassar, Julian Day Number 1,448,638
// (26 February 747 BC, Julian), the era Ptolemy dated by.
export const EGYPT_EPOCH = 1448638;
export const EGYPT_MONTHS = ["Thoth", "Phaophi", "Athyr", "Choiak", "Tybi", "Mechir",
  "Phamenoth", "Pharmuthi", "Pachons", "Payni", "Epiphi", "Mesore"];
export const EGYPT_SEASONS = ["Akhet", "Peret", "Shemu"];
// Year (of Nabonassar), month (1–13, 13 being the five days over), day,
// and the day of the year (0–364), for a Julian Day Number.
export function egyptianFromJDN(jdn) {
  const n = jdn - EGYPT_EPOCH, year = Math.floor(n / 365) + 1, doy = n - (year - 1) * 365;
  return { year, month: Math.floor(doy / 30) + 1, day: (doy % 30) + 1, doy };
}
// Julian-calendar date (astronomical year: 0 is 1 BC) from a Julian Day
// Number, and back (Meeus ch. 7, Julian branch).
export function julianFromJDN(jdn) {
  const b = jdn + 1524, c = Math.floor((b - 122.1) / 365.25), d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001), day = b - d - Math.floor(30.6001 * e);
  const month = e < 14 ? e - 1 : e - 13;
  return { year: month > 2 ? c - 4716 : c - 4715, month, day };
}
export const jdnFromJulian = (Y, m, d) => {
  if (m <= 2) { Y -= 1; m += 12; }
  return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (m + 1)) + d - 1524;
};

// Sirius at the J2000 epoch, with its proper motion (Hipparcos, new
// reduction): right ascension and declination in degrees, motions in
// seconds of arc a year (the first along the sky, μα cos δ).
export const SIRIUS = { ra: 101.28715533, dec: -16.71611586, pmRA: -0.54601, pmDec: -1.22307 };
// Sirius's mean place for an epoch t (Julian centuries of TT from J2000):
// proper motion carried along linearly, then precession from J2000 by the
// IAU 1976 angles ζ, z, θ (Meeus eqs. 21.3, 21.4).
export function siriusPlace(t) {
  const yrs = t * 100;
  const dec0 = (SIRIUS.dec + SIRIUS.pmDec * yrs / 3600) * RAD;
  const ra0 = (SIRIUS.ra + SIRIUS.pmRA * yrs / 3600 / Math.cos(SIRIUS.dec * RAD)) * RAD;
  const zeta = (2306.2181 * t + 0.30188 * t * t + 0.017998 * t ** 3) / 3600 * RAD;
  const z = (2306.2181 * t + 1.09468 * t * t + 0.018203 * t ** 3) / 3600 * RAD;
  const th = (2004.3109 * t - 0.42665 * t * t - 0.041833 * t ** 3) / 3600 * RAD;
  const A = Math.cos(dec0) * Math.sin(ra0 + zeta);
  const B = Math.cos(th) * Math.cos(dec0) * Math.cos(ra0 + zeta) - Math.sin(th) * Math.sin(dec0);
  const Cc = Math.sin(th) * Math.cos(dec0) * Math.cos(ra0 + zeta) + Math.cos(th) * Math.sin(dec0);
  const ra = (Math.atan2(A, B) + z) / RAD;
  return { ra: ((ra % 360) + 360) % 360, dec: Math.asin(Cc) / RAD };
}
// The Sun for any epoch of the last few thousand years (Meeus ch. 25, the
// lower-accuracy method, with the time-dependent eccentricity and centre),
// and the mean obliquity of eq. 22.2: right ascension and declination of
// date, degrees. t is Julian centuries of TT from J2000.
export function sunLongTerm(t) {
  const L0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
  const M = (357.52911 + 35999.05029 * t - 0.0001537 * t * t) * RAD;
  const Cn = (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(M)
    + (0.019993 - 0.000101 * t) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  const lon = (L0 + Cn) * RAD;
  const eps = (23.4392911 - (46.815 * t + 0.00059 * t * t - 0.001813 * t ** 3) / 3600) * RAD;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lon), Math.cos(lon)) / RAD;
  return { ra: ((ra % 360) + 360) % 360, dec: Math.asin(Math.sin(eps) * Math.sin(lon)) / RAD, eps: eps / RAD };
}

// Greenwich mean sidereal time, degrees, from a Julian Date in UT.
const gmst = (jd) => {
  const t = (jd - 2451545) / 36525;
  return ((280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * t * t - t * t * t / 38710000) % 360 + 360) % 360;
};
// ΔT in days for a Julian Date: the long-term parabola of Morrison and
// Stephenson as Espenak and Meeus give it, used by deltaT() above.
const dTdays = (jd) => deltaT(2000 + (jd - 2451545) / 365.25) / 86400;

// Sirius rises when its centre is 34′ below the true horizon (refraction).
export const STAR_RISING = -34 / 60;
// For the morning of the local day that starts at Julian Day Number
// `jdn` (local midnight), at latitude `lat` and longitude `lon` (east
// positive): the moment Sirius rises (JD, UT) and the Sun's altitude then.
// The Sun's altitude at the star's rising is what the arcus visionis is
// measured against. Null if Sirius never rises there.
export function siriusMorning(jdn, lat, lon) {
  const mid = jdn - 0.5 - lon / 360; // local mean midnight, UT
  const tt = (mid - 2451545 + dTdays(mid)) / 36525;
  const s = siriusPlace(tt), p = lat * RAD, d = s.dec * RAD;
  const cosH = (Math.sin(STAR_RISING * RAD) - Math.sin(p) * Math.sin(d)) / (Math.cos(p) * Math.cos(d));
  if (cosH > 1 || cosH < -1) return null;
  const H0 = Math.acos(cosH) / RAD;
  const target = s.ra - H0 - lon; // Greenwich sidereal time at the rising
  const jd = mid + ((((target - gmst(mid)) % 360) + 360) % 360) / 360.98564736629;
  const t2 = (jd - 2451545 + dTdays(jd)) / 36525;
  const sun = sunLongTerm(t2);
  const H = (gmst(jd) + lon - sun.ra) * RAD, sd = sun.dec * RAD;
  const alt = Math.asin(Math.sin(p) * Math.sin(sd) + Math.cos(p) * Math.cos(sd) * Math.cos(H)) / RAD;
  const rising = Math.sin(H) < 0; // the Sun east of the meridian: dawn, not dusk
  return { jd, sunAlt: alt, dawn: rising, sirius: s };
}
// The heliacal rising of Sirius in a Julian year (astronomical numbering)
// at a place, with an arcus visionis `av` in degrees: the first morning on
// which the Sun is at least `av` below the horizon when Sirius rises. Each
// morning the star rises about four minutes earlier against the Sun, so
// the Sun's depression grows by about a degree a day; `frac` interpolates
// the crossing within the day, for smooth comparisons between years.
export function heliacalRising(year, lat, lon, av = 10) {
  const start = jdnFromJulian(year, 4, 1);
  let prev = siriusMorning(start - 1, lat, lon);
  for (let k = 0; k < 220; k++) {
    const jdn = start + k, m = siriusMorning(jdn, lat, lon);
    if (!m) return null;
    if (m.dawn && prev && prev.dawn && prev.sunAlt > -av && m.sunAlt <= -av) {
      const frac = (prev.sunAlt + av) / (prev.sunAlt - m.sunAlt);
      return { jdn, frac: jdn - 1 + frac, sunAlt: m.sunAlt, jd: m.jd, sirius: m.sirius };
    }
    prev = m;
  }
  return null;
}

// ---------- The Coptic and Ethiopian years ----------
// The Alexandrian year, the Egyptian one mended: twelve months of thirty
// days and five days over, six in every fourth year, the year before a
// Julian leap year. Two eras count it. The Coptic year 1 began on 29
// August 284 (Julian), the year Diocletian became emperor; the Ethiopian
// (Amete Mihret) year 1 on 29 August 8. Each epoch is the Julian Day
// Number of 1 Thout (Meskerem) of year 1.
export const COPTIC_EPOCH = jdnFromJulian(284, 8, 29); // 1,825,030
export const ETHIOPIAN_EPOCH = jdnFromJulian(8, 8, 29); // 1,724,221
export const COPTIC_MONTHS = ["Thout", "Paopi", "Hathor", "Koiak", "Tobi", "Meshir",
  "Paremhat", "Parmouti", "Pashons", "Paoni", "Epip", "Mesori", "Pi Kogi Enavot"];
export const ETHIOPIAN_MONTHS = ["Meskerem", "Tikimt", "Hidar", "Tahsas", "Tir", "Yekatit",
  "Megabit", "Miyazya", "Ginbot", "Sene", "Hamle", "Nehase", "Pagume"];
// The four years of the Ethiopian cycle, named for the evangelists; the
// Luke year has the sixth day of Pagume.
export const EVANGELISTS = ["John", "Matthew", "Mark", "Luke"];
export const isLeapAlexandrian = (year) => ((year % 4) + 4) % 4 === 3;
// The Julian Day Number of 1 Thout of `year`: the epoch, plus
// 365 days a year and one for each leap year before it, floor(year / 4).
export const alexandrianYearStart = (epoch, year) => epoch + 365 * (year - 1) + Math.floor(year / 4);
export const jdnFromAlexandrian = (epoch, year, month, day) => alexandrianYearStart(epoch, year) + 30 * (month - 1) + day - 1;
// Year, month (13 for the days over), day and day of the year (0–365)
// for a Julian Day Number; the year by Reingold and Dershowitz's
// formula, floor((4n + 1463) / 1461) with n the days since the epoch.
export function alexandrianFromJDN(epoch, jdn) {
  const year = Math.floor((4 * (jdn - epoch) + 1463) / 1461);
  const doy = jdn - alexandrianYearStart(epoch, year);
  return { year, month: Math.floor(doy / 30) + 1, day: (doy % 30) + 1, doy, leap: isLeapAlexandrian(year) };
}

// ---------- The Julian Easter ----------
// Easter by the Alexandrian reckoning, in the Julian calendar, as most
// Eastern churches still keep it: Meeus's algorithm (Astronomical
// Algorithms, p. 69), with the working. d is the days from 21 March to
// the paschal full moon, e the days on from it to the Sunday.
export function julianEasterSteps(Y) {
  const a = ((Y % 4) + 4) % 4, b = ((Y % 7) + 7) % 7, c = ((Y % 19) + 19) % 19;
  const d = (19 * c + 15) % 30;
  const e = (((2 * a + 4 * b - d + 34) % 7) + 7) % 7;
  const month = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
  return { a, b, c, d, e, month, day, golden: c + 1 };
}
// The Julian Day Number of the Julian Easter of year Y, and of its paschal full moon.
export const julianEaster = (Y) => { const s = julianEasterSteps(Y); return jdnFromJulian(Y, s.month, s.day); };
export const julianPaschalMoon = (Y) => jdnFromJulian(Y, 3, 21) + julianEasterSteps(Y).d;
// The Julian Day Number of the Gregorian Easter of year Y.
export const gregorianEaster = (Y) => { const s = easterSteps(Y); return julianDayNumber(Y, s.month, s.day); };

// ---------- The Julian Period ----------
// Scaliger's period of 7,980 Julian years (1583): the product of the
// 15-year indiction, the 19-year lunar cycle and the 28-year solar
// cycle, all of which stood at year 1 in 4713 BC (astronomical −4712).
// Y is an astronomical year (0 is 1 BC). Formulas from Wikipedia's
// "Indiction" and "Solar cycle (calendar)"; the lunar cycle is the
// golden number.
const mod = (a, n) => ((a % n) + n) % n;
export const JP_YEARS = 7980;
export const JP_DAYS = 7980 * 365.25; // 2,914,695: a whole number of days
export const indiction = (Y) => mod(Y + 2, 15) + 1;
export const lunarCycle = (Y) => mod(Y, 19) + 1;
export const solarCycle = (Y) => mod(Y + 8, 28) + 1;
export const julianPeriodYear = (Y) => mod(Y + 4712, JP_YEARS) + 1;
export const character = (Y) => ({ indiction: indiction(Y), lunar: lunarCycle(Y), solar: solarCycle(Y) });
// The year of the period with a given character: Jacques de Billy's rule
// (1665) as Gauss wrote it, (6916a + 4200b + 4845c) mod 7980, a the
// indiction, b the lunar and c the solar cycle; 0 is read as 7,980.
export function yearOfPeriod(a, b, c) {
  const n = mod(6916 * a + 4200 * b + 4845 * c, JP_YEARS);
  return n === 0 ? JP_YEARS : n;
}
// The multiplier for one cycle of length n: the least multiple of
// 7980/n that leaves 1 when divided by n (Collins, 1666).
export function billyMultiplier(n) {
  const base = JP_YEARS / n;
  let k = 1;
  while ((base * k) % n !== 1) k++;
  return { base, k, value: base * k };
}
// AD or BC for an astronomical year.
export const eraYear = (Y) => (Y > 0 ? `AD ${Y}` : `${1 - Y} BC`);

// ---------- The Revised Julian calendar ----------
// Milanković's rule (1923): every fourth year is leap, except century
// years, except those leaving 200 or 600 when divided by 900
// (Wikipedia, "Revised Julian calendar"). 218 leap days in 900 years.
export const isLeapRevised = (Y) => Y % 4 === 0 && (Y % 100 !== 0 || mod(Y, 900) === 200 || mod(Y, 900) === 600);
export const REVISED_CYCLE_DAYS = 900 * 365 + 218; // 328,718
// Julian Day Number of a Revised Julian date. The count is the Gregorian
// one with the 400-year term swapped for the 900-year terms, set so that
// the two calendars agree on 1 March 2000 (they agree 1600–2800).
const rjRaw = (Y, m, d) => {
  const a = Math.floor((14 - m) / 12), y = Y + 4800 - a, mm = m + 12 * a - 3, c = y - 4800;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100)
    + Math.floor((c - 200) / 900) + Math.floor((c - 600) / 900);
};
const RJ_SHIFT = julianDayNumber(2000, 3, 1) - rjRaw(2000, 3, 1);
export const jdnFromRevised = (Y, m, d) => rjRaw(Y, m, d) + RJ_SHIFT;
// Revised Julian date (astronomical year) from a Julian Day Number.
export function revisedFromJDN(jdn) {
  let year = new Date((jdn - 2440588) * 86400000).getUTCFullYear() + 1;
  while (jdnFromRevised(year, 1, 1) > jdn) year--;
  let month = 12;
  while (jdnFromRevised(year, month, 1) > jdn) month--;
  return { year, month, day: jdn - jdnFromRevised(year, month, 1) + 1 };
}
// Days by which a Revised Julian date runs ahead of the Gregorian date of
// the same day (positive: the Revised Julian date is later), for the day
// after the end of February of year Y.
export const revisedAhead = (Y) => julianDayNumber(Y, 3, 1) - jdnFromRevised(Y, 3, 1);

// ---------- Tides ----------
// Harmonic prediction in the manner of Schureman (U.S. Coast and Geodetic
// Survey, Special Publication 98, 1958) and the NOAA practice that follows
// it: the height is a sum of cosines, one per constituent,
//   h(t) = Σ f·A·cos(V + u − G),
// where A and G are a station's amplitude and Greenwich phase lag, V is
// the constituent's equilibrium argument built from the astronomical
// arguments below, and f and u are the node factor and node correction
// that follow the Moon's 18.61-year nodal cycle.
const rad = Math.PI / 180;
const mod360 = (x) => ((x % 360) + 360) % 360;
// Mean longitudes in degrees at time t (Meeus ch. 47 and 25, truncated).
export function tideArguments(date) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const T = (jd - 2451545.0) / 36525;
  const hoursUT = ((date.getTime() / 3600000) % 24 + 24) % 24;
  return {
    T: mod360(15 * hoursUT + 180),               // hour angle of the mean Sun
    s: mod360(218.3164477 + 481267.88123421 * T), // Moon
    h: mod360(280.46646 + 36000.76983 * T),       // Sun
    p: mod360(83.3532465 + 4069.0137287 * T),     // lunar perigee
    N: mod360(125.04452 - 1934.136261 * T),       // Moon's ascending node
    p1: mod360(282.93735 + 1.71946 * T),          // solar perigee
  };
}
// Schureman's auxiliary angles of the Moon's orbit (his §§ 73–79, 200–230).
export function tideNodal(N) {
  const w = 23.4523 * rad, i = 5.145 * rad;
  let n = mod360(N); if (n > 180) n -= 360;
  const hn = (n * rad) / 2;
  const a = 2 * Math.atan(Math.cos((w - i) / 2) / Math.cos((w + i) / 2) * Math.tan(hn)); // N − ξ + ν
  const b = 2 * Math.atan(Math.sin((w - i) / 2) / Math.sin((w + i) / 2) * Math.tan(hn)); // N − ξ − ν
  const nu = (a - b) / 2, xi = n * rad - (a + b) / 2;
  const I = Math.acos(Math.cos(w) * Math.cos(i) - Math.sin(w) * Math.sin(i) * Math.cos(n * rad));
  const nup = Math.atan2(Math.sin(2 * I) * Math.sin(nu), Math.sin(2 * I) * Math.cos(nu) + 0.3347);
  const nupp2 = Math.atan2(Math.sin(I) ** 2 * Math.sin(2 * nu), Math.sin(I) ** 2 * Math.cos(2 * nu) + 0.0727);
  return { I, nu, xi, nup, nupp2 };
}
// Node factors f and corrections u (degrees) of the basic types.
function nodeTerms(a, nod) {
  const { I, nu, xi, nup, nupp2 } = nod;
  const c2 = Math.cos(I / 2) ** 2, s1 = Math.sin(I);
  const M2 = { f: c2 ** 2 / 0.9154, u: (2 * xi - 2 * nu) / rad };
  const O1 = { f: s1 * c2 / 0.3800, u: (2 * xi - nu) / rad };
  const K1 = { f: Math.sqrt(0.8965 * Math.sin(2 * I) ** 2 + 0.6001 * Math.sin(2 * I) * Math.cos(nu) + 0.1006), u: -nup / rad };
  const K2 = { f: Math.sqrt(19.0444 * s1 ** 4 + 2.7702 * s1 ** 2 * Math.cos(2 * nu) + 0.0981), u: -nupp2 / rad };
  const J1 = { f: Math.sin(2 * I) / 0.7214, u: -nu / rad };
  const OO1 = { f: s1 * Math.sin(I / 2) ** 2 / 0.0164, u: (-2 * xi - nu) / rad };
  const Mm = { f: (2 / 3 - s1 ** 2) / 0.5021, u: 0 };
  const Mf = { f: s1 ** 2 / 0.1578, u: -2 * xi / rad };
  // L2 (Schureman eqs. 213–215): P = p − ξ.
  const P = (a.p * rad) - xi, t2 = Math.tan(I / 2) ** 2;
  const Ra = 1 / Math.sqrt(1 - 12 * t2 * Math.cos(2 * P) + 36 * t2 * t2);
  const R = Math.atan2(Math.sin(2 * P), 1 / (6 * t2) - Math.cos(2 * P));
  const L2 = { f: M2.f / Ra, u: M2.u - R / rad };
  return { M2, O1, K1, K2, J1, OO1, Mm, Mf, L2, one: { f: 1, u: 0 } };
}
// Each constituent: coefficients of [T, s, h, p, p1], a constant, and its
// node type (or a combination of M2, K1, S2 for compound tides).
const TIDE_CONSTITUENTS = {
  M2: [[2, -2, 2, 0, 0], 0, "M2"], S2: [[2, 0, 0, 0, 0], 0, "one"],
  N2: [[2, -3, 2, 1, 0], 0, "M2"], K2: [[2, 0, 2, 0, 0], 0, "K2"],
  K1: [[1, 0, 1, 0, 0], -90, "K1"], O1: [[1, -2, 1, 0, 0], 90, "O1"],
  P1: [[1, 0, -1, 0, 0], 90, "one"], Q1: [[1, -3, 1, 1, 0], 90, "O1"],
  "2N2": [[2, -4, 2, 2, 0], 0, "M2"], NU2: [[2, -3, 4, -1, 0], 0, "M2"],
  MU2: [[2, -4, 4, 0, 0], 0, "M2"], LAM2: [[2, -1, 0, 1, 0], 180, "M2"],
  L2: [[2, -1, 2, -1, 0], 180, "L2"], T2: [[2, 0, -1, 0, 1], 0, "one"],
  R2: [[2, 0, 1, 0, -1], 180, "one"], "2SM2": [[2, 2, -2, 0, 0], 0, "-M2"],
  S1: [[1, 0, 0, 0, 0], 0, "one"], M1: [[1, -1, 1, 0, 0], 90, "O1"],
  J1: [[1, 1, 1, -1, 0], -90, "J1"], OO1: [[1, 2, 1, 0, 0], -90, "OO1"],
  RHO: [[1, -3, 3, -1, 0], 90, "O1"], "2Q1": [[1, -4, 1, 2, 0], 90, "O1"],
  MM: [[0, 1, 0, -1, 0], 0, "Mm"], MF: [[0, 2, 0, 0, 0], 0, "Mf"],
  MSF: [[0, 2, -2, 0, 0], 0, "-M2"], SA: [[0, 0, 1, 0, 0], 0, "one"],
  SSA: [[0, 0, 2, 0, 0], 0, "one"],
  M4: [[4, -4, 4, 0, 0], 0, "M2^2"], M6: [[6, -6, 6, 0, 0], 0, "M2^3"],
  M8: [[8, -8, 8, 0, 0], 0, "M2^4"], M3: [[3, -3, 3, 0, 0], 0, "M2^1.5"],
  S4: [[4, 0, 0, 0, 0], 0, "one"], S6: [[6, 0, 0, 0, 0], 0, "one"],
  MN4: [[4, -5, 4, 1, 0], 0, "M2^2"], MS4: [[4, -2, 2, 0, 0], 0, "M2"],
  MK3: [[3, -2, 3, 0, 0], -90, "M2K1"], "2MK3": [[3, -4, 3, 0, 0], 90, "M2^2/K1"],
};
export const TIDE_NAMES = Object.keys(TIDE_CONSTITUENTS);
// M1 is simplified: Schureman's M1 has its own node terms, which depend on
// the perigee; here it takes O1's, with a phase fitted to NOAA's own
// predictions. Its amplitude is a centimetre or two at most.
// Speed of a constituent in degrees per mean solar hour.
const ARG_SPEEDS = [15, 0.5490165, 0.0410686, 0.0046418, 0.0000020];
export const tideSpeed = (name) => TIDE_CONSTITUENTS[name][0].reduce((s, k, j) => s + k * ARG_SPEEDS[j], 0);
// V + u and f for every constituent at a time.
export function tideFactors(date) {
  const a = tideArguments(date), nod = tideNodal(a.N), n = nodeTerms(a, nod);
  const args = [a.T, a.s, a.h, a.p, a.p1];
  const out = {};
  for (const [name, [k, c, type]] of Object.entries(TIDE_CONSTITUENTS)) {
    const V = k.reduce((s, kj, j) => s + kj * args[j], c);
    let f, u;
    if (type === "-M2") { f = n.M2.f; u = -n.M2.u; }
    else if (type.startsWith("M2^")) {
      if (type === "M2^2/K1") { f = n.M2.f ** 2 * n.K1.f; u = 2 * n.M2.u - n.K1.u; }
      else { const e = parseFloat(type.slice(3)); f = n.M2.f ** e; u = e * n.M2.u; }
    } else if (type === "M2K1") { f = n.M2.f * n.K1.f; u = n.M2.u + n.K1.u; }
    else ({ f, u } = n[type]);
    out[name] = { f, Vu: mod360(V + u), speed: tideSpeed(name) };
  }
  return out;
}
// Height above mean sea level, in the units of the amplitudes, for a
// station's constituents [[name, amplitude, phase], ...]. The node
// factors change slowly, so a series can reuse one set: pass `ref`
// (tideFactors at a nearby time) and the arguments are advanced from it
// at each constituent's speed.
export function tideHeight(cons, date, ref) {
  const F = ref || tideFactors(date);
  const dh = ref ? (date - ref.at) / 3600000 : 0;
  let h = 0;
  for (const [name, A, G] of cons) {
    const c = F[name];
    if (!c) continue;
    h += c.f * A * Math.cos((c.Vu + c.speed * dh - G) * rad);
  }
  return h;
}
export function tideReference(date) {
  const F = tideFactors(date);
  F.at = date.getTime();
  return F;
}
// High and low waters between two times (amplitudes in metres): sample every 6 minutes, then
// refine each turning point by golden-section search to a few seconds.
export function tideExtremes(cons, from, to) {
  const step = 6 * 60000, out = [];
  let ref = tideReference(new Date((from.getTime() + to.getTime()) / 2));
  const H = (t) => tideHeight(cons, new Date(t), ref);
  let t0 = from.getTime(), h0 = H(t0), t1 = t0 + step, h1 = H(t1);
  for (let t2 = t1 + step; t2 <= to.getTime() + step; t2 += step) {
    const h2 = H(t2);
    if ((h1 > h0 && h1 >= h2) || (h1 < h0 && h1 <= h2)) {
      const high = h1 > h0, sgn = high ? -1 : 1;
      let a = t0, b = t2;
      const g = (Math.sqrt(5) - 1) / 2;
      let c = b - g * (b - a), d = a + g * (b - a), fc = sgn * H(c), fd = sgn * H(d);
      while (b - a > 2000) {
        if (fc < fd) { b = d; d = c; fd = fc; c = b - g * (b - a); fc = sgn * H(c); }
        else { a = c; c = d; fc = fd; d = a + g * (b - a); fd = sgn * H(d); }
      }
      const t = (a + b) / 2;
      if (t >= from.getTime() && t <= to.getTime()) out.push({ date: new Date(t), height: H(t), high });
    }
    t0 = t1; h0 = h1; t1 = t2; h1 = h2;
  }
  // A pause in the rise or fall can make a low and a high a few
  // millimetres apart; like NOAA's tables, drop such a pair (under 2 cm).
  for (let i = 0; i + 1 < out.length; i++) {
    if (Math.abs(out[i].height - out[i + 1].height) < 0.02) { out.splice(i, 2); i = Math.max(-1, i - 2); }
  }
  return out;
}
