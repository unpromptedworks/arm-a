import * as C from "./cycles.js";

const $ = (id) => document.getElementById(id);
const now = new Date();
const DAY = 86400000;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const f = (v, d = 0) => v.toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });
const todayJDN = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / DAY) + 2440588;
const gregOf = (jdn) => { const d = new Date((jdn - 2440588) * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }; };
const show = (o) => `${o.day} ${MONTHS[o.month - 1]} ${o.year}`;
const yes = (b) => (b ? "leap" : "—");

// The day the two calendars part: the Gregorian 29 February 2800.
const PART = C.julianDayNumber(2800, 2, 29);

// ---------- today ----------
function today() {
  const g = gregOf(todayJDN), r = C.revisedFromJDN(todayJDN), j = C.julianFromJDN(todayJDN);
  const lag = C.jdnFromJulian(g.year, g.month, g.day) - todayJDN;
  const left = PART - todayJDN;
  $("today").innerHTML = [
    ["Gregorian, ours", show(g)],
    ["Revised Julian", show(r)],
    ["Julian", `${show(j)}, ${lag} days behind`],
    ["The two new calendars part", `on our 29 February 2800, ${f(left)} days from now`],
  ].map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join("");
  $("today-note").textContent = `${WEEKDAYS[(todayJDN + 1) % 7]} in all three: the week runs through every calendar unbroken. ${g.year} is ${C.isLeapRevised(g.year) ? "a leap year" : "a common year"} in the Revised Julian calendar, as in ours.`;
}

// ---------- the century years ----------
function centuries() {
  const rows = [];
  for (let Y = 1600; Y <= 3600; Y += 100) {
    const j = C.isLeapJulian(Y), g = C.isLeapGregorian(Y), r = C.isLeapRevised(Y);
    rows.push(`<tr${g !== r ? ' class="hit"' : ""}><td class="num">${Y}</td><td class="num">${Y % 400}</td><td class="num">${Y % 900}</td><td>${yes(j)}</td><td>${yes(g)}</td><td>${yes(r)}</td></tr>`);
  }
  $("centuries").innerHTML = rows.join("");
}

function anyYear() {
  const Y = Math.trunc(+$("yr").value);
  if (!$("yr").value || !Number.isFinite(Y) || Y < 1 || Y > 99999) { $("yr-out").textContent = ""; return; }
  const why = Y % 4 !== 0 ? `${Y} does not divide by 4`
    : Y % 100 !== 0 ? `${Y} divides by 4 and is not a century year`
    : `${Y} is a century year; divided by 400 it leaves ${Y % 400}, and by 900 it leaves ${Y % 900}`;
  const r = C.isLeapRevised(Y), g = C.isLeapGregorian(Y), j = C.isLeapJulian(Y);
  const word = (b) => (b ? "leap" : "common");
  $("yr-out").textContent = `${why}. Julian: ${word(j)}. Gregorian: ${word(g)}. Revised Julian: ${word(r)}.${g !== r ? " The two new calendars disagree about this year." : ""}`;
}

// ---------- where they part ----------
// Every century year at which the Revised Julian date moves against ours,
// from 1600 to TO, and the staircase they make.
function part() {
  const FROM = 1600, TO = 10000, W = 720, H = 250, L = 46, R = 14, T = 14, B = 34;
  const changes = [];
  let prev = C.revisedAhead(FROM - 100);
  for (let Y = FROM; Y <= TO; Y += 100) {
    const a = C.revisedAhead(Y);
    if (a !== prev) changes.push([Y, a, C.isLeapGregorian(Y)]);
    prev = a;
  }
  const hi = Math.max(...changes.map((c) => c[1]), 1);
  const X = (y) => L + (y - FROM) / (TO - FROM) * (W - L - R);
  const Yp = (d) => T + (hi - d) / hi * (H - T - B);
  let s = "";
  for (let d = 0; d <= hi; d++) s += `<line class="grid" x1="${L}" x2="${W - R}" y1="${Yp(d)}" y2="${Yp(d)}"/><text x="${L - 8}" y="${Yp(d) + 4}" text-anchor="end">${d === 0 ? "same" : `+${d}`}</text>`;
  for (let y = 2000; y <= TO; y += 1000) s += `<line class="grid" x1="${X(y)}" x2="${X(y)}" y1="${T}" y2="${H - B}"/><text x="${X(y)}" y="${H - B + 18}" text-anchor="middle">${y}</text>`;
  let d = `M${X(FROM)},${Yp(0)}`, cur = 0;
  for (const [Y, a] of changes.filter(([y]) => y > FROM)) { d += `H${X(Y).toFixed(1)}V${Yp(a).toFixed(1)}`; cur = a; }
  d += `H${X(TO)}`;
  s += `<path class="line" d="${d}"/>`;
  s += `<line class="today" x1="${X(now.getFullYear())}" x2="${X(now.getFullYear())}" y1="${T}" y2="${H - B}"/>`;
  $("part").innerHTML = s;
  const firstTwo = changes.find((c) => c[1] === 2)[0], firstThree = changes.find((c) => c[1] === 3)?.[0];
  $("part-cap").textContent = `How many days the Revised Julian date runs ahead of ours, ${FROM} to ${TO}. Each step up is a Gregorian leap year the Revised Julian calendar leaves out; each step down, one it keeps that ours does not. The line first reaches two days in ${firstTwo}${firstThree ? ` and three in ${firstThree}` : ""}; the red line is now.`;
  $("steps").innerHTML = changes.filter(([Y]) => Y <= 6000).map(([Y, a, g]) =>
    `<tr><td class="num">${Y}</td><td>${g ? "ours" : "the Revised Julian"}</td><td>${a === 0 ? "the same date" : `${a} day${a > 1 ? "s" : ""} ahead`}</td></tr>`).join("");
}

// ---------- the lengths of the year ----------
function lengths() {
  const hms = (days) => {
    const s = Math.round((days - 365) * 86400 * 100) / 100, h = Math.floor(s / 3600), m = Math.floor((s - h * 3600) / 60);
    const sec = s - h * 3600 - m * 60;
    return `365 d ${h} h ${m} m ${sec % 1 ? sec.toFixed(2) : sec} s`;
  };
  const TROP = 365.2421897, VE = 365.242374;
  const rows = [
    ["Julian", 365.25, "1 in 4"],
    ["Gregorian", 365.2425, "97 in 400"],
    ["Revised Julian", 365 + 218 / 900, "218 in 900"],
    ["Mean tropical year, 2000", TROP, ""],
    ["March equinox to March equinox, 2000", VE, ""],
  ];
  $("lengths").innerHTML = rows.map(([n, v, rule]) => {
    const dt = (v - TROP) * 86400, dv = (v - VE) * 86400;
    const yrs = (x) => (Math.abs(x) < 0.5 ? "—" : f(86400 / Math.abs(x)));
    return `<tr><td>${n}</td><td class="num" style="white-space:nowrap">${rule}</td><td class="num">${v.toFixed(7).replace(/0+$/, "")}</td><td class="num" style="white-space:nowrap">${hms(v)}</td><td class="r num">${dt >= 0 ? "+" : "−"}${f(Math.abs(dt), 1)}</td><td class="r num">${dv >= 0 ? "+" : "−"}${f(Math.abs(dv), 1)}</td><td class="r num">${rule ? yrs(dv) : ""}</td></tr>`;
  }).join("");
}

// ---------- the cycle and the week ----------
function cycle() {
  let leap = 0, days = 0;
  for (let Y = 2000; Y < 2900; Y++) { const l = C.isLeapRevised(Y); leap += l; days += l ? 366 : 365; }
  const span = C.jdnFromRevised(2900, 1, 1) - C.jdnFromRevised(2000, 1, 1);
  let repeat = 900;
  while ((repeat / 900 * days) % 7 !== 0) repeat += 900;
  const g = C.julianDayNumber(2400, 1, 1) - C.julianDayNumber(2000, 1, 1);
  $("cycle").innerHTML = [
    ["Leap years in 900", f(leap), "97 in 400"],
    ["Days in the cycle", f(span), f(g)],
    ["Weeks", `${f(Math.floor(span / 7))} and ${span % 7} days`, `${f(Math.floor(g / 7))} exactly`],
    ["Weekdays and dates repeat after", `${f(repeat)} years`, "400 years"],
    ["Days in that", f(span * repeat / 900), f(g)],
  ].map(([a, b, c]) => `<tr><th scope="row">${a}</th><td class="r num">${b}</td><td class="r num">${c}</td></tr>`).join("");
  $("cycle-check").textContent = `Counted here year by year from 2000 to 2899: ${f(leap)} leap years and ${f(days)} days, the same as the day count gives (${f(span)}).`;
}

// ---------- any date ----------
function convert() {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec($("date").value);
  if (!m) return;
  const jdn = C.julianDayNumber(+m[1], +m[2], +m[3]);
  const g = gregOf(jdn), r = C.revisedFromJDN(jdn), j = C.julianFromJDN(jdn);
  const ahead = jdn - C.jdnFromRevised(g.year, g.month, g.day);
  $("working").innerHTML = [
    ["Julian Day Number", f(jdn)],
    ["Weekday", WEEKDAYS[(jdn + 1) % 7]],
    ["Gregorian", show(g)],
    ["Revised Julian", `${show(r)}${ahead ? `, ${Math.abs(ahead)} day${Math.abs(ahead) > 1 ? "s" : ""} ${ahead > 0 ? "ahead of" : "behind"} ours` : ", the same"}`],
    ["Julian", `${show(j)}, ${C.jdnFromJulian(g.year, g.month, g.day) - jdn} days behind ours`],
  ].map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join("");
}

today();
centuries();
part();
lengths();
cycle();
$("yr").value = 2800;
anyYear();
$("yr").addEventListener("input", anyYear);
$("date").value = "2800-03-01";
convert();
$("date").addEventListener("change", convert);
