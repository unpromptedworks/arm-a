import * as C from "./cycles.js";

const $ = (id) => document.getElementById(id);
const DAY = 86400000, HOUR = 3600000;
const now = new Date();
const f = (v, d = 0) => v.toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });
const sg = (v, d) => (v < 0 ? "−" : "+") + f(Math.abs(v), d);
const deg = (v, d = 1) => `${f(v, d)}°`;
const utc = { timeZone: "UTC" };
const day = (d) => d.toLocaleDateString("en-GB", { ...utc, weekday: "short", day: "numeric", month: "short" });
const dayY = (d) => d.toLocaleDateString("en-GB", { ...utc, day: "numeric", month: "short", year: "numeric" });
const hm = (d) => d.toLocaleTimeString("en-GB", { ...utc, hour: "2-digit", minute: "2-digit" });
const when = (d) => `${dayY(d)}, ${hm(d)}`;
const place = (lat, lon) => `${f(Math.abs(lat), 2)}° ${lat < 0 ? "S" : "N"}, ${f(Math.abs(lon), 2)}° ${lon < 0 ? "W" : "E"}`;

// The local calendar day at a longitude, as a UTC midnight Date.
const localDay = (t, lon) => {
  const d = new Date(t + (lon / 15) * HOUR);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

const PLACES = [
  ["Mecca", 21.42, 39.83], ["Rabat", 34.02, -6.84], ["Cairo", 30.04, 31.24], ["Istanbul", 41.01, 28.98],
  ["Karachi", 24.86, 67.0], ["Jakarta", -6.2, 106.85], ["London", 51.51, -0.13], ["New York", 40.71, -74.01],
  ["Cape Town", -33.92, 18.42], ["Sydney", -33.87, 151.21], ["Lima", -12.05, -77.04], ["Tokyo", 35.68, 139.69],
];

let lat = C.savedLatitude(21.42), lon = 39.83;
try {
  const v = parseFloat(localStorage.getItem("longitude"));
  if (Number.isFinite(v) && v >= -180 && v <= 180) lon = v;
} catch (_) { /* storage unavailable */ }
lat = Math.max(-65, Math.min(65, lat));

// The new moon to look after: the latest, if it is under three days old, or else the next.
const kNow = C.nextPhaseK(new Date(now.getTime() - 3 * DAY), 0);
const conj = C.truePhase(kNow);

// The evenings after a conjunction at a place, from its local day on.
function evenings(conjDate, lat, lon, n) {
  const d0 = localDay(conjDate.getTime(), lon);
  const out = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(d0.getTime() + i * DAY);
    const e = C.crescentEvening(d, lat, lon);
    out.push({ d, e, before: !e || e.sunset < conjDate });
  }
  return out;
}
const seen = (r) => r.e && !r.before && !r.e.moonFirst && (r.e.cls.code === "A" || r.e.cls.code === "B");

// ---------- the bands ----------
$("bands").innerHTML = C.YALLOP.map((b, i) => {
  const hi = i === 0 ? null : C.YALLOP[i - 1].min;
  const range = i === 0 ? `q > ${sg(b.min, 3)}` : b.min === -Infinity ? `q ≤ ${sg(hi, 3)}` : `${sg(hi, 3)} ≥ q > ${sg(b.min, 3)}`;
  return `<tr><td>${b.code}</td><td class="num">${range}</td><td>${b.text}</td></tr>`;
}).join("");

// ---------- the evenings ----------
function drawEvenings() {
  const rows = evenings(conj, lat, lon, 4);
  const first = rows.find(seen);
  $("next-text").textContent = `The ${conj < now ? "latest" : "next"} new moon, the moment the Moon passes the Sun in longitude, is at ${when(conj)} UT. ` +
    `These are the four evenings from that day at ${place(lat, lon)}. ` +
    (first ? `By the q-test the crescent is first visible to the eye on the evening of ${day(first.d)}, ${f((first.e.sunset - conj) / HOUR, 0)} hours after the new moon.`
      : "None of them gives the eye a fair chance.");
  $("evenings").innerHTML = rows.map((r) => {
    const { d, e } = r;
    if (!e) return `<tr><td>${day(d)}</td><td colspan="8">The Sun does not set.</td></tr>`;
    const age = (e.sunset - conj) / HOUR;
    const lead = `<td>${day(d)}</td><td class="r num">${hm(e.sunset)}</td><td class="r num">${sg(age, 1)} h</td>`;
    if (r.before) return `<tr>${lead}<td colspan="6">Before the new moon.</td></tr>`;
    if (e.moonFirst) return `<tr>${lead}<td colspan="6">The Moon sets before the Sun.</td></tr>`;
    return `<tr${r === first ? ' class="hit"' : ""}>${lead}<td class="r num">${f(e.lag)} m</td><td class="r num">${deg(e.arcl)}</td><td class="r num">${deg(e.arcv)}</td><td class="r num">${f(e.w, 2)}′</td><td class="r num">${sg(e.q, 3)}</td><td>${e.cls.code}, ${e.cls.text.toLowerCase()}</td></tr>`;
  }).join("");
  drawWest(rows);
  drawWork(rows.find((r) => r.e && !r.before && !r.e.moonFirst));
}

// ---------- the western sky ----------
function drawWest(rows) {
  const W = 720, H = 320, L = 40, R = 14, T = 16, B = 34;
  const ok = rows.filter((r) => r.e && !r.before && !r.e.moonFirst);
  if (!ok.length) { $("west").innerHTML = ""; $("west-cap").textContent = "The Moon sets before the Sun on all four evenings."; return; }
  const sunAz = ok.reduce((s, r) => s + r.e.sky.sun.az, 0) / ok.length;
  const az0 = Math.round(sunAz) - 40, az1 = az0 + 80;
  const top = Math.max(20, Math.ceil(Math.max(...ok.map((r) => r.e.sky.moon.alt)) / 5) * 5 + 5), bot = Math.min(-10, Math.floor((Math.min(...ok.map((r) => r.e.sky.sun.alt)) - 2) / 5) * 5);
  const X = (az) => L + (az - az0) / (az1 - az0) * (W - L - R);
  const Y = (h) => T + (top - h) / (top - bot) * (H - T - B);
  let s = "";
  for (let h = bot; h <= top; h += 5) {
    s += `<line class="${h ? "grid" : "axis"}" x1="${L}" x2="${W - R}" y1="${Y(h).toFixed(1)}" y2="${Y(h).toFixed(1)}"/><text x="${L - 6}" y="${(Y(h) + 4).toFixed(1)}" text-anchor="end">${h < 0 ? "−" : ""}${Math.abs(h)}°</text>`;
  }
  const compass = { 180: "S", 225: "SW", 270: "W", 315: "NW", 360: "N" };
  for (let a = Math.ceil(az0 / 10) * 10; a <= az1; a += 10) {
    const x = X(a).toFixed(1);
    s += `<line class="grid" x1="${x}" x2="${x}" y1="${T}" y2="${H - B}"/><text x="${x}" y="${H - 16}" text-anchor="middle">${compass[a] || `${a}°`}</text>`;
  }
  s += `<text x="${W - R}" y="${(Y(0) - 6).toFixed(1)}" text-anchor="end">horizon</text>`;
  ok.forEach((r, i) => {
    const { sun, moon } = r.e.sky;
    const sx = X(sun.az), sy = Y(sun.alt), mx = X(moon.az), my = Y(moon.alt);
    s += `<line class="line ref" x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}"/>`;
    s += `<circle class="dot${r.e.cls.code <= "B" ? "" : " ink"}" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3"/>`;
    // The Moon, its lit limb turned toward the Sun.
    const rr = 7, ang = Math.atan2(sy - my, sx - mx);
    const lit = Math.max(0.12, (1 - Math.cos(r.e.arcl * Math.PI / 180)) / 2) * 2 * rr; // width of the lit part, exaggerated when thin
    s += `<g transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${(ang * 180 / Math.PI).toFixed(1)})">` +
      `<circle r="${rr}" class="moondark"/><path class="moonlit" d="M0 ${-rr} A${rr} ${rr} 0 0 1 0 ${rr} A${(rr - lit).toFixed(2)} ${rr} 0 0 ${lit < rr ? 0 : 1} 0 ${-rr} Z"/></g>`;
    s += `<text class="${r.e.cls.code <= "B" ? "tag" : ""}" x="${mx.toFixed(1)}" y="${(my - 12).toFixed(1)}" text-anchor="middle">${day(r.d)} · ${r.e.cls.code}</text>`;
  });
  $("west").innerHTML = s;
  $("west-cap").textContent = `The western sky at ${place(lat, lon)} at the best time of each evening: the Moon, its lit side toward the Sun, and the Sun below the horizon, joined by a dashed line, one pair for each evening. Altitudes are geocentric, without the air. The crescent is drawn thicker than it is; at these ages it is a fraction of a minute of arc wide. Letters are Yallop’s bands.`;
}

// ---------- the working ----------
function drawWork(r) {
  if (!r) { $("work").innerHTML = ""; $("work-text").textContent = ""; return; }
  const e = r.e, s = e.sky;
  const sd = 0.27245 * s.parallax * 60, sdT = sd * (1 + Math.sin(s.moon.alt * Math.PI / 180) * Math.sin(s.parallax * Math.PI / 180));
  const fw = C.yallopPolynomial(e.w);
  $("work-text").textContent = `Here is the test worked for the first evening after the new moon on which the Moon sets after the Sun, ${day(r.d)}, at ${place(lat, lon)}.`;
  const rows = [
    ["Ts", "sunset: the Sun’s top edge on the horizon", hm(e.sunset)],
    ["Tm", "moonset", hm(e.moonset)],
    ["Lag", "Tm − Ts", `${f(e.lag, 1)} min`],
    ["Tb", "Ts + 4/9 × Lag, the best time", hm(e.best)],
    ["h☾, h☉", "altitudes of the Moon and Sun at Tb", `${sg(s.moon.alt, 2)}°, ${sg(s.sun.alt, 2)}°`],
    ["ARCV", "h☾ − h☉", deg(e.arcv, 2)],
    ["DAZ", "Sun’s bearing − Moon’s", `${sg(e.daz, 2)}°`],
    ["ARCL", "angle from Sun to Moon", deg(e.arcl, 2)],
    ["π", "the Moon’s parallax", `${f(s.parallax * 60, 2)}′`],
    ["SD", "0.27245 π, the Moon’s half-width", `${f(sd, 2)}′`],
    ["SD′", "SD × (1 + sin h☾ sin π), seen from the surface", `${f(sdT, 2)}′`],
    ["W′", "SD′ × (1 − cos ARCL)", `${f(e.w, 3)}′`],
    ["f(W′)", "11.8371 − 6.3226 W′ + 0.7319 W′² − 0.1018 W′³", deg(fw, 2)],
    ["q", "(ARCV − f(W′)) ÷ 10", sg(e.q, 3)],
    ["", "band", `${e.cls.code}: ${e.cls.text.toLowerCase()}`],
  ];
  $("work").innerHTML = rows.map(([a, b, c]) => `<tr><td>${a}</td><td><span class="note">${b}</span></td><td class="num">${c}</td></tr>`).join("");
}

// ---------- the map ----------
const CITIES = PLACES.filter(([n]) => !["Istanbul", "Cairo"].includes(n));
const mapCache = new Map();
let mapToken = 0, mapDate = null;
function drawMap(date) {
  mapDate = date;
  const token = ++mapToken;
  const W = 720, H = 300, L = 34, R = 10, T = 10, B = 28, STEP = 4;
  const X = (lo) => L + (lo + 180) / 360 * (W - L - R);
  const Y = (la) => T + (60 - la) / 120 * (H - T - B);
  const cw = X(STEP) - X(0), ch = Y(0) - Y(STEP);
  let frame = "";
  for (let la = -60; la <= 60; la += 30) frame += `<line class="${la ? "grid" : "axis"}" x1="${L}" x2="${W - R}" y1="${Y(la)}" y2="${Y(la)}"/><text x="${L - 4}" y="${Y(la) + 4}" text-anchor="end">${Math.abs(la)}°${la > 0 ? "N" : la < 0 ? "S" : ""}</text>`;
  for (let lo = -180; lo <= 180; lo += 60) frame += `<line class="grid" x1="${X(lo)}" x2="${X(lo)}" y1="${T}" y2="${H - B}"/><text x="${X(lo)}" y="${H - 10}" text-anchor="middle">${Math.abs(lo)}°${lo > 0 ? "E" : lo < 0 ? "W" : ""}</text>`;
  const dots = () => CITIES.map(([n, la, lo]) => `<circle class="dot ink" cx="${X(lo).toFixed(1)}" cy="${Y(la).toFixed(1)}" r="2"/><text class="city" x="${(X(lo) + 4).toFixed(1)}" y="${(Y(la) - 3).toFixed(1)}">${n}</text>`).join("") +
    (Math.abs(lat) <= 60 ? `<circle class="dot" cx="${X(lon).toFixed(1)}" cy="${Y(lat).toFixed(1)}" r="4"/>` : "");
  const key = date.getTime();
  const cells = mapCache.get(key) || [];
  const render = (done) => {
    const rects = cells.map(([la, lo, code]) => `<rect class="band ${code}" x="${(X(lo) - cw / 2).toFixed(1)}" y="${(Y(la) - ch / 2).toFixed(1)}" width="${cw.toFixed(2)}" height="${ch.toFixed(2)}"/>`).join("");
    $("map").innerHTML = rects + frame + dots();
    if (done) {
      const n = (c) => cells.filter((x) => c.includes(x[2])).length;
      $("map-cap").textContent = `The evening of ${dayY(date)}, by local time everywhere. At 18:00 UT that day the Moon is ${f((date.getTime() + 18 * HOUR - conj) / HOUR, 0)} hours past new. ` +
        `Darkest: band A, easily visible; then B, visible in perfect conditions; then C and D, where optical aid is needed to find the crescent. Blank: not visible, or the Moon sets first. ` +
        `Squares are ${STEP}° on a side; no coastlines are drawn, only a few cities, and your place in red.` + (n(["A", "B"]) ? "" : " Nowhere on this evening does the q-test give the eye a chance.");
    } else $("map-cap").textContent = `Working out the map… ${Math.round(cells.length / (31 * 90) * 100)}%`;
  };
  if (cells.length === 31 * 90) { render(true); return; }
  let la = 60 - Math.floor(cells.length / 90) * STEP;
  const row = () => {
    if (token !== mapToken) return;
    for (let lo = -180; lo < 180; lo += STEP) {
      const e = C.crescentEvening(date, la, lo);
      const code = !e || e.moonFirst || e.sunset < conj ? "none" : e.cls.code;
      cells.push([la, lo, code]);
    }
    mapCache.set(key, cells);
    la -= STEP;
    if (la >= -60) { render(false); setTimeout(row, 0); } else render(true);
  };
  row();
}
{
  const d0 = localDay(conj.getTime(), 0);
  const days = [0, 1, 2].map((i) => new Date(d0.getTime() + i * DAY));
  const pick = $("map-pick");
  // The UT day of the new moon if it falls before noon, so that its evening shows the first crescent's edge; else the day after.
  const pick0 = conj.getUTCHours() < 12 ? 0 : 1;
  pick.innerHTML = days.map((d, i) => `<button type="button" data-i="${i}" aria-pressed="${i === pick0}">${day(d)}</button>`).join(" ");
  pick.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    for (const x of pick.querySelectorAll("button")) x.setAttribute("aria-pressed", String(x === b));
    drawMap(days[+b.dataset.i]);
  });
  mapDate = days[pick0];
}

// ---------- a year ----------
function drawYear() {
  const rows = [];
  let diffs = [];
  for (let i = 0; i < 12; i++) {
    const c = C.truePhase(kNow + i);
    const ev = evenings(c, lat, lon, 5);
    const first = ev.find(seen);
    let cells = `<td>${when(c)}</td>`;
    if (!first) { rows.push(`<tr>${cells}<td colspan="5">Not within five evenings.</td></tr>`); continue; }
    const day1 = new Date(first.d.getTime() + DAY);
    const h = C.islamicFromDate(day1);
    let Y = h.year, m = h.month;
    if (h.day > 15) { m += 1; if (m > 12) { m = 1; Y += 1; } }
    const tab = C.islamicToDate(Y, m, 1);
    const diff = Math.round((day1 - tab) / DAY);
    diffs.push(diff);
    cells += `<td>${day(first.d)}</td><td class="r num">${sg(first.e.q, 3)}</td><td>${day(day1)}</td><td>${day(tab)}: 1 ${C.ISLAMIC_MONTHS[m - 1]} ${Y}</td><td class="r num">${diff === 0 ? "same day" : `${diff > 0 ? "+" : "−"}${Math.abs(diff)} d`}</td>`;
    rows.push(`<tr${diff === 0 ? "" : ' class="hit"'}>${cells}</tr>`);
  }
  $("year").innerHTML = rows.join("");
  const same = diffs.filter((d) => d === 0).length;
  $("year-note").textContent = `At ${place(lat, lon)}, the month by the crescent and the month by the table begin on the same day ${same} time${same === 1 ? "" : "s"} in ${diffs.length}. A positive difference means the sighting comes later than the table. Months by sighting here are reckoned afresh each time; in practice a month that is not seen by the 29th evening is given 30 days.`;
}

// ---------- Yallop's own cases ----------
{
  // From Yallop's table 4: the new moon (JD − 2,400,000), the Moon's age in hours at the best
  // time, latitude, longitude, Yallop's q, and Schaefer's record.
  const CASES = [
    [45998.008, 51.8, 15.6, 35.6, 2.409, "V"], [48390.692, 44.6, 39.0, -76.8, 2.035, "V"],
    [47799.407, 75.7, 36.1, -108.8, 1.485, "V"], [48006.686, 22.9, 37.7, -121.5, 0.591, "V"],
    [47681.330, 25.0, 50.8, -1.0, 0.270, "V"], [49896.534, 21.5, -30.1, -71.0, 0.075, "V"],
    [47061.630, 20.5, 37.2, -84.1, -0.620, "I(I)"], [46972.733, 16.4, -30.1, -71.0, -0.671, "I(B)"],
    [45702.719, 10.2, 15.6, 35.6, -0.720, "I"],
  ];
  const REC = { V: "seen by eye", "I(I)": "not seen, even with optical aid", "I(B)": "seen only with binoculars", I: "not seen" };
  $("checks").innerHTML = CASES.map(([jd, age, la, lo, q, rec]) => {
    const e = C.yallopCase(jd, age, la, lo);
    return `<tr><td>${dayY(localDay(e.best.getTime(), lo))}</td><td class="r num">${sg(la, 1)}, ${sg(lo, 1)}</td><td class="r num">${deg(e.arcl)}</td><td class="r num">${deg(e.arcv)}</td><td class="r num">${sg(q, 3)}</td><td class="r num">${sg(e.q, 3)}</td><td>${REC[rec]}</td></tr>`;
  }).join("");
}

// ---------- the place ----------
function set(la, lo, save = true) {
  la = Number(la); lo = Number(lo);
  if (!Number.isFinite(la) || !Number.isFinite(lo)) return;
  lat = Math.max(-65, Math.min(65, la)); lon = Math.max(-180, Math.min(180, lo));
  $("lat").value = lat; $("lon").value = lon;
  if (save) {
    C.saveLatitude(lat);
    try { localStorage.setItem("longitude", String(lon)); } catch (_) { /* ignore */ }
  }
  for (const b of $("places").querySelectorAll("button")) b.setAttribute("aria-pressed", String(+b.dataset.lat === lat && +b.dataset.lon === lon));
  drawEvenings();
  drawYear();
  if (mapDate) drawMap(mapDate);
}
$("places").innerHTML = PLACES.map(([n, la, lo]) => `<button type="button" data-lat="${la}" data-lon="${lo}">${n}</button>`).join(" ");
$("places").addEventListener("click", (ev) => {
  const b = ev.target.closest("button");
  if (b) set(b.dataset.lat, b.dataset.lon);
});
$("lat").addEventListener("change", (e) => set(e.target.value, lon));
$("lon").addEventListener("change", (e) => set(lat, e.target.value));
set(lat, lon, false);
