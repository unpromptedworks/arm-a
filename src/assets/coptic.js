import * as C from "./cycles.js";

const $ = (id) => document.getElementById(id);
const now = new Date();
const f = (v, d = 0) => v.toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORT = MONTHS.map((m) => m.slice(0, 3));
const SEASONS = ["Akhet, the flood", "Peret, the growing", "Shemu, the harvest"];
const DAY = 86400000;
const toDate = (jdn) => new Date((jdn - 2440588) * DAY);
const greg = (jdn, year = true) => toDate(jdn).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", ...(year ? { year: "numeric" } : {}) });
const gregShort = (jdn, year = true) => toDate(jdn).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}) });
const jul = (jdn, year = true) => { const d = C.julianFromJDN(jdn); return `${d.day} ${MONTHS[d.month - 1]}${year ? " " + d.year : ""}`; };
const ordinal = (n) => ["first", "second", "third", "fourth", "fifth", "sixth"][n - 1];
const cop = (a) => a.month === 13 ? `${a.day} Pi Kogi Enavot, the ${ordinal(a.day)} day over` : `${a.day} ${C.COPTIC_MONTHS[a.month - 1]}`;
const eth = (a) => `${a.day} ${C.ETHIOPIAN_MONTHS[a.month - 1]}`;
const todayJDN = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY) + 2440588;
const coptic = (jdn) => C.alexandrianFromJDN(C.COPTIC_EPOCH, jdn);
const ethiopian = (jdn) => C.alexandrianFromJDN(C.ETHIOPIAN_EPOCH, jdn);
const thout = (year) => C.alexandrianYearStart(C.COPTIC_EPOCH, year);

// The browser's own calendar, if it has one, as a check: "13/6/1743".
function icu(cal, jdn) {
  try {
    const fm = new Intl.DateTimeFormat(`en-u-ca-${cal}`, { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
    if (fm.resolvedOptions().calendar !== cal) return null;
    const p = Object.fromEntries(fm.formatToParts(toDate(jdn)).map((x) => [x.type, x.value]));
    return { year: parseInt(p.year, 10), month: +p.month, day: +p.day };
  } catch (_) { return null; }
}

// ---------- today ----------
function today() {
  const c = coptic(todayJDN), e = ethiopian(todayJDN);
  const next = thout(c.year + 1);
  const ic = icu("coptic", todayJDN), ie = icu("ethiopic", todayJDN);
  const agree = (a, b) => b && a.year === b.year && a.month === b.month && a.day === b.day;
  const check = ic && ie ? (agree(c, ic) && agree(e, ie) ? "Your browser’s own Coptic and Ethiopian calendars agree." : "Your browser’s own calendars give a different date; see the note below.") : "Your browser has no Coptic or Ethiopian calendar of its own to check against.";
  const rows = [
    ["Coptic", `${cop(c)} ${c.year}, in the Era of the Martyrs`],
    ["Ethiopian", `${eth(e)} ${e.year}, in the Incarnation Era`],
    ["This year in the four", `the ${C.EVANGELISTS[e.year % 4]} year, ${e.leap ? "with six days over" : "with five days over"}`],
    ["The year began", `${greg(thout(c.year))} (${jul(thout(c.year), false)}, Julian)`],
    ["The next begins", `${greg(next)}, in ${f(next - todayJDN)} days`],
    ["The unmended Egyptian year began", greg(todayJDN - C.egyptianFromJDN(todayJDN).doy)],
  ];
  $("today").innerHTML = rows.map(([a, b], i) => `<tr${i === 0 ? ' class="hit"' : ""}><td>${a}</td><td>${b}</td></tr>`).join("");
  $("today-note").textContent = `${check} The day is counted from midnight here; in church use the day begins at the sunset before.`;
  strip(c, thout(c.year));
}

// The thirteen months of the Coptic year now running, with ours beneath.
function strip(c, start) {
  const len = c.leap ? 366 : 365, W = 720, L = 10, R = 10, X = (d) => L + d / len * (W - L - R);
  let s = "";
  for (let m = 0; m < 13; m++) {
    const a = X(m * 30), b = X(Math.min(len, m * 30 + 30));
    s += `<rect class="box" x="${a}" y="40" width="${b - a}" height="34"/>`;
    if (m < 12) s += `<text x="${(a + b) / 2}" y="62" text-anchor="middle" style="font-size:10px">${C.COPTIC_MONTHS[m]}</text>`;
  }
  for (let k = 0; k < 3; k++) s += `<text x="${(X(k * 120) + X(k * 120 + 120)) / 2}" y="30" text-anchor="middle">${SEASONS[k].split(",")[0]}</text><line class="axis" x1="${X(k * 120)}" x2="${X(k * 120)}" y1="18" y2="74"/>`;
  for (let k = 0; k < len; k++) {
    const d = toDate(start + k);
    if (d.getUTCDate() === 1) s += `<line class="axis" x1="${X(k)}" x2="${X(k)}" y1="80" y2="90"/><text x="${X(k) + 3}" y="102" style="font-size:11px">${SHORT[d.getUTCMonth()]}</text>`;
  }
  const xmas = C.jdnFromAlexandrian(C.COPTIC_EPOCH, c.year, 4, 29) - start;
  s += `<circle class="dot" cx="${X(xmas + 0.5)}" cy="40" r="5"/><text class="tag" x="${X(xmas + 0.5)}" y="14" text-anchor="middle">29 Koiak</text>`;
  s += `<line class="today" x1="${X(c.doy + 0.5)}" x2="${X(c.doy + 0.5)}" y1="36" y2="112"/><text class="tag" x="${X(c.doy + 0.5)}" y="126" text-anchor="middle">today</text>`;
  $("strip").innerHTML = s;
  $("strip-cap").textContent = `The Coptic year ${c.year}, ${greg(start)} to ${greg(start + len - 1)}: twelve months of thirty days in three seasons, and ${c.leap ? "six" : "five"} days over at the end, with the first of each of our months marked beneath. The dot is 29 Koiak, Christmas, which this year is ${greg(start + xmas)}.`;
}

// ---------- the four years ----------
function four() {
  const c0 = coptic(todayJDN).year, rows = [];
  for (let y = c0 - 2; y <= c0 + 5; y++) {
    const a = thout(y), b = thout(y + 1), e = ethiopian(a);
    rows.push(`<tr${y === c0 ? ' class="hit"' : ""}><td class="num">${y}</td><td class="num">${e.year}</td><td>${C.EVANGELISTS[e.year % 4]}</td><td>${gregShort(a)}</td><td>${jul(a, false).replace("August", "Aug")}</td><td class="r num">${b - a}</td></tr>`);
  }
  $("four").innerHTML = rows.join("");
}

// ---------- the slip ----------
// New Year’s day and Christmas in the Gregorian calendar, 1600 to 2500.
function slip() {
  const FROM = 1600, TO = 2500, W = 720, H = 300, L = 64, R = 14, T = 14, B = 34;
  const X = (y) => L + (y - FROM) / (TO - FROM) * (W - L - R);
  const lo = 0, hi = 9; // days after 6 September
  const Y = (d) => T + (hi - d) / (hi - lo) * (H - T - B);
  let s = "", path = "", path2 = "";
  for (let d = lo; d <= hi; d++) s += `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(d)}" y2="${Y(d)}"/><text x="${L - 6}" y="${Y(d) + 4}" text-anchor="end">${6 + d} Sep</text>`;
  for (let y = FROM; y <= TO; y += 100) s += `<line class="grid" x1="${X(y)}" x2="${X(y)}" y1="${T}" y2="${H - B}"/><text x="${X(y)}" y="${H - B + 18}" text-anchor="middle">${y}</text>`;
  const steps = []; // the first year, then each year the date moves
  let prev = null;
  for (let g = FROM; g <= TO; g++) {
    const cy = g - 283, a = thout(cy), d = toDate(a), off = d.getUTCDate() - 6;
    // The common-year date (the lower of the two) traces the slow slip.
    const common = !C.isLeapAlexandrian(cy - 1);
    if (common) {
      path += `${path ? "L" : "M"}${X(g).toFixed(1)},${Y(off).toFixed(1)}`;
      if (prev === null || off !== prev) steps.push([g, off]);
      prev = off;
    } else path2 += `<circle class="pt" cx="${X(g).toFixed(1)}" cy="${Y(off).toFixed(1)}" r="1.3"/>`;
  }
  s += `${path2}<path class="line" d="${path}"/>`;
  s += `<line class="today" x1="${X(now.getFullYear())}" x2="${X(now.getFullYear())}" y1="${T}" y2="${H - B}"/>`;
  $("slip").innerHTML = s;
  $("slip-cap").textContent = `The Gregorian date of the Coptic and Ethiopian New Year, 1 Thout or 1 Meskerem, from ${FROM} to ${TO}. The heavy line is the date in ordinary years; the small dots are the years before a Gregorian leap year, when the extra day over pushes it a day later. The red line is now.`;
  const cur = steps.filter(([g]) => g <= now.getFullYear()).at(-1)?.[0];
  $("steps").innerHTML = steps.map(([g, off]) => {
    const cy = g - 283, x = C.jdnFromAlexandrian(C.COPTIC_EPOCH, cy, 4, 29);
    return `<tr${g === cur ? ' class="hit"' : ""}><td class="num">${g}</td><td>${6 + off} Sep</td><td>${gregShort(x, false)} ${g + 1}</td><td class="r num">${C.julianLag(g)} days</td></tr>`;
  }).join("");
}

// ---------- the months ----------
// The first of each month in Coptic 1742, an ordinary year (Sept 2025 to
// Sept 2026) with no sixth day over before it.
function months() {
  $("months").innerHTML = C.COPTIC_MONTHS.map((m, i) => {
    const j = C.jdnFromAlexandrian(C.COPTIC_EPOCH, 1742, i + 1, 1);
    return `<tr><td class="num">${i + 1}</td><td>${i === 12 ? "Pi Kogi Enavot, Nasie" : m}</td><td>${C.ETHIOPIAN_MONTHS[i]}</td><td>${i === 12 ? "the five days over" : C.EGYPT_MONTHS[i]}</td><td>${greg(j, false)}</td></tr>`;
  }).join("");
}

// ---------- any date ----------
function convert() {
  const v = $("date").value;
  const m = /^(-?\d{1,4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return;
  const Y = +m[1], Mo = +m[2], D = +m[3];
  const jdn = C.julianDayNumber(Y, Mo, D), n = jdn - C.COPTIC_EPOCH;
  const c = coptic(jdn), e = ethiopian(jdn);
  if (c.year < 1) { $("working").innerHTML = `<tr><td colspan="3">Before the Coptic era began on 29 August 284 (Julian). Pick a later date.</td></tr>`; return; }
  const start = thout(c.year);
  const rows = [
    ["JDN", `the day’s number`, f(jdn)],
    ["n", `JDN − ${f(C.COPTIC_EPOCH)}, days since 1 Thout of year 1`, f(n)],
    ["year", `⌊(4n + 1463) ÷ 1461⌋`, String(c.year)],
    ["start", `n of 1 Thout ${c.year}: 365 × ${c.year - 1} + ⌊${c.year} ÷ 4⌋`, f(start - C.COPTIC_EPOCH)],
    ["day", `n − start, the day of the year from 0`, String(c.doy)],
    ["month", `⌊day ÷ 30⌋ + 1`, String(c.month)],
    ["date", `day mod 30 + 1`, String(c.day)],
    ["Coptic", ``, `${cop(c)} ${c.year}`],
    ["Ethiopian", `the same day and month, year + 276`, `${eth(e)} ${e.year}`],
    ["", `in the four`, `${C.EVANGELISTS[e.year % 4]} year`],
  ];
  $("working").innerHTML = rows.map(([a, b, c2]) => `<tr><td>${a}</td><td>${b}</td><td>${c2}</td></tr>`).join("");
}

{
  const t = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  $("date").value = t.toISOString().slice(0, 10);
  $("date").addEventListener("change", convert);
}
today();
four();
slip();
months();
convert();
