import * as C from "./cycles.js";

const $ = (id) => document.getElementById(id);
const now = new Date();
const f = (v, d = 0) => v.toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORT = MONTHS.map((m) => m.slice(0, 3));
// An astronomical year (0 = 1 BC) as people write it.
const yr = (y) => (y > 0 ? `AD ${y}` : `${1 - y} BC`);
const yrPlain = (y) => (y > 0 ? `${y}` : `${1 - y} BC`);
const jul = (jdn, year = true) => { const d = C.julianFromJDN(jdn); return `${d.day} ${MONTHS[d.month - 1]}${year ? " " + yrPlain(d.year) : ""}`; };
const greg = (jdn) => new Date((jdn - 2440588) * 86400000).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
// An Egyptian date: "1 Thoth (I Akhet)", or "3rd day over" for the epagomenal days.
const ROM = ["I", "II", "III", "IV"];
const egy = (e) => e.month === 13 ? `day ${e.day} of the five over`
  : `${e.day} ${C.EGYPT_MONTHS[e.month - 1]} (${ROM[(e.month - 1) % 4]} ${C.EGYPT_SEASONS[Math.floor((e.month - 1) / 4)]} ${e.day})`;
const todayJDN = Math.floor(now.getTime() / 86400000) + 2440588;
const thisYear = now.getUTCFullYear();

const SITES = [
  ["Elephantine", 24.09, 32.89], ["Thebes", 25.70, 32.65], ["Memphis", 29.85, 31.25],
  ["Heliopolis", 30.13, 31.30], ["Alexandria", 31.20, 29.92], ["Athens", 37.97, 23.73], ["London", 51.51, -0.13],
];
let lat = 29.85, lon = 31.25, av = 10;
const MEMPHIS = [29.85, 31.25];
const FROM = -3000, TO = 2500;

// ---------- this year ----------
function today() {
  const e = C.egyptianFromJDN(todayJDN);
  const thothNow = todayJDN - e.doy, thothNext = thothNow + 365;
  const r = C.heliacalRising(thisYear, lat, lon, av);
  const rows = [
    ["Today in the Egyptian calendar", `${egy(e)}, year ${f(e.year)} of Nabonassar`],
    ["This Egyptian year began, 1 Thoth", greg(thothNow)],
    ["The next begins", greg(thothNext)],
  ];
  if (r) {
    const re = C.egyptianFromJDN(r.jdn);
    rows.push([`Sirius’s first rising at dawn this year`, greg(r.jdn)], ["The same day in the Julian calendar", jul(r.jdn)],
      ["And in the Egyptian", egy(re)],
      ["The Sun below the horizon as Sirius rises that morning", `${f(-r.sunAlt, 1)}°`]);
  } else {
    rows.push(["Sirius’s first rising at dawn this year", "none: from this latitude Sirius never rises, or never sets"]);
  }
  $("today").innerHTML = rows.map(([a, b], i) => `<tr${i === 3 ? ' class="hit"' : ""}><td>${a}</td><td class="r num">${b}</td></tr>`).join("");
  strip(e.doy, r ? C.egyptianFromJDN(r.jdn).doy : null, thothNow);
}

// The 365 days of the Egyptian year now running, with our months beneath.
function strip(doyToday, doyRise, thoth) {
  const W = 720, L = 10, R = 10, X = (d) => L + d / 365 * (W - L - R);
  let s = "";
  for (let m = 0; m < 13; m++) {
    const a = X(m * 30), b = X(Math.min(365, m * 30 + 30));
    s += `<rect class="box" x="${a}" y="40" width="${b - a}" height="34"/>`;
    if (m < 12) s += `<text x="${(a + b) / 2}" y="62" text-anchor="middle" style="font-size:10px">${C.EGYPT_MONTHS[m]}</text>`;
  }
  for (let k = 0; k < 3; k++) s += `<text x="${(X(k * 120) + X(k * 120 + 120)) / 2}" y="30" text-anchor="middle">${C.EGYPT_SEASONS[k]}</text><line class="axis" x1="${X(k * 120)}" x2="${X(k * 120)}" y1="18" y2="74"/>`;
  // Our months: where the 1st of each falls in this Egyptian year.
  for (let k = 0; k < 365; k++) {
    const d = new Date((thoth + k - 2440588) * 86400000);
    if (d.getUTCDate() === 1) s += `<line class="axis" x1="${X(k)}" x2="${X(k)}" y1="80" y2="90"/><text x="${X(k) + 3}" y="102" style="font-size:11px">${SHORT[d.getUTCMonth()]}</text>`;
  }
  s += `<line class="today" x1="${X(doyToday + 0.5)}" x2="${X(doyToday + 0.5)}" y1="36" y2="112"/><text class="tag" x="${X(doyToday + 0.5)}" y="126" text-anchor="middle">today</text>`;
  if (doyRise !== null) s += `<circle class="dot" cx="${X(doyRise + 0.5)}" cy="40" r="5"/><text class="tag" x="${X(doyRise + 0.5)}" y="14" text-anchor="middle">Sirius rises</text>`;
  $("strip").innerHTML = s;
  $("strip-cap").textContent = `The Egyptian year now running, its twelve months of thirty days and five days over, with the first of each of our months marked beneath. ${doyRise === null ? "" : `The dot is Sirius’s first rising at dawn this year, seen from ${place()}. In the year the calendar was made it would have stood at the left-hand end.`}`;
}

const place = () => { const s = SITES.find(([, a, b]) => a === lat && b === lon); return s ? s[0] : `${f(Math.abs(lat), 2)}° ${lat < 0 ? "S" : "N"}, ${f(Math.abs(lon), 2)}° ${lon < 0 ? "W" : "E"}`; };

// ---------- 5,500 years ----------
function drift() {
  const pts = [], returns = [];
  let prev = null;
  for (let y = FROM; y <= TO; y++) {
    const r = C.heliacalRising(y, lat, lon, av);
    if (!r) { prev = null; continue; }
    const e = C.egyptianFromJDN(r.jdn);
    pts.push([y, e.doy]);
    if (prev && e.doy < prev.doy - 300) returns.push({ y, jdn: r.jdn, e });
    prev = e;
  }
  const W = 720, H = 340, L = 64, R = 12, T = 12, B = 30;
  const X = (y) => L + (y - FROM) / (TO - FROM) * (W - L - R), Y = (d) => T + d / 365 * (H - T - B);
  let s = "";
  for (let m = 0; m <= 12; m++) {
    s += `<line class="${m % 4 ? "grid" : "axis"}" x1="${L}" x2="${W - R}" y1="${Y(m * 30)}" y2="${Y(m * 30)}"/>`;
    if (m < 12) s += `<text x="${L - 6}" y="${Y(m * 30 + 15) + 4}" text-anchor="end" style="font-size:11px">${C.EGYPT_MONTHS[m]}</text>`;
  }
  for (let y = -3000; y <= 2500; y += 500) {
    s += `<line class="grid" x1="${X(y)}" x2="${X(y)}" y1="${T}" y2="${H - B}"/><text x="${X(y)}" y="${H - B + 18}" text-anchor="middle">${y <= 0 ? `${-y || 1} ${y ? "BC" : "AD"}` : y}</text>`;
  }
  // Each year's rising as a dot; a line would draw the drops back to Thoth.
  s += pts.filter(([y]) => y % 4 === 0).map(([y, d]) => `<circle class="pt" cx="${X(y).toFixed(1)}" cy="${Y(d + 0.5).toFixed(1)}" r="1"/>`).join("");
  for (const r of returns) s += `<circle class="dot" cx="${X(r.y)}" cy="${Y(0.5)}" r="4"/><text class="tag" x="${X(r.y)}" y="${Y(0) + 22}" text-anchor="middle">${yr(r.y)}</text>`;
  s += `<line class="today" x1="${X(thisYear)}" x2="${X(thisYear)}" y1="${T}" y2="${H - B}"/>`;
  $("drift").innerHTML = s;
  $("drift-cap").textContent = `The Egyptian date of Sirius’s first rising at dawn, seen from ${place()} with an arc of vision of ${av}°, every fourth year from 3000 BC to AD 2500. Red dots mark the years it returned to 1 Thoth; the red line is now. Thoth runs along the top.`;
  $("returns").innerHTML = returns.map((r, i) => `<tr><td>${yr(r.y)}</td><td>${jul(r.jdn, false)}</td><td class="r num">${r.e.year < 0 ? "−" : ""}${f(Math.abs(r.e.year))}</td><td class="r num">${i ? f(r.y - returns[i - 1].y) : "—"}</td></tr>`).join("");
  $("returns-note").textContent = `In a calendar with no leap day the rising stays on 1 Thoth for four years running; the year given is the first of the four. Years are counted astronomically, so from 1 BC to AD 1 is one year. Years of Nabonassar before his era are counted back from it, the first year before it being 0.`;
}

// ---------- the Sothic year ----------
function years() {
  const rows = [];
  for (let y = -3000; y <= 2000; y += 1000) {
    const a = C.heliacalRising(y - 100, lat, lon, av), b = C.heliacalRising(y + 100, lat, lon, av);
    if (!a || !b) continue;
    const S = (b.frac - a.frac) / 200, dec = C.siriusPlace((C.jdnFromJulian(y, 1, 1) - 2451545) / 36525).dec;
    const cycle = S / (S - 365) * 365 / 365.25; // Julian years for the rising to lap the 365-day year
    rows.push([y, dec, S, (S - 365.25) * 1440, cycle]);
  }
  $("years").innerHTML = rows.map(([y, dec, S, m, c]) => `<tr><td>${yrPlain(y)}</td><td class="r num">−${f(-dec, 2)}°</td><td class="r num">${f(S, 4)}</td><td class="r num">${m < 0 ? "−" : ""}${f(Math.abs(m), 1)} min</td><td class="r num">${f(c)} years</td></tr>`).join("");
  const lo = Math.min(...rows.map((r) => r[4])), hi = Math.max(...rows.map((r) => r[4]));
  $("years-text").textContent = rows.length ? `So the cycle is not quite fixed. Because Sirius’s year is a little longer than 365¼ days, the rising comes a little later in the Julian calendar as the centuries pass, and laps the 365-day year in a little less than 1,460 Julian years: between ${f(lo)} and ${f(hi)} years here, at ${place()}. The returns in the table above are this many years apart, give or take a few years, because the rising moves in whole days and repeats a date for four years at a time. Wikipedia’s article on the Egyptian calendar gives about 1,457 years for perfect observation.` : "";
}

// ---------- latitude ----------
function latitude() {
  const W = 720, H = 300, L = 60, R = 16, T = 14, B = 36, Y0 = 20, Y1 = 42;
  const yr139 = 139, lo = C.jdnFromJulian(yr139, 7, 6), hi = C.jdnFromJulian(yr139, 8, 1);
  const X = (la) => L + (la - Y0) / (Y1 - Y0) * (W - L - R), Y = (j) => T + (hi - j) / (hi - lo) * (H - T - B);
  let s = "", d = "";
  for (let j = lo; j <= hi; j++) {
    const jd = C.julianFromJDN(j);
    if (jd.day % 5 === 0 || jd.day === 1) s += `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(j)}" y2="${Y(j)}"/><text x="${L - 6}" y="${Y(j) + 4}" text-anchor="end">${jd.day} ${SHORT[jd.month - 1]}</text>`;
  }
  for (let la = Y0; la <= Y1; la += 2) s += `<text x="${X(la)}" y="${H - B + 18}" text-anchor="middle">${la}°</text>`;
  s += `<text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle">latitude north</text>`;
  for (let la = Y0; la <= Y1 + 0.01; la += 0.5) {
    const r = C.heliacalRising(yr139, la, 31, av);
    if (r) d += `${d ? "L" : "M"}${X(la).toFixed(1)},${Y(r.frac + 1).toFixed(1)}`;
  }
  s += `<path class="line" d="${d}"/>`;
  for (const [n, la, lo2] of SITES.slice(0, 6)) {
    const r = C.heliacalRising(yr139, la, lo2, av);
    if (!r) continue;
    const up = n === "Heliopolis" || n === "Thebes";
    s += `<circle class="dot" cx="${X(la)}" cy="${Y(r.jdn)}" r="4"/><text class="tag" x="${X(la) + (up ? -6 : 6)}" y="${Y(r.jdn) + (up ? -8 : 14)}" text-anchor="${up ? "end" : "start"}">${n}, ${jul(r.jdn, false)}</text>`;
  }
  $("lat-chart").innerHTML = s;
  const a = C.heliacalRising(yr139, 24.09, 32.89, av), m = C.heliacalRising(yr139, 30.04, 31.24, av);
  $("lat-cap").textContent = `The Julian date of Sirius’s first rising at dawn in AD 139 with an arc of vision of ${av}°, by latitude (the line, at longitude 31° E), and at six ancient places (the dots). Here Cairo sees it ${f(m.jdn - a.jdn)} days after Aswan.`;
}

function all() {
  for (const b of $("places").querySelectorAll("button")) b.setAttribute("aria-pressed", String(+b.dataset.lat === lat && +b.dataset.lon === lon));
  for (const b of $("avs").querySelectorAll("button")) b.setAttribute("aria-pressed", String(+b.dataset.av === av));
  $("lat").value = lat; $("lon").value = lon;
  today();
  setTimeout(() => { drift(); years(); }, 0);
}

$("places").innerHTML = SITES.map(([n, la, lo]) => `<button type="button" data-lat="${la}" data-lon="${lo}">${n}</button>`).join(" ");
$("avs").innerHTML = [9, 10, 11].map((v) => `<button type="button" data-av="${v}">Arc of vision ${v}°</button>`).join(" ");
$("places").addEventListener("click", (ev) => {
  const b = ev.target.closest("button"); if (!b) return;
  lat = +b.dataset.lat; lon = +b.dataset.lon; all();
});
$("avs").addEventListener("click", (ev) => {
  const b = ev.target.closest("button"); if (!b) return;
  av = +b.dataset.av; all(); latitude();
});
for (const id of ["lat", "lon"]) $(id).addEventListener("change", () => {
  const a = parseFloat($("lat").value), o = parseFloat($("lon").value);
  if (Number.isFinite(a) && a >= -45 && a <= 65 && Number.isFinite(o) && o >= -180 && o <= 180) { lat = a; lon = o; all(); }
});
{
  const r = C.heliacalRising(139, ...MEMPHIS, 10);
  $("censorinus").textContent = `${jul(r.jdn)}, which was ${egy(C.egyptianFromJDN(r.jdn))}.`;
}
all();
latitude();
