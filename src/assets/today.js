import * as C from "./cycles.js";
import { STATIONS } from "./tide-stations.js";

const now = new Date();
const $ = (id) => document.getElementById(id);
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

$("today-date").textContent = `${DAYS[now.getDay()]}, ${C.fmtDate(now)}`;

// The Moon
const phase = C.moonPhase(now);
const age = C.moonAge(now);
$("moon-pic").innerHTML = C.moonSVG(phase, 84);
$("moon-name").textContent = C.phaseName(phase);
$("moon-age").textContent = `${age.toFixed(1)} days old, ${Math.round(C.moonIllumination(phase) * 100)}% lit`;
const full = C.nextPhase(now, 0.5), newm = C.nextPhase(now, 0);
const [first, second] = full < newm ? [["Full", full], ["New", newm]] : [["New", newm], ["Full", full]];
$("moon-next").textContent =
  `${first[0]} moon on ${C.fmtDate(first[1], { year: false })}; ${second[0].toLowerCase()} on ${C.fmtDate(second[1], { year: false })}.`;
const ecl = C.eclipsesFrom(now, 1)[0];

// Daylight
const lat = C.savedLatitude();
const len = C.dayLength(now, lat);
const yesterday = C.dayLength(new Date(now - 86400000), lat);
$("day-len").textContent = len === 0 ? "No sunrise" : len === 24 ? "No sunset" : C.fmtHours(len);
$("day-where").textContent = `at ${Math.abs(lat).toFixed(1)}° ${lat >= 0 ? "north" : "south"}`;
const diff = Math.round((len - yesterday) * 60 * 10) / 10;
$("day-trend").textContent = Math.abs(diff) < 0.1
  ? "About the same as yesterday."
  : `${Math.abs(diff).toFixed(1)} minutes ${diff > 0 ? "longer" : "shorter"} than yesterday.`;

// The season
const mark = C.nextSeasonMark(now);
const n = C.daysUntil(mark.date, now);
$("season-name").textContent = mark.name;
$("season-when").textContent = `${C.fmtDate(mark.date)} at ${C.fmtTime(mark.date)}, in ${n} day${n === 1 ? "" : "s"}`;
let y = now.getFullYear();
let e = C.easter(y);
if (e < new Date(now.getFullYear(), now.getMonth(), now.getDate())) e = C.easter(++y);
$("easter-next").textContent = `Next Easter (Western): ${C.fmtDate(e, { utc: true })}.`;

// ---------- The almanac for today ----------
// One row per chapter, filled from the same functions as the chapters.
// Each row is worked separately, so one failure leaves the rest standing.
const DAY = 86400000;
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
// A date, with its year only when that is not this year, and "in N days".
const when = (d, { utc = false, count = true } = {}) => {
  const y = utc ? d.getUTCFullYear() : d.getFullYear();
  const s = C.fmtDate(d, { year: y !== now.getFullYear(), utc });
  if (!count) return s;
  const n = utc ? Math.round((d - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / DAY) : C.daysUntil(d, now);
  const soon = n <= 7;
  const tail = n <= 0 ? "today" : n === 1 ? "tomorrow" : `in ${plural(n, "day")}`;
  return soon ? `${s}, <span class="soon">${tail}</span>` : `${s}, ${tail}`;
};
const deg = (v, d = 1) => `${Math.abs(v).toFixed(d)}°`;
function row(key, fill) {
  const tr = $(`l-${key}`);
  if (!tr) return;
  try {
    const [a, b] = fill();
    tr.querySelector(".now").innerHTML = a;
    tr.querySelector(".next").innerHTML = b;
  } catch (err) {
    tr.querySelector(".now").textContent = "Could not be worked out in this browser.";
    tr.querySelector(".next").textContent = "";
  }
}
const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())); // today's date, as UTC midnight
const hereLat = Math.max(-65, Math.min(65, lat));
let hereLon = -0.13;
try {
  const v = parseFloat(localStorage.getItem("longitude"));
  if (Number.isFinite(v) && v >= -180 && v <= 180) hereLon = v;
} catch (_) { /* storage unavailable */ }
const place = `${deg(hereLat)} ${hereLat < 0 ? "S" : "N"}, ${deg(hereLon)} ${hereLon < 0 ? "W" : "E"}`;

row("moon", () => [
  `${C.phaseName(phase)}, day ${Math.floor(age) + 1} of a month of 29.53`,
  `${first[0]} moon ${when(first[1])}`,
]);

row("daylight", () => {
  const sols = [90, 270].map((lon) => ({ lon, date: C.nextSunLongitude(now, lon) })).sort((a, b) => a.date - b.date);
  const s = sols[0], longest = (s.lon === 90) === (lat >= 0);
  return [
    `${$("day-len").textContent} of daylight at ${deg(lat)} ${lat >= 0 ? "N" : "S"}`,
    `The ${longest ? "longest" : "shortest"} day there, at the ${s.lon === 90 ? "June" : "December"} solstice, ${when(s.date)}`,
  ];
});

row("easter", () => {
  const Y = now.getFullYear(), e0 = C.easter(Y), past = e0 < todayUTC;
  return [
    `Easter ${Y} ${past ? "was" : "is"} on ${C.fmtDate(e0, { utc: true, year: false })}`,
    `Easter ${y}: ${when(e, { utc: true })}`,
  ];
});

row("eclipses", () => {
  const [last] = C.eclipsesFrom(new Date(now - 200 * DAY), 8).filter((x) => x.date < now).slice(-1);
  const body = (x) => `${x.kind} eclipse of the ${x.solar ? "Sun" : "Moon"}`;
  return [
    last ? `The last was ${/^[aeiou]/.test(last.kind) ? "an" : "a"} ${body(last)}, ${C.fmtDate(last.date, { year: last.date.getFullYear() !== now.getFullYear() })}` : "",
    `${/^[aeiou]/.test(ecl.kind) ? "An" : "A"} ${body(ecl)}, ${when(ecl.date)}, saros ${C.sarosNumber(ecl.k)}`,
  ];
});

row("calendar", () => {
  const Y = now.getFullYear(), leap = C.isLeapGregorian(Y);
  const doy = Math.round((todayUTC - Date.UTC(Y, 0, 1)) / DAY) + 1;
  let L = Y;
  while (!C.isLeapGregorian(L) || new Date(Date.UTC(L, 1, 29)) < todayUTC) L++;
  let skip = Math.ceil((Y + 1) / 100) * 100;
  while (C.isLeapGregorian(skip)) skip += 100;
  return [
    `Day ${doy} of ${leap ? 366 : 365}; ${Y} is a ${leap ? "leap" : "common"} year`,
    `29 February ${L}, ${when(new Date(Date.UTC(L, 1, 29)), { utc: true }).replace(/^[^,]+, /, "")}; the next year divisible by four without one is ${skip}`,
  ];
});

row("hebrew", () => {
  const h = C.hebrewFromDate(todayUTC), leap = C.isLeapHebrew(h.year);
  // The festivals the chapter's calendar sets, as day of a named month.
  const FEASTS = [["Rosh Hashanah", "Tishri", 1], ["Yom Kippur", "Tishri", 10], ["Sukkot", "Tishri", 15], ["Hanukkah", "Kislev", 25],
    ["Purim", "Adar", 14], ["Passover", "Nisan", 15], ["Shavuot", "Sivan", 6]];
  const dateOf = (Y, name, d) => {
    const ms = C.hebrewMonths(Y), i = ms.findIndex((m) => m.name === name || (name === "Adar" && m.name === "Adar II"));
    return new Date(C.roshHashanah(Y).getTime() + (ms.slice(0, i).reduce((s, m) => s + m.days, 0) + d - 1) * DAY);
  };
  const next = [h.year, h.year + 1].flatMap((Y) => FEASTS.map(([f, m, d]) => ({ f, m, d, date: dateOf(Y, m, d), leap: C.isLeapHebrew(Y) })))
    .filter((x) => x.date > todayUTC).sort((a, b) => a.date - b.date)[0];
  const mName = next.m === "Adar" && next.leap ? "Adar II" : next.m;
  return [
    `${h.day} ${h.name} ${h.year}, year ${C.hebrewCycleYear(h.year)} of the nineteen, a ${leap ? "leap" : "common"} year of ${C.hebrewYearLength(h.year)} days`,
    `${next.f}, ${next.d} ${mName}: ${when(next.date, { utc: true })}`,
  ];
});

row("islamic", () => {
  const h = C.islamicFromDate(todayUTC);
  const MARKS = [["the new year", 1, 1], ["Ramadan begins", 9, 1], ["Eid al-Fitr", 10, 1], ["Eid al-Adha", 12, 10]];
  const next = [h.year, h.year + 1].flatMap((Y) => MARKS.map(([f, m, d]) => ({ f, Y, m, d, date: C.islamicToDate(Y, m, d) })))
    .filter((x) => x.date > todayUTC).sort((a, b) => a.date - b.date)[0];
  return [
    `${h.day} ${C.ISLAMIC_MONTHS[h.month - 1]} ${h.year} by the table, year ${C.islamicCycleYear(h.year)} of the thirty`,
    `${next.f[0].toUpperCase()}${next.f.slice(1)}, ${next.d} ${C.ISLAMIC_MONTHS[next.m - 1]} ${next.Y}: ${when(next.date, { utc: true })}, by the table; sighting can move it a day`,
  ];
});

row("week", () => {
  const RULER = ["the Sun", "the Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
  const w = C.isoWeek(now.getFullYear(), now.getMonth() + 1, now.getDate());
  // Monday of week 1 of the next ISO year: the Monday on or before 4 January.
  const jan4 = new Date(Date.UTC(w.year + 1, 0, 4)), mon = new Date(jan4 - ((jan4.getUTCDay() + 6) % 7) * DAY);
  return [
    `${DAYS[now.getDay()]}, the day of ${RULER[now.getDay()]}; ${w.year}-W${String(w.week).padStart(2, "0")}-${w.dow}`,
    `Week 1 of ${w.year + 1} begins on Monday ${when(mon, { utc: true })}`,
  ];
});

// The five planets now and over the coming year (the elements hold to 2050).
const PL = C.NAKED_EYE;
const yearOn = new Date(now.getTime() + 400 * DAY);
row("planets", () => {
  const g = Object.fromEntries(PL.map((p) => [p, C.planetFromEarth(p, now)]));
  const list = (ps) => ps.length ? ps.join(", ") : "none";
  const eve = PL.filter((p) => g[p].elong >= 12 && g[p].east), morn = PL.filter((p) => g[p].elong >= 12 && !g[p].east), lost = PL.filter((p) => g[p].elong < 12);
  const ev = PL.flatMap((p) => C.planetEvents(p, now, yearOn).map((e) => ({ p, ...e }))).sort((a, b) => a.date - b.date)[0];
  return [
    `Evening: ${list(eve)}. Morning: ${list(morn)}.${lost.length ? ` Too near the Sun: ${list(lost)}.` : ""}`,
    ev ? `${ev.p} at ${ev.kind}, ${when(ev.date)}` : "—",
  ];
});

row("retrograde", () => {
  const back = PL.flatMap((p) => C.retrogrades(p, now, now).filter((r) => r.start <= now && r.end > now).map((r) => ({ p, ...r })));
  const st = PL.flatMap((p) => C.planetStations(p, now, yearOn).map((s) => ({ p, ...s }))).sort((a, b) => a.date - b.date)[0];
  return [
    back.length ? back.map((r) => `${r.p} is running backwards until ${C.fmtDate(r.end, { year: r.end.getFullYear() !== now.getFullYear() })}`).join("; ")
      : "All five are moving east among the stars",
    st ? `${st.p} stops and turns ${st.kind === "retrograde" ? "west" : "east again"}, ${when(st.date)}` : "—",
  ];
});

row("standstill", () => {
  const ex = C.moonExtremes(now, new Date(now.getTime() + 27.4 * DAY));
  const n = ex.find((x) => x.north), s = ex.find((x) => !x.north);
  const M = C.nextNodeAt(now, 0), m = C.nextNodeAt(now, 180), major = M < m, d = major ? M : m;
  const month = d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  return [
    `This month the Moon reaches ${deg(n.decl)} north and ${deg(s.decl)} south`,
    `The ${major ? "major" : "minor"} standstill, about ${month}, in ${((d - now) / DAY / 365.25).toFixed(1)} years`,
  ];
});

row("perigee", () => {
  const km = C.moonDistance(now);
  const p = C.moonApsides(now, new Date(now.getTime() + 30 * DAY)).find((x) => x.perigee);
  const f0 = (v) => Math.round(v).toLocaleString("en");
  return [
    `${f0(km)} km away, ${C.moonDiameter(km).toFixed(1)}′ across`,
    `Perigee, ${f0(p.km)} km: ${when(p.date)}`,
  ];
});

row("crescent", () => {
  const k = C.nextPhaseK(new Date(now.getTime() - 3 * DAY), 0), conj = C.truePhase(k);
  const first = C.crescentEvenings(conj, hereLat, hereLon, 4).find(C.crescentSeen);
  const evening = (d) => C.fmtDate(d, { year: d.getUTCFullYear() !== now.getFullYear(), utc: true });
  return [
    `The ${conj < now ? "latest" : "next"} new moon: ${C.fmtDate(conj, { year: false })} at ${C.fmtTime(conj)}`,
    first ? `First crescent to the eye at ${place}, by Yallop’s test: the evening of ${evening(first.d)}`
      : `At ${place}, none of the first four evenings gives the eye a fair chance`,
  ];
});

row("sirius", () => {
  const ROM = ["I", "II", "III", "IV"];
  const egy = (x) => x.month === 13 ? `day ${x.day} of the five over` : `${x.day} ${C.EGYPT_MONTHS[x.month - 1]} (${ROM[(x.month - 1) % 4]} ${C.EGYPT_SEASONS[Math.floor((x.month - 1) / 4)]})`;
  const jdn = Math.floor(todayUTC / DAY) + 2440588, e = C.egyptianFromJDN(jdn);
  let r = C.heliacalRising(now.getFullYear(), 29.85, 31.25);
  if (r && r.jdn < jdn) r = C.heliacalRising(now.getFullYear() + 1, 29.85, 31.25);
  const g = new Date((r.jdn - 2440588) * DAY);
  return [
    `${egy(e)}, year ${e.year.toLocaleString("en")} of Nabonassar`,
    `Sirius’s first dawn rising at Memphis: ${when(g, { utc: true })}, ${egy(C.egyptianFromJDN(r.jdn))}`,
  ];
});
row("coptic", () => {
  const jdn = Math.floor(todayUTC / DAY) + 2440588;
  const c = C.alexandrianFromJDN(C.COPTIC_EPOCH, jdn), e = C.alexandrianFromJDN(C.ETHIOPIAN_EPOCH, jdn);
  const name = c.month === 13 ? "Pi Kogi Enavot" : C.COPTIC_MONTHS[c.month - 1];
  const next = C.alexandrianYearStart(C.COPTIC_EPOCH, c.year + 1);
  return [
    `${c.day} ${name} ${c.year} (Coptic); ${e.day} ${C.ETHIOPIAN_MONTHS[e.month - 1]} ${e.year} (Ethiopian), the ${C.EVANGELISTS[e.year % 4]} year`,
    `New Year, 1 Thout and 1 Meskerem ${c.year + 1} and ${e.year + 1}: ${when(new Date((next - 2440588) * DAY), { utc: true })}`,
  ];
});
row("julian-easter", () => {
  const Y = now.getFullYear(), jdnNow = Math.floor(todayUTC / DAY) + 2440588;
  const gapOf = (y) => (C.julianEaster(y) - C.gregorianEaster(y)) / 7;
  const later = (w) => (w === 0 ? "the same day as the Western" : w === 1 ? "a week after the Western" : `${w} weeks after the Western`);
  const e0 = C.julianEaster(Y), past = e0 < jdnNow;
  const y = past ? Y + 1 : Y, e = C.julianEaster(y);
  const d = (j) => new Date((j - 2440588) * DAY);
  return [
    `The Eastern Easter ${Y} ${past ? "was" : "is"} on ${C.fmtDate(d(e0), { utc: true, year: false })}, ${later(gapOf(Y))}`,
    `Eastern Easter ${y}: ${when(d(e), { utc: true })}, ${later(gapOf(y))}`,
  ];
});
row("julian-period", () => {
  const Y = now.getFullYear(), ch = C.character(Y), jdn = Math.floor(todayUTC / DAY) + 2440588;
  const next = Math.ceil((jdn + 1) / 1000) * 1000;
  return [
    `${Y} is year ${C.julianPeriodYear(Y).toLocaleString("en")} of the period: indiction ${ch.indiction}, lunar cycle ${ch.lunar}, solar cycle ${ch.solar}; today is Julian day ${jdn.toLocaleString("en")}`,
    `Julian day ${next.toLocaleString("en")}: ${when(new Date((next - 2440588) * DAY), { utc: true })}`,
  ];
});
row("revised-julian", () => {
  const Y = now.getFullYear(), part = Date.UTC(2800, 1, 29);
  return [
    `${Y} is ${C.isLeapRevised(Y) ? "a leap year" : "a common year"}, and today the same date, in the Revised Julian calendar as in ours; the Julian runs ${C.julianLag(Y)} days behind`,
    `The two part on our 29 February 2800, in ${Math.round((part - todayUTC) / DAY).toLocaleString("en")} days`,
  ];
});
row("tides", () => {
  let st = STATIONS[0];
  try { st = STATIONS.find((x) => x.id === localStorage.getItem("tide-station")) || st; } catch (_) { /* storage unavailable */ }
  const zone = { EST: "America/New_York", CST: "America/Chicago", PST: "America/Los_Angeles", HAST: "Pacific/Honolulu" }[st.tz] || "UTC";
  const h = C.tideHeight(st.c, now), up = C.tideHeight(st.c, new Date(now.getTime() + 300000)) > h;
  const hw = C.tideExtremes(st.c, now, new Date(now.getTime() + DAY)).find((e) => e.high);
  const t = hw.date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: zone });
  const mins = Math.round((hw.date - now) / 60000);
  return [
    `At ${st.name}, ${h < 0 ? "−" : ""}${Math.abs(h).toFixed(2)} m against mean sea level and ${up ? "rising" : "falling"}`,
    `High water there at ${t} local time, ${mins < 60 ? `in ${plural(mins, "minute")}` : `in ${Math.floor(mins / 60)} h ${mins % 60} min`}, ${hw.height < 0 ? "−" : ""}${Math.abs(hw.height).toFixed(2)} m`,
  ];
});
