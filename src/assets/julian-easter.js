import * as C from "./cycles.js";

const $ = (id) => document.getElementById(id);
const now = new Date();
const thisYear = now.getFullYear();
const DAY = 86400000;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORT = MONTHS.map((m) => m.slice(0, 3));
const toDate = (jdn) => new Date((jdn - 2440588) * DAY);
const greg = (jdn, year = false) => { const d = toDate(jdn); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${year ? " " + d.getUTCFullYear() : ""}`; };
const gregShort = (jdn) => { const d = toDate(jdn); return `${d.getUTCDate()} ${SHORT[d.getUTCMonth()]}`; };
const jul = (jdn) => { const d = C.julianFromJDN(jdn); return `${d.day} ${MONTHS[d.month - 1]}`; };
const gap = (Y) => (C.julianEaster(Y) - C.gregorianEaster(Y)) / 7;
const weeks = (w) => (w === 0 ? "the same day" : w === 1 ? "a week" : `${["", "", "two", "three", "four", "five"][w]} weeks`);
const f = (v, d = 0) => v.toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });
const todayJDN = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY) + 2440588;

// ---------- both Easters ----------
function both() {
  const rows = [];
  for (let Y = thisYear - 2; Y <= thisYear + 10; Y++) {
    const w = C.gregorianEaster(Y), e = C.julianEaster(Y), g = gap(Y);
    rows.push(`<tr${Y === thisYear ? ' class="hit"' : ""}><td class="num">${Y}</td><td>${gregShort(w)}</td><td>${gregShort(e)}</td><td>${jul(e).replace(/(March|April)/, (m) => m.slice(0, 3))}</td><td class="r">${g === 0 ? "—" : g === 1 ? "1 week" : `${g} weeks`}</td></tr>`);
  }
  $("both").innerHTML = rows.join("");
  let Y = thisYear;
  if (C.julianEaster(Y) < todayJDN) Y++;
  const e = C.julianEaster(Y);
  $("both-note").textContent = `The next Eastern Easter is on ${greg(e, true)}, in ${f(e - todayJDN)} days; it is ${gap(Y) === 0 ? "the same day as the Western" : `${weeks(gap(Y))} after the Western`}. Dates in the first two columns are ours (Gregorian); the fourth gives the Eastern Easter as the Julian calendar names it.`;
}

// ---------- the sums ----------
const RULES = [
  ["a", "Y mod 4", "place among the leap years"],
  ["b", "Y mod 7", "place in the week"],
  ["c", "Y mod 19", "place in the Moon’s round; the golden number is c + 1"],
  ["d", "(19c + 15) mod 30", "days from 21 March to the paschal full moon"],
  ["e", "(2a + 4b − d + 34) mod 7", "days on from the full moon to the Sunday, less one"],
  ["month", "(d + e + 114) div 31", "3 is March, 4 April"],
  ["day", "(d + e + 114) mod 31 + 1", "Julian"],
];
function show(Y) {
  if (!Number.isInteger(Y) || Y < 326 || Y > 9999) {
    $("answer").textContent = "Choose a year from 326 to 9999.";
    $("steps").innerHTML = "";
    return;
  }
  const s = C.julianEasterSteps(Y), jdn = C.julianEaster(Y);
  const j = C.julianFromJDN(jdn), lagDays = jdn - C.julianDayNumber(j.year, j.month, j.day);
  const rows = RULES.map(([k, rule, note]) =>
    `<tr><td>${k}</td><td>${rule} <span class="note">· ${note}</span></td><td class="num">${s[k]}</td></tr>`);
  rows.push(`<tr><td>+ ${lagDays}</td><td>the Julian calendar’s lag behind ours in ${Y} <span class="note">· days</span></td><td>${greg(jdn)}</td></tr>`);
  $("steps").innerHTML = rows.join("");
  $("answer").textContent = `Eastern Easter ${Y}: ${s.day} ${MONTHS[s.month - 1]}, Julian; ${greg(jdn)}, ours`;
}

// ---------- nineteen moons ----------
function moons() {
  const gnNow = C.julianEasterSteps(thisYear).golden, rows = [];
  for (let gn = 1; gn <= 19; gn++) {
    const Y = 2000 + ((gn - 1 - (2000 % 19)) % 19 + 19) % 19; // a year of the 2000s with this golden number
    const pfm = C.julianPaschalMoon(Y);
    let next = thisYear; while (C.julianEasterSteps(next).golden !== gn) next++;
    rows.push(`<tr${gn === gnNow ? ' class="hit"' : ""}><td class="num">${gn}</td><td>${jul(pfm)}</td><td>${greg(pfm)}</td><td class="num">${next}</td></tr>`);
  }
  $("moons").innerHTML = rows.join("");
}

// ---------- 532 years ----------
function hist() {
  const START = 1, N = 532, counts = new Map();
  for (let d = 22; d <= 31; d++) counts.set(300 + d, 0);
  for (let d = 1; d <= 25; d++) counts.set(400 + d, 0);
  let same = 0;
  for (let Y = START; Y < START + N; Y++) {
    const s = C.julianEasterSteps(Y);
    counts.set(s.month * 100 + s.day, counts.get(s.month * 100 + s.day) + 1);
  }
  // The check: every year from 1 to 3000 against the year 532 later.
  for (let Y = 1; Y <= 3000; Y++) {
    const a = C.julianEasterSteps(Y), b = C.julianEasterSteps(Y + 532);
    if (a.month === b.month && a.day === b.day) same++;
  }
  let shortest = 0;
  for (let p = 1; p <= 532 && !shortest; p++) {
    let ok = true;
    for (let Y = 1; Y <= 600 && ok; Y++) {
      const a = C.julianEasterSteps(Y), b = C.julianEasterSteps(Y + p);
      ok = a.month === b.month && a.day === b.day;
    }
    if (ok) shortest = p;
  }
  const W = 720, H = 280, L = 40, R = 8, T = 12, B = 40;
  const keys = [...counts.keys()], max = Math.max(...counts.values());
  const yMax = Math.ceil(max / 5) * 5, bw = (W - L - R) / keys.length;
  const y = (n) => T + (1 - n / yMax) * (H - T - B);
  const s0 = C.julianEasterSteps(thisYear), nowKey = s0.month * 100 + s0.day;
  let s = "";
  for (let n = 0; n <= yMax; n += 5) s += `<line class="${n ? "grid" : "axis"}" x1="${L}" x2="${W - R}" y1="${y(n)}" y2="${y(n)}"/><text x="${L - 6}" y="${y(n) + 4}" text-anchor="end">${n}</text>`;
  keys.forEach((k, i) => {
    const cls = k === nowKey ? "bar hit" : k < 400 ? "bar march" : "bar";
    s += `<rect class="${cls}" x="${(L + i * bw + 1).toFixed(1)}" y="${y(counts.get(k)).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${(y(0) - y(counts.get(k))).toFixed(1)}"><title>${k % 100} ${k < 400 ? "March" : "April"}: ${counts.get(k)} years</title></rect>`;
    const d = k % 100;
    if (d === 22 || d === 1 || d === 25 || d % 5 === 0) s += `<text x="${(L + i * bw + bw / 2).toFixed(1)}" y="${H - B + 16}" text-anchor="middle">${d}</text>`;
  });
  s += `<text x="${L + 5 * bw}" y="${H - 6}" text-anchor="middle">March, Julian</text><text x="${L + 22.5 * bw}" y="${H - 6}" text-anchor="middle">April, Julian</text>`;
  $("hist").innerHTML = s;
  const top = keys.filter((k) => counts.get(k) === max).map((k) => `${k % 100} ${k < 400 ? "March" : "April"}`);
  const low = Math.min(...counts.values());
  const lows = keys.filter((k) => counts.get(k) === low).map((k) => `${k % 100} ${k < 400 ? "March" : "April"}`);
  $("hist-cap").textContent = `How many of the 532 years of one cycle have their Eastern Easter on each Julian date, counted just now. This year’s date is red. The commonest ${top.length > 1 ? "are" : "is"} ${top.join(", ")} (${max} years each); the rarest ${lows.length > 1 ? "are" : "is"} ${lows.join(" and ")} (${low} each). Checked: ${f(same)} of the 3,000 years from AD 1 have the same Easter as the year 532 later, and no shorter period works: the shortest found is ${shortest} years.`;
}

// ---------- a week, or five ----------
function gaps() {
  const FROM = 1900, TO = 2099, W = 720, H = 210, L = 64, R = 18, T = 14, B = 34;
  const bw = (W - L - R) / (TO - FROM + 1), X = (Y) => L + (Y - FROM) * bw;
  const Y = (w) => T + (1 - w / 5) * (H - T - B);
  let s = "";
  for (let w = 0; w <= 5; w++) s += `<line class="${w ? "grid" : "axis"}" x1="${L}" x2="${W - R}" y1="${Y(w)}" y2="${Y(w)}"/><text x="${L - 6}" y="${Y(w) + 4}" text-anchor="end">${w} wk</text>`;
  for (let y = FROM; y <= TO + 1; y += 20) s += `<text x="${X(y)}" y="${H - B + 18}" text-anchor="middle">${y === 2100 ? 2100 : y}</text>`;
  const n = [0, 0, 0, 0, 0, 0], next = {};
  for (let y = FROM; y <= TO; y++) {
    const w = gap(y);
    n[w]++;
    if (y >= thisYear && next[w] === undefined) next[w] = y;
    const cls = y === thisYear ? "bar hit" : w >= 4 ? "bar" : "bar march";
    const h = w === 0 ? 2 : Y(0) - Y(w);
    s += `<rect class="${cls}" x="${(X(y) + 0.4).toFixed(1)}" y="${(Y(0) - h).toFixed(1)}" width="${Math.max(1, bw - 0.8).toFixed(2)}" height="${h.toFixed(1)}"><title>${y}: ${weeks(w)}</title></rect>`;
  }
  $("gaps").innerHTML = s;
  $("gaps-cap").textContent = `How many weeks the Eastern Easter falls after the Western in each year from ${FROM} to ${TO}, worked out just now. The tall black bars are the years of four and five weeks; this year is red.`;
  const total = TO - FROM + 1;
  $("counts").innerHTML = [0, 1, 4, 5].map((w) => `<tr><td>${w === 0 ? "On the same day" : `${weeks(w)[0].toUpperCase()}${weeks(w).slice(1)} later`}</td><td class="r num">${n[w]}</td><td class="r num">${f(n[w] / total * 100, 1)}%</td><td class="num">${next[w] ?? "—"}</td></tr>`).join("");
  $("counts-note").textContent = `No year in these two centuries has a gap of two or three weeks, or has the Eastern Easter first. Wikipedia gives about 30% for the same day and 44% for a week later; the counts here are for 1900–2099 only, and the shares shift slowly as the two calendars and their Moons drift apart.`;
}

// ---------- the drift ----------
// The Sun's ecliptic longitude of date (Meeus ch. 25, lower accuracy).
function sunLongitude(jd) {
  const t = (jd - 2451545) / 36525, RAD = Math.PI / 180;
  const L0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
  const M = (357.52911 + 35999.05029 * t - 0.0001537 * t * t) * RAD;
  const Cn = (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(M) + (0.019993 - 0.000101 * t) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  return ((L0 + Cn) % 360 + 360) % 360;
}
// The moment of the March equinox near the Julian 21 March of year Y (JD).
function marchEquinox(Y) {
  const j21 = C.jdnFromJulian(Y, 3, 21);
  let a = j21 - 60, b = j21 + 30; // the longitude passes 0 (from 359) once in this window
  const signed = (jd) => { const l = sunLongitude(jd); return l > 180 ? l - 360 : l; };
  for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (signed(m) < 0) a = m; else b = m; }
  return (a + b) / 2;
}
// The mean full moon nearest a JD.
function meanFullNear(jd) {
  const k = Math.round((jd - 2451550.1) / C.SYNODIC_MONTH - 0.5) + 0.5;
  return C.meanPhaseJDE(k);
}
function drift() {
  const FROM = 304, TO = 3002, W = 720, H = 300, L = 46, R = 14, T = 14, B = 34;
  const pts = [];
  for (let y0 = FROM; y0 + 19 <= TO; y0 += 19) {
    let eq = 0, moon = 0;
    for (let y = y0; y < y0 + 19; y++) {
      eq += (C.jdnFromJulian(y, 3, 21) - 0.5) - marchEquinox(y); // the start of the table's 21 March, after the moment of equinox
      const p = C.julianPaschalMoon(y);
      moon += p - meanFullNear(p);
    }
    pts.push({ y: y0 + 9.5, eq: eq / 19, moon: moon / 19 });
  }
  const lo = Math.floor(Math.min(...pts.map((p) => Math.min(p.eq, p.moon)))), hi = Math.ceil(Math.max(...pts.map((p) => Math.max(p.eq, p.moon))));
  const X = (y) => L + (y - FROM) / (TO - FROM) * (W - L - R), Y = (d) => T + (hi - d) / (hi - lo) * (H - T - B);
  let s = "";
  for (let d = lo; d <= hi; d += 2) s += `<line class="${d === 0 ? "axis" : "grid"}" x1="${L}" x2="${W - R}" y1="${Y(d)}" y2="${Y(d)}"/><text x="${L - 6}" y="${Y(d) + 4}" text-anchor="end">${d > 0 ? "+" : ""}${d}</text>`;
  for (let y = 500; y <= 3000; y += 500) s += `<line class="grid" x1="${X(y)}" x2="${X(y)}" y1="${T}" y2="${H - B}"/><text x="${X(y)}" y="${H - B + 18}" text-anchor="middle">${y}</text>`;
  const path = (k) => pts.map((p, i) => `${i ? "L" : "M"}${X(p.y).toFixed(1)},${Y(p[k]).toFixed(1)}`).join("");
  s += `<path class="line" d="${path("eq")}"/><path class="line thin" d="${path("moon")}"/>`;
  const e = pts.at(-1);
  s += `<text x="${X(e.y) - 4}" y="${Y(e.eq) - 8}" text-anchor="end">21 March after the equinox</text>`;
  const m1 = pts.find((p) => p.y > 1100);
  s += `<text x="${X(m1.y)}" y="${Y(m1.moon) - 10}">table’s full moon after the mean one</text>`;
  s += `<line class="today" x1="${X(thisYear)}" x2="${X(thisYear)}" y1="${T}" y2="${H - B}"/>`;
  $("drift").innerHTML = s;
  // Least-squares slopes, in years per day.
  const slope = (k) => {
    const n = pts.length, mx = pts.reduce((a, p) => a + p.y, 0) / n, my = pts.reduce((a, p) => a + p[k], 0) / n;
    return pts.reduce((a, p) => a + (p.y - mx) * (p[k] - my), 0) / pts.reduce((a, p) => a + (p.y - mx) ** 2, 0);
  };
  const sEq = 1 / slope("eq"), sMoon = 1 / slope("moon");
  const here = pts.reduce((a, p) => (Math.abs(p.y - thisYear) < Math.abs(a.y - thisYear) ? p : a));
  $("drift-cap").textContent = `Days by which the Julian table runs late, averaged over each nineteen-year round from ${FROM} to ${TO - 1}. The heavy line is the start of the table’s 21 March after the moment of the March equinox; the light line is the table’s paschal full moon (counted at noon of its day) after the mean full moon nearest it. The red line is now.`;
  $("drift-text").textContent = `Fitted to straight lines, the table’s equinox falls behind by a day every ${f(sEq)} years and its full moon by a day every ${f(sMoon)} years. In the round nearest now, the table’s 21 March begins ${f(here.eq, 1)} days after the equinox and its full moons stand ${f(here.moon, 1)} days after the mean ones. Where each line starts matters less than its slope: the full moon line measures from the middle of the table’s day, and an ecclesiastical full moon was never meant to be the moment of opposition. The equinox is from the low-accuracy solar formula used across this almanac, and the full moons are mean ones, so each point is good to a few hours, not minutes.`;
}

$("year").value = thisYear;
$("year").addEventListener("input", (e) => show(Number(e.target.value)));
show(thisYear);
both();
moons();
hist();
gaps();
drift();
