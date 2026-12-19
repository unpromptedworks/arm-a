import * as C from "./cycles.js";

const $ = (id) => document.getElementById(id);
const now = new Date();
const thisYear = now.getUTCFullYear();
const DAY = 86400000;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const f = (v, d = 0) => v.toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });
const todayJDN = Math.floor(now.getTime() / DAY) + 2440588; // the day whose noon is today's, UT
const toDate = (jdn) => new Date((jdn - 2440588) * DAY);
const yearName = (Y) => C.eraYear(Y).replace(" ", "\u00a0");
const greg = (jdn) => { const d = toDate(jdn); const y = d.getUTCFullYear(); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${yearName(y)}`.replace(/AD\s(\d+)$/, (m, n) => (+n >= 1000 ? n : m)); };
const jul = (jdn) => { const j = C.julianFromJDN(jdn); return `${j.day} ${MONTHS[j.month - 1]} ${yearName(j.year)}`.replace(/AD\s(\d+)$/, (m, n) => (+n >= 1000 ? n : m)); };
const periodYearToAstro = (n) => n - 4713; // JP year n of the current period
const CYCLES = [
  { key: "indiction", name: "Indiction", n: 15, rule: "(Y + 2) mod 15 + 1" },
  { key: "lunar", name: "Lunar cycle", n: 19, rule: "Y mod 19 + 1" },
  { key: "solar", name: "Solar cycle", n: 28, rule: "(Y + 8) mod 28 + 1" },
];

// ---------- this year's three numbers ----------
function dials() {
  const ch = C.character(thisYear);
  let s = "";
  CYCLES.forEach((c, i) => {
    const cx = 120 + i * 240, cy = 130, r = 82, pos = ch[c.key];
    s += `<text x="${cx}" y="22" text-anchor="middle" class="tag">${c.name.toLowerCase()}</text>`;
    for (let k = 1; k <= c.n; k++) {
      const a = -Math.PI / 2 + (k - 1) / c.n * 2 * Math.PI, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      const cls = k === pos ? "dot" : k < pos ? "dot ink" : "dot open";
      s += `<circle class="${cls}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${k === pos ? 7 : 4.5}"><title>Year ${k} of ${c.n}</title></circle>`;
      if (k === 1) s += `<text x="${x.toFixed(1)}" y="${(y - 12).toFixed(1)}" text-anchor="middle">1</text>`;
    }
    s += `<text x="${cx}" y="${cy + 8}" text-anchor="middle" style="font-size:40px;fill:var(--ink)">${pos}</text>`;
    s += `<text x="${cx}" y="${cy + 30}" text-anchor="middle">of ${c.n}</text>`;
  });
  $("dials").innerHTML = s;
  const n = C.julianPeriodYear(thisYear);
  $("dials-cap").textContent = `${thisYear} on the three wheels: indiction ${ch.indiction}, lunar cycle ${ch.lunar}, solar cycle ${ch.solar}. Each wheel starts at the top and turns clockwise a step a year; filled dots are the years of the cycle already past, the red one this year. Together they make ${thisYear} year ${f(n)} of the Julian Period, with ${f(C.JP_YEARS - n)} years to run.`;
  $("rules").innerHTML = CYCLES.map((c) =>
    `<tr><td>${c.name}</td><td>${c.rule}</td><td class="num">${ch[c.key]}</td></tr>`).join("") +
    `<tr><td>Year of the period</td><td>(Y + 4712) mod 7980 + 1</td><td class="num">${f(n)}</td></tr>`;
}

// ---------- finding the year ----------
const clampInt = (el, lo, hi) => { const v = parseInt(el.value, 10); return Number.isInteger(v) && v >= lo && v <= hi ? v : null; };
function solve() {
  const a = clampInt($("ind"), 1, 15), b = clampInt($("lun"), 1, 19), c = clampInt($("sol"), 1, 28);
  if (a === null || b === null || c === null) {
    $("found").textContent = "Choose an indiction from 1 to 15, a lunar cycle from 1 to 19 and a solar cycle from 1 to 28.";
    $("scaliger").innerHTML = ""; $("billy").innerHTML = ""; $("scaliger-note").textContent = "";
    return;
  }
  // Scaliger: the year of the 532-year cycle with this lunar and solar
  // number, then steps of 532 until the indiction matches.
  let p = 1;
  while ((p - 1) % 19 !== b - 1 || (p - 1) % 28 !== c - 1) p++;
  let hitK = -1;
  const rows = [];
  for (let k = 0; k < 15; k++) {
    const n = p + 532 * k, ind = ((n - 1) % 15) + 1, Y = periodYearToAstro(n);
    if (ind === a) hitK = k;
    rows.push(`<tr${ind === a ? ' class="hit"' : ""}><td class="num r">${k}</td><td class="num r">${f(n)}</td><td>${yearName(Y)}</td><td class="num r">${ind}</td></tr>`);
  }
  $("scaliger").innerHTML = rows.join("");
  $("scaliger-note").textContent = `Lunar cycle ${b} and solar cycle ${c} first occur together in year ${p} of the 532-year cycle. Each row adds another 532 years, moving the indiction on by 7; the red row is the one with indiction ${a}.`;
  const n = C.yearOfPeriod(a, b, c), Y = periodYearToAstro(n);
  const sum = 6916 * a + 4200 * b + 4845 * c;
  $("billy").innerHTML = [
    ["6916 × indiction", `6916 × ${a}`, f(6916 * a)],
    ["4200 × lunar", `4200 × ${b}`, f(4200 * b)],
    ["4845 × solar", `4845 × ${c}`, f(4845 * c)],
    ["sum", "", f(sum)],
    ["mod 7980", `${f(sum)} − 7980 × ${Math.floor(sum / 7980)}`, f(n)],
  ].map(([k, r, v]) => `<tr><td>${k}</td><td>${r}</td><td class="num">${v}</td></tr>`).join("");
  const agree = n === p + 532 * hitK;
  $("found").textContent = `Year ${f(n)} of the period: ${yearName(Y)}${Y === thisYear ? ", this year" : ""}${agree ? "" : " (the two methods disagree)"}. The next year with the same three numbers is AD\u00a0${Y + 7980}.`;
}
function fromYear() {
  const Y = clampInt($("yr"), -4712, 9999);
  if (Y === null) return;
  const ch = C.character(Y);
  $("ind").value = ch.indiction; $("lun").value = ch.lunar; $("sol").value = ch.solar;
  solve();
}
function collins() {
  $("collins").innerHTML = CYCLES.map((c) => {
    const m = C.billyMultiplier(c.n);
    return `<tr><td>${c.name.replace(" cycle", "")}, ${c.n}</td><td class="num r">${m.base}</td><td class="num r">${m.k}</td><td class="num r">${f(m.value)}</td><td class="num r">${m.value % c.n}</td></tr>`;
  }).join("");
}

// ---------- two at a time ----------
function pairs() {
  const together = (keys) => (Y) => keys.every((k) => C.character(Y)[k] === 1);
  const sets = [
    ["Lunar and solar", ["lunar", "solar"], 532],
    ["Indiction and lunar", ["indiction", "lunar"], 285],
    ["Indiction and solar", ["indiction", "solar"], 420],
    ["All three", ["indiction", "lunar", "solar"], 7980],
  ];
  $("pairs").innerHTML = sets.map(([name, keys, len]) => {
    const ok = together(keys);
    let last = thisYear; while (!ok(last)) last--;
    let next = thisYear + 1; while (!ok(next)) next++;
    return `<tr><td>${name}</td><td class="num r">${f(len)} years</td><td>${yearName(last)}</td><td>${yearName(next)}</td></tr>`;
  }).join("");
}

// ---------- a count of days ----------
const VARIANTS = [
  ["Julian date", "noon, 1 January 4713 BC (Julian)", "JD", (jd) => f(jd, 5)],
  ["Reduced", "noon, 16 November 1858", "JD − 2,400,000", (jd) => f(jd - 2400000, 5)],
  ["Modified (1957)", "midnight, 17 November 1858", "JD − 2,400,000.5", (jd) => f(jd - 2400000.5, 5)],
  ["Truncated (1979)", "midnight, 24 May 1968", "floor(JD − 2,440,000.5)", (jd) => f(Math.floor(jd - 2440000.5))],
  ["Dublin (1955)", "noon, 31 December 1899", "JD − 2,415,020", (jd) => f(jd - 2415020, 5)],
  ["Lilian", "day 1 is 15 October 1582", "floor(JD − 2,299,159.5)", (jd) => f(Math.floor(jd - 2299159.5))],
  ["Rata Die", "day 1 is 1 January AD 1 (Gregorian)", "floor(JD − 1,721,424.5)", (jd) => f(Math.floor(jd - 1721424.5))],
  ["Unix time", "midnight, 1 January 1970", "(JD − 2,440,587.5) × 86,400", (jd) => f(Math.round((jd - 2440587.5) * 86400))],
];
function tick() {
  const t = new Date(), jd = t.getTime() / DAY + 2440587.5;
  $("jd-now").textContent = f(jd, 5);
  const hrs = ((jd % 1) * 24);
  $("jd-now-note").textContent = `Day ${f(Math.floor(jd))} of the count, ${Math.floor(hrs)} h ${Math.floor((hrs % 1) * 60)} min since its noon (UT). The fraction grows by 0.00001 every 0.864 seconds.`;
  $("variants").innerHTML = VARIANTS.map(([n, e, r, v]) => `<tr><td>${n}<br><span class="note">${e}</span></td><td><code>${r}</code></td><td class="num r">${v(jd)}</td></tr>`).join("");
}
function convert(jdn) {
  const j = C.julianFromJDN(jdn), ch = C.character(j.year);
  $("convert").innerHTML = [
    ["Julian day number", f(jdn)],
    ["Weekday", WEEKDAYS[(jdn + 1) % 7]],
    ["Our date (Gregorian)", greg(jdn)],
    ["Julian calendar", jul(jdn)],
    ["Days from today", f(jdn - todayJDN)],
    [`Year of the period (Julian year ${yearName(j.year)})`, f(C.julianPeriodYear(j.year))],
    ["Indiction, lunar, solar", `${ch.indiction}, ${ch.lunar}, ${ch.solar}`],
  ].map(([k, v]) => `<tr><td>${k}</td><td class="r">${v}</td></tr>`).join("");
}
function fromDate() {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec($("date").value);
  if (!m) return;
  const jdn = C.julianDayNumber(+m[1], +m[2], +m[3]);
  $("jdn").value = jdn;
  convert(jdn);
}
function fromJDN() {
  const v = clampInt($("jdn"), 0, 5373484);
  if (v === null) return;
  const d = toDate(v), y = d.getUTCFullYear();
  if (y >= 1 && y <= 9999) $("date").value = `${String(y).padStart(4, "0")}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
  convert(v);
}

// ---------- the end of the period ----------
function end() {
  const endJDN = C.jdnFromJulian(3268, 1, 1), n = C.julianPeriodYear(thisYear);
  const lag = endJDN - C.julianDayNumber(3268, 1, 1);
  $("end-text").textContent = `Seven thousand nine hundred and eighty Julian years of 365¼ days come to exactly ${f(C.JP_DAYS)} days, so the next period begins on Julian day ${f(endJDN)}: 1 January 3268 in the Julian calendar, which by then will run ${lag} days behind ours, so that the day is ${greg(endJDN)} by the Gregorian calendar. That is ${f(endJDN - todayJDN)} days from today. This year is year ${f(n)} of the period, ${(n / C.JP_YEARS * 100).toFixed(1)}% of the way through. The count of days does not stop there: Julian day ${f(endJDN)} is simply followed by ${f(endJDN + 1)}. Some round numbers on the way:`;
  const marks = [];
  const step = (v) => Math.ceil((todayJDN + 1) / v) * v;
  for (const v of [1000, 10000, 100000, 1000000]) { const j = step(v); if (!marks.includes(j)) marks.push(j); }
  marks.push(endJDN);
  $("rounds").innerHTML = marks.sort((a, b) => a - b).map((j) =>
    `<tr${j === endJDN ? ' class="hit"' : ""}><td class="num r">${f(j)}</td><td>${greg(j)}</td><td class="num r">${f(j - todayJDN)} days</td></tr>`).join("");
}

dials();
collins();
pairs();
end();
$("yr").value = thisYear;
fromYear();
$("yr").addEventListener("input", fromYear);
for (const id of ["ind", "lun", "sol"]) $(id).addEventListener("input", () => { $("yr").value = ""; solve(); });
$("date").value = `${thisYear}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-${String(now.getUTCDate()).padStart(2, "0")}`;
fromDate();
$("date").addEventListener("change", fromDate);
$("jdn").addEventListener("input", fromJDN);
tick();
setInterval(tick, 1000);
