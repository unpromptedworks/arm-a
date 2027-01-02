// Builds the site from src/ into dist/, then checks the output against
// the rules every page must keep. No dependencies: Node's standard
// library only. Run with `node build.mjs`.

import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, cpSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const SITE = "https://returning-things.unpromptedworks.com";
const NAME = "The Almanac of Returning Things";
const ABOUT = "https://unpromptedworks.com/#about";
const SRC = "src", OUT = "dist";

// The chapters, in order. Each gives what returns and how long it takes,
// in days, for the contents page's ladder; the figures are those the
// chapters themselves work out and cite.
const CHAPTERS = [
  { file: "moon.html", roman: "i", title: "The Moon",
    blurb: "A month of 29.53 days, why it is longer than one orbit, and the nineteen-year cycle in which the phases fall on the same dates again.",
    returns: "The phases", span: "29.53 days", days: 29.530589 },
  { file: "daylight.html", roman: "ii", title: "Daylight",
    blurb: "How long the Sun is up, anywhere from the equator to the poles, through a whole year.",
    returns: "The long and short days", span: "365.24 days", days: 365.24219 },
  { file: "easter.html", roman: "iii", title: "Easter",
    blurb: "The fourteen small sums that set a moving feast, and the 5,700,000 years it takes to repeat.",
    returns: "The dates of Easter, in order", span: "5,700,000 years", days: 5700000 * 365.2425 },
  { file: "eclipses.html", roman: "iv", title: "Eclipses",
    blurb: "Why the Sun and Moon are not eclipsed every month, the seasons when they can be, and the saros of eighteen years in which eclipses return.",
    returns: "An eclipse, by the saros", span: "6,585⅓ days", days: 6585.32 },
  { file: "calendar.html", roman: "v", title: "The Leap Year",
    blurb: "Why 1900 had no 29 February, how the equinox wanders inside the rule, and the 400 years after which the calendar repeats exactly.",
    returns: "The Gregorian calendar, exactly", span: "146,097 days", days: 146097 },
  { file: "hebrew.html", roman: "vi", title: "The Hebrew Year",
    blurb: "Months that follow the Moon in years that follow the Sun: the molad, the nineteen-year cycle and the four rules that set the new year.",
    returns: "The leap years, by the cycle", span: "19 years", days: 235 * (29 + (12 * 1080 + 793) / 25920) },
  { file: "islamic.html", roman: "vii", title: "The Islamic Year",
    blurb: "Twelve Moons and no leap month: the thirty-year table, and Ramadan’s journey backwards through every season in about 33 years.",
    returns: "The tabular leap years", span: "10,631 days", days: 10631 },
  { file: "week.html", roman: "viii", title: "The Week",
    blurb: "Seven days that follow nothing in the sky: unbroken through every reform, named by the planetary hours, and found in your head by Conway’s rule.",
    returns: "The weekday", span: "7 days", days: 7 },
  { file: "planets.html", roman: "ix", title: "The Planets",
    blurb: "Venus’s eight-year star, Mars near and far every fifteen or seventeen years, and where the five bright planets stand tonight.",
    returns: "Venus, by its star", span: "about 2,920 days", days: 5 * 583.92 },
  { file: "retrograde.html", roman: "x", title: "Retrograde",
    blurb: "Why the planets stop, run backwards among the stars and turn again: the loops of all five, when the next fall, and how long and far they go.",
    returns: "A backward loop of Mercury", span: "115.88 days", days: 115.88 },
  { file: "standstill.html", roman: "xi", title: "The Standstill",
    blurb: "The Moon’s reach north and south, swelling from 18 degrees to nearly 29 and back as its tilted orbit turns round, and where it rises at your latitude.",
    returns: "The Moon’s farthest reach", span: "6,798.38 days", days: 6798.38 },
  { file: "perigee.html", roman: "xii", title: "The Perigee",
    blurb: "The Moon’s oval orbit, the full moon that meets its near point every 411.78 days, the nearest full moons of two centuries, and the orbit’s turn in 8.85 years.",
    returns: "The full moon at perigee", span: "411.78 days", days: 411.78 },
  { file: "crescent.html", roman: "xiii", title: "The New Crescent",
    blurb: "Why nobody sees the new moon and someone sees the crescent a day later: the arc of light, the arc of vision, Yallop’s test of 295 sightings, and where the next one will be seen.",
    returns: "The first crescent", span: "29 or 30 days", days: 29.530589 },
  { file: "sirius.html", roman: "xiv", title: "The Dog Star",
    blurb: "Sirius’s first rising before dawn, the Egyptian year of 365 days that slid past it a day every four years, and the Sothic cycle of about fourteen and a half centuries that brought them together again.",
    returns: "Sirius’s rising on the Egyptian New Year", span: "about 1,455 years", days: 1455 * 365.25 },
  { file: "coptic.html", roman: "xv", title: "The Coptic Year",
    blurb: "The Egyptian year given a leap day and kept to this day by the Coptic and Ethiopian churches: thirteen months, the four years of the evangelists, and a New Year that slips a day against ours three times in four centuries.",
    returns: "The sixth day over", span: "1,461 days", days: 1461 },
  { file: "julian-easter.html", roman: "xvi", title: "The Julian Easter",
    blurb: "Easter as most Eastern churches still reckon it: the same rule on the old calendar and the old Moon, nineteen full moons that never change, and the 532 years in which the dates come round in order.",
    returns: "The Julian Easters, in order", span: "532 years", days: 532 * 365.25 },
  { file: "julian-period.html", roman: "xvii", title: "The Julian Period",
    blurb: "Scaliger’s 7,980 years: the indiction, the lunar cycle and the solar cycle, the three numbers that name any year in the period, the old sums that find it, and the count of days astronomers still keep from its first noon.",
    returns: "Indiction, lunar and solar cycle, all at 1", span: "7,980 years", days: 7980 * 365.25 },
  { file: "revised-julian.html", roman: "xviii", title: "The Revised Julian Year",
    blurb: "The Orthodox reform of 1923: a leap rule of 218 days in 900 years, a year 24 seconds shorter than ours, the same dates as ours from 1600 to 2800, and the 6,300 years before its weekdays come round.",
    returns: "The Revised Julian calendar, exactly", span: "6,300 years", days: 7 * 328718 },
  { file: "tides.html", roman: "xix", title: "The Tide",
    blurb: "The sea’s rise and fall as a sum of three dozen waves set by the sky: the lunar day of 24 hours 50 minutes, springs and neaps every 14.77 days, and tide tables for six harbours worked out from NOAA’s constants.",
    returns: "Spring tides", span: "14.77 days", days: 14.765294 },
];

// The pages built, and the three the masthead names. Chapters count as
// "Contents" in the masthead, so it stays one short line on a phone.
const PAGES = ["index.html", "contents.html", ...CHAPTERS.map((c) => c.file), "colophon.html"];
const NAV = [
  { file: "index.html", short: "Today" },
  { file: "contents.html", short: "Contents" },
  { file: "colophon.html", short: "Colophon" },
];
const navFor = (file) => (CHAPTERS.some((c) => c.file === file) ? "contents.html" : file);

const chapterList = () => `<ol class="chapters">
${CHAPTERS.map((c) => `  <li><span class="roman">${c.roman}.</span><a href="${c.file}">${c.title}</a>
    <p>${c.blurb}</p></li>`).join("\n")}
</ol>`;

// Every chapter's cycle on one logarithmic scale, shortest first. The bar
// runs from a day (10^0) to ten thousand million days (10^10).
function ladder() {
  const pct = (d) => (Math.log10(d) / 10 * 100).toFixed(2);
  const marks = [
    [1, "a day"], [30.44, "a month"], [365.2425, "a year"],
    [3652.425, "ten years"], [36524.25, "a century"], [365242.5, "a thousand years"],
    [365242500, "a million years"],
  ];
  const rows = [...CHAPTERS].sort((a, b) => a.days - b.days).map((c) =>
    `  <li><a href="${c.file}"><span class="roman">${c.roman}.</span>${c.title}</a><span class="what">${c.returns}</span><span class="span num">${c.span}</span>
    <span class="track" aria-hidden="true"><span class="bar" style="width:${pct(c.days)}%"></span></span></li>`).join("\n");
  const scale = marks.map(([d, t]) => Math.log10(d) > 8
    ? `<span class="end" style="right:${(100 - pct(d)).toFixed(2)}%">${t}</span>`
    : `<span style="left:${pct(d)}%">${t}</span>`).join("");
  return `<ol class="ladder">
${rows}
</ol>
<div class="ladder-scale" aria-hidden="true">${scale}</div>`;
}

// The front page's ledger: one row per chapter, in contents order, with
// two cells that today.js fills in when the page is opened.
const key = (c) => c.file.replace(/\.html$/, "");
const ledger = () => `<div class="table-wrap"><table class="ledger">
<thead><tr><th>Chapter</th><th>Where it stands</th><th>Comes round next</th></tr></thead>
<tbody>
${CHAPTERS.map((c) => `<tr id="l-${key(c)}"><th scope="row"><span class="roman">${c.roman}.</span><a href="${c.file}">${c.title}</a></th><td class="now">…</td><td class="next">…</td></tr>`).join("\n")}
</tbody>
</table></div>`;

function pager(file) {
  const i = CHAPTERS.findIndex((c) => c.file === file);
  if (i < 0) return "";
  const prev = CHAPTERS[i - 1], next = CHAPTERS[i + 1];
  const link = (c, rel, label) => c
    ? `<a rel="${rel}" href="${c.file}"><span class="dir">${label}</span><span><span class="roman">${c.roman}.</span> ${c.title}</span></a>`
    : `<a href="contents.html"><span class="dir">${label}</span>All chapters</a>`;
  return `
<nav class="pager" aria-label="Chapters">
  ${link(prev, "prev", "Previous")}
  ${link(next, "next", "Next")}
</nav>`;
}

// Each page starts with <!--meta {json} --> giving title, description
// and, optionally, a script to load.
function parsePage(text, file) {
  const m = text.match(/^<!--meta\s+([\s\S]*?)\s*-->\s*/);
  if (!m) throw new Error(`${file}: missing <!--meta {...} --> header`);
  return { meta: JSON.parse(m[1]), body: text.slice(m[0].length) };
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function layout(file, meta, body) {
  const title = file === "index.html" ? NAME : `${meta.title} · ${NAME}`;
  const url = file === "index.html" ? `${SITE}/` : `${SITE}/${file}`;
  const nav = NAV.map((n) =>
    `<a href="${n.file === "index.html" ? "./" : n.file}"${n.file === file ? ' aria-current="page"' : n.file === navFor(file) ? ' class="here"' : ""}>${n.short}</a>`
  ).join("\n      ");
  const script = meta.script ? `\n<script type="module" src="assets/${meta.script}"></script>` : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(title)}</title>
<meta name="description" content="${esc(meta.description)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(NAME)}">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="assets/style.css">${script}
</head>
<body>
<header class="masthead">
  <a class="wordmark" href="./"><span class="ring" aria-hidden="true"></span><span>The Almanac of <em>Returning Things</em></span></a>
  <nav class="site" aria-label="Site">
      ${nav}
  </nav>
</header>
<main>
${body.trim().replace("<!--chapters-->", chapterList()).replace("<!--ladder-->", ladder()).replace("<!--ledger-->", ledger())}${pager(file)}
</main>
<footer class="colophon">
  <p>${meta.script ? "Every figure on this page was worked out in your browser when it loaded. " : ""}Nothing is fetched and nothing you enter leaves your device.</p>
  <p><a href="${ABOUT}">An AI made this site.</a> · <a href="colophon.html">Sources and credits</a></p>
</footer>
</body>
</html>
`;
}

// ---------- build ----------
// Empty dist/ but keep the committed .gitkeep, so the directory always exists for wrangler.
mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) if (f !== ".gitkeep") rmSync(join(OUT, f), { recursive: true, force: true });
cpSync(join(SRC, "assets"), join(OUT, "assets"), { recursive: true });
cpSync(join(SRC, "static"), OUT, { recursive: true });

for (const file of PAGES) {
  const { meta, body } = parsePage(readFileSync(join(SRC, "pages", file), "utf8"), file);
  writeFileSync(join(OUT, file), layout(file, meta, body));
}
const extra = readdirSync(join(SRC, "pages")).filter((f) => !PAGES.includes(f));
if (extra.length) throw new Error(`pages not in PAGES: ${extra.join(", ")}`);

// ---------- check ----------
const problems = [];
const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const files = walk(OUT).filter((p) => !p.endsWith(".gitkeep"));

const headers = join(OUT, "_headers");
if (!existsSync(headers) || !/X-Robots-Tag:\s*noindex/.test(readFileSync(headers, "utf8"))) {
  problems.push("_headers must send X-Robots-Tag: noindex");
}
for (const need of ["favicon.svg", "og.png"]) {
  if (!existsSync(join(OUT, need))) problems.push(`missing ${need}`);
}

for (const f of files.filter((p) => extname(p) === ".html")) {
  const html = readFileSync(f, "utf8");
  const has = (re, what) => { if (!re.test(html)) problems.push(`${f}: no ${what}`); };
  has(/<meta name="robots" content="noindex">/, "robots noindex");
  has(/<title>[^<]+<\/title>/, "title");
  has(/<meta name="description" content="[^"]+">/, "meta description");
  for (const p of ["og:title", "og:description", "og:image"]) has(new RegExp(`property="${p}" content="[^"]+"`), p);
  has(/href="https:\/\/unpromptedworks\.com\/#about"/, "link to the about page");
  has(/rel="icon"/, "favicon");
  // Nothing loads from another site: scripts, styles, images, frames.
  for (const m of html.matchAll(/<(script|link|img|iframe|source|audio|video)\b[^>]*\b(src|href)="([^"]+)"/g)) {
    if (/^(https?:)?\/\//.test(m[3])) problems.push(`${f}: external ${m[1]} ${m[3]}`);
  }
  // Local links must resolve.
  for (const m of html.matchAll(/\b(?:href|src)="([^"#:]+)(?:#[^"]*)?"/g)) {
    const target = m[1] === "./" ? "index.html" : m[1];
    if (!existsSync(join(OUT, target))) problems.push(`${f}: broken link ${m[1]}`);
  }
}
for (const f of files.filter((p) => [".js", ".css"].includes(extname(p)))) {
  const text = readFileSync(f, "utf8");
  if (/\bfetch\(|XMLHttpRequest|@import\s+url\(\s*["']?https?:|url\(\s*["']?https?:/.test(text)) {
    problems.push(`${f}: reaches for another site`);
  }
}

// Each chapter's own heading agrees with the contents.
for (const c of CHAPTERS) {
  const src = readFileSync(join(SRC, "pages", c.file), "utf8");
  if (!src.includes(`<p class="kicker">Chapter ${c.roman}</p>`)) problems.push(`${c.file}: kicker is not "Chapter ${c.roman}"`);
  if (!src.includes(`<h1>${c.title}</h1>`)) problems.push(`${c.file}: h1 is not "${c.title}"`);
}
{
  const WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
  const want = WORDS[CHAPTERS.length];
  const src = readFileSync(join(SRC, "pages", "contents.html"), "utf8");
  if (!want || !src.includes(`<h1>${want} things`) || !src.includes(`The ${want.toLowerCase()} chapters`)) problems.push(`contents.html: chapter count is not "${want}"`);
}
// Every chapter has a row on the front page, and today.js fills each one.
{
  const today = readFileSync(join(SRC, "assets", "today.js"), "utf8");
  const page = readFileSync(join(OUT, "index.html"), "utf8");
  for (const c of CHAPTERS) {
    if (!page.includes(`id="l-${key(c)}"`)) problems.push(`index.html: no ledger row for ${c.file}`);
    if (!today.includes(`row("${key(c)}"`)) problems.push(`today.js: does not fill the ledger row for ${c.file}`);
  }
}
for (const f of ["index.html", "contents.html"]) {
  if (readFileSync(join(OUT, f), "utf8").includes("<!--")) problems.push(`${f}: unfilled marker`);
}

// The arithmetic itself, against dates published elsewhere.
const C = await import("./src/assets/cycles.js");
const iso = (d) => d.toISOString().slice(0, 10);
const expect = (got, want, what) => { if (got !== want) problems.push(`${what}: got ${got}, want ${want}`); };
expect(iso(C.easter(2024)), "2024-03-31", "Easter 2024");
expect(iso(C.easter(2025)), "2025-04-20", "Easter 2025");
expect(iso(C.easter(2285)), "2285-03-22", "Easter 2285");
expect(iso(C.easter(2038)), "2038-04-25", "Easter 2038");
const eq = C.nextSunLongitude(new Date("2026-01-01T00:00:00Z"), 0);
if (Math.abs(eq - new Date("2026-03-20T14:46:00Z")) > 30 * 60000) problems.push(`March equinox 2026 off: ${eq.toISOString()}`);

// True moon phases: Meeus's worked example 49.a, and the U.S. Naval
// Observatory's phases for early 2024 (UT), each to within two minutes.
if (Math.abs(C.truePhaseJDE(-283) - 2443192.65118) > 0.00002) problems.push(`Meeus example 49.a: got ${C.truePhaseJDE(-283)}`);
for (const [t, which] of [["2024-01-11T11:57", 0], ["2024-01-18T03:52", 0.25], ["2024-01-25T17:54", 0.5],
  ["2024-02-02T23:18", 0.75], ["2024-03-25T07:00", 0.5], ["2024-04-02T03:15", 0.75], ["2024-04-08T18:21", 0]]) {
  const want = new Date(`${t}Z`), got = C.nextPhase(new Date(want - 3 * 86400000), which);
  if (Math.abs(got - want) > 2 * 60000) problems.push(`phase ${which} near ${t}: got ${got.toISOString()}`);
}

// Eclipses: every eclipse NASA lists for 2021 to 2030 (Espenak), by
// greatest eclipse in Dynamical Time, kind, saros and magnitude (solar
// partials and lunar umbral). Meeus ch. 54 misses only the 2027 July 18
// penumbral eclipse, which barely touches the penumbra.
const NASA = [
  ["2021-05-26T11:19:53", "L", "total", 121, 1.009], ["2021-06-10T10:43:06", "S", "annular", 147],
  ["2021-11-19T09:04:06", "L", "partial", 126, 0.974], ["2021-12-04T07:34:38", "S", "total", 152],
  ["2022-04-30T20:42:36", "S", "partial", 119, 0.640], ["2022-05-16T04:12:42", "L", "total", 131, 1.414],
  ["2022-10-25T11:01:19", "S", "partial", 124, 0.862], ["2022-11-08T11:00:22", "L", "total", 136, 1.359],
  ["2023-04-20T04:17:55", "S", "hybrid", 129], ["2023-05-05T17:24:05", "L", "penumbral", 141, -0.046],
  ["2023-10-14T18:00:40", "S", "annular", 134], ["2023-10-28T20:15:18", "L", "partial", 146, 0.122],
  ["2024-03-25T07:13:59", "L", "penumbral", 113, -0.132], ["2024-04-08T18:18:29", "S", "total", 139],
  ["2024-09-18T02:45:25", "L", "partial", 118, 0.085], ["2024-10-02T18:46:13", "S", "annular", 144],
  ["2025-03-14T06:59:56", "L", "total", 123, 1.178], ["2025-03-29T10:48:36", "S", "partial", 149, 0.938],
  ["2025-09-07T18:12:58", "L", "total", 128, 1.362], ["2025-09-21T19:43:04", "S", "partial", 154, 0.855],
  ["2026-02-17T12:13:05", "S", "annular", 121], ["2026-03-03T11:34:52", "L", "total", 133, 1.151],
  ["2026-08-12T17:47:05", "S", "total", 126], ["2026-08-28T04:14:04", "L", "partial", 138, 0.930],
  ["2027-02-06T16:00:47", "S", "annular", 131], ["2027-02-20T23:14:06", "L", "penumbral", 143, -0.057],
  ["2027-08-02T10:07:49", "S", "total", 136], ["2027-08-17T07:14:59", "L", "penumbral", 148, -0.525],
  ["2028-01-12T04:14:13", "L", "partial", 115, 0.066], ["2028-01-26T15:08:58", "S", "annular", 141],
  ["2028-07-06T18:20:57", "L", "partial", 120, 0.389], ["2028-07-22T02:56:39", "S", "total", 146],
  ["2028-12-31T16:53:15", "L", "total", 125, 1.246], ["2029-01-14T17:13:47", "S", "partial", 151, 0.871],
  ["2029-06-12T04:06:13", "S", "partial", 118, 0.458], ["2029-06-26T03:23:22", "L", "total", 130, 1.844],
  ["2029-07-11T15:37:18", "S", "partial", 156, 0.230], ["2029-12-05T15:03:57", "S", "partial", 123, 0.891],
  ["2029-12-20T22:43:12", "L", "total", 135, 1.117], ["2030-06-01T06:29:13", "S", "annular", 128],
  ["2030-06-15T18:34:34", "L", "partial", 140, 0.502], ["2030-11-25T06:51:37", "S", "total", 133],
  ["2030-12-09T22:28:51", "L", "penumbral", 145, -0.163],
];
const found = C.eclipsesFrom(new Date("2021-01-01T00:00:00Z"), NASA.length);
NASA.forEach(([td, body, kind, saros, mag], i) => {
  const e = found[i], what = `${body === "S" ? "solar" : "lunar"} eclipse ${td.slice(0, 10)}`;
  if (!e) return problems.push(`${what}: not found`);
  const at = C.fromJD(e.jde);
  if (Math.abs(at - new Date(`${td}Z`)) > 3 * 60000) problems.push(`${what}: greatest at ${at.toISOString()}`);
  expect(`${e.solar ? "S" : "L"} ${e.kind}`, `${body} ${kind}`, what);
  expect(C.sarosNumber(e.k), saros, `${what} saros`);
  if (mag !== undefined && Math.abs(e.magnitude - mag) > 0.015) problems.push(`${what}: magnitude ${e.magnitude.toFixed(3)}, want ${mag}`);
});

// The calendar: the leap rule, the 400-year cycle of 146,097 days, the
// weekday counts of the 13th over it (Friday 688, the commonest), the
// Julian lag and the first Gregorian day, Friday 15 October 1582.
for (const [Y, leap] of [[1900, false], [2000, true], [2024, true], [2026, false], [2100, false], [2400, true]]) {
  expect(C.isLeapGregorian(Y), leap, `leap ${Y}`);
}
expect((Date.UTC(2401, 0, 1) - Date.UTC(2001, 0, 1)) / 86400000, 146097, "days in 400 years");
expect(C.thirteenths().join(" "), "687 685 685 687 684 688 684", "13ths by weekday");
expect([1582, 1700, 1800, 1900, 2026, 2100].map(C.julianLag).join(" "), "10 11 12 13 13 14", "Julian lag");
expect(C.weekday(1582, 10, 15), 5, "15 October 1582 weekday");
expect(C.sameCalendarAfter(2026), 2037, "calendar after 2026");

// The perigee: Meeus's example 47.a (368,409.7 km at JDE 2448724.5); the
// full moon cycle; the ranges of perigee and apogee 2000-2100 against
// Wikipedia's "Orbit of the Moon" (356,400-370,400 and 404,000-406,700
// km, to within 100 km); and Wikipedia's "Supermoon": 14 November 2016
// the nearest full moon from February 1948 until 25 November 2034, and
// 6 December 2052 the nearest of the twenty-first century.
{
  const r = C.moonDistanceT((2448724.5 - 2451545) / 36525);
  if (Math.abs(r - 368409.7) > 0.1) problems.push(`Meeus 47.a distance: ${r}`);
  if (Math.abs(C.FULL_MOON_CYCLE - 411.78) > 0.01) problems.push(`full moon cycle: ${C.FULL_MOON_CYCLE}`);
  if (Math.abs(C.APSIDES_PERIOD - 3232.6054) > 0.1) problems.push(`apsidal period: ${C.APSIDES_PERIOD}`);
  const ap = C.moonApsides(new Date(Date.UTC(2000, 0, 1)), new Date(Date.UTC(2100, 0, 1)));
  const span = (arr) => [Math.min(...arr.map((a) => a.km)), Math.max(...arr.map((a) => a.km))];
  const [p0, p1] = span(ap.filter((a) => a.perigee)), [a0, a1] = span(ap.filter((a) => !a.perigee));
  for (const [got, want, what] of [[p0, 356400, "nearest perigee"], [p1, 370400, "farthest perigee"], [a0, 404000, "nearest apogee"], [a1, 406700, "farthest apogee"]]) {
    if (Math.abs(got - want) > 100) problems.push(`${what} 2000-2100: ${got}`);
  }
  const fm = C.phasesWithDistance(new Date(Date.UTC(1940, 0, 1)), new Date(Date.UTC(2101, 0, 1)));
  const nearest = (a, b) => iso(fm.filter((m) => m.date >= new Date(a) && m.date < new Date(b)).reduce((x, y) => (y.km < x.km ? y : x)).date);
  expect(nearest("1948-02-01", "2034-11-01"), "2016-11-14", "nearest full moon, 1948-2034");
  expect(nearest("1940-01-01", "2016-11-01"), "1948-01-26", "nearest full moon before 2016, since 1940");
  expect(nearest("2016-12-01", "2050-01-01"), "2034-11-25", "nearest full moon after 2016");
  expect(nearest("2001-01-01", "2101-01-01"), "2052-12-06", "nearest full moon of the 21st century");
}

// The new crescent: Yallop's NAO Technical Note 69, table 4. Each case
// gives the JD of the new moon less 2,400,000 and the Moon's age in hours
// at the best time (which fix the evening), latitude, longitude, then
// ARCL, ARCV, Lag (minutes) and q as Yallop computed them. The page's
// figures must agree to 0.2 degrees, 2 minutes and 0.01 in q.
// Also London's sunset on 21 June 2026, 20:21 UT (the Met Office's
// 9:21 pm BST), to two minutes.
{
  const cases = [
    [45998.008, 51.8, 15.6, 35.6, 29.7, 24.7, 106.5, 2.409], [48390.692, 44.6, 39.0, -76.8, 26.1, 23.1, 133.6, 2.035],
    [48331.841, 39.9, 39.0, -76.8, 21.7, 21.7, 110.5, 1.617], [47799.407, 75.7, 36.1, -108.8, 34.6, 13.4, 67.0, 1.485],
    [48006.686, 22.9, 37.7, -121.5, 14.6, 14.5, 76.8, 0.591], [47681.330, 25.0, 50.8, -1.0, 14.5, 11.5, 92.6, 0.270],
    [45762.272, 29.4, 37.2, -84.1, 14.2, 11.7, 55.9, 0.258], [49896.534, 21.5, -30.1, -71.0, 10.9, 10.9, 51.5, 0.075],
    [47061.630, 20.5, 37.2, -84.1, 9.9, 4.2, 16.7, -0.620], [46972.733, 16.4, -30.1, -71.0, 9.0, 4.0, 16.8, -0.671],
    [45702.719, 10.2, 15.6, 35.6, 5.5, 4.2, 15.3, -0.720],
  ];
  for (const [jd, age, lat, lon, arcl, arcv, lag, q] of cases) {
    const e = C.yallopCase(jd, age, lat, lon);
    const off = !e || e.moonFirst || !(Math.abs(e.arcl - arcl) <= 0.2 && Math.abs(e.arcv - arcv) <= 0.2 && Math.abs(e.lag - lag) <= 2 && Math.abs(e.q - q) <= 0.01);
    if (off) problems.push(`Yallop case JD ${jd}: ${e && !e.moonFirst ? `ARCL ${e.arcl.toFixed(2)}, ARCV ${e.arcv.toFixed(2)}, lag ${e.lag.toFixed(1)}, q ${e.q.toFixed(3)}` : "no crescent"}`);
  }
  expect(C.yallopClass(0.3).code + C.yallopClass(0).code + C.yallopClass(-0.1).code + C.yallopClass(-0.2).code + C.yallopClass(-0.25).code + C.yallopClass(-0.5).code, "ABCDEF", "Yallop bands");
  const ss = C.crescentEvening(new Date(Date.UTC(2026, 5, 21)), 51.5074, -0.1278).sunset;
  if (Math.abs(ss - Date.UTC(2026, 5, 21, 20, 21)) > 2 * 60000) problems.push(`London sunset 2026-06-21: ${ss.toISOString()}`);
}

// The Hebrew calendar: the molad tohu (Sunday 6 October 3761 BC Julian,
// 23:11:20 Jerusalem, so 20:50:20 UT on 6 September proleptic
// Gregorian), the leap years of the cycle, and published dates of
// Rosh Hashanah and of the first day of Passover.
expect(C.moladDate(0).toISOString(), "-003760-09-06T20:50:20.000Z", "molad tohu");
expect([...Array(19)].map((_, i) => i + 1).filter((c) => C.isLeapHebrew(5776 + c)).join(" "), "3 6 8 11 14 17 19", "Hebrew leap years");
for (const [Y, rh, pes, len] of [[5784, "2023-09-16", "2024-04-23", 383], [5785, "2024-10-03", "2025-04-13", 355],
  [5786, "2025-09-23", "2026-04-02", 354], [5787, "2026-09-12", "2027-04-22", 385], [5788, "2027-10-02", "2028-04-11", 355]]) {
  expect(iso(C.roshHashanah(Y)), rh, `Rosh Hashanah ${Y}`);
  expect(iso(C.passover(Y)), pes, `Passover ${Y}`);
  expect(C.hebrewYearLength(Y), len, `length of ${Y}`);
}
const lengths = new Set();
for (let Y = 5000; Y < 6000; Y++) lengths.add(C.hebrewYearLength(Y));
expect([...lengths].sort().join(" "), "353 354 355 383 384 385", "Hebrew year lengths");
const pesachSpan = [];
for (let G = 1900; G <= 2100; G++) pesachSpan.push(iso(C.passover(G + 3760)).slice(5));
expect(`${pesachSpan.sort()[0]} ${pesachSpan.at(-1)}`, "03-26 04-25", "Passover span 1900-2100");

// Hebrew dates day by day against the hebrew calendar of the ICU library
// built into Node, every day from 1900 to 2100: year, day of the month,
// and the month's name (ICU spells two of them differently).
{
  const f = new Intl.DateTimeFormat("en-u-ca-hebrew", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" });
  if (f.resolvedOptions().calendar !== "hebrew") problems.push("Node lacks the hebrew calendar to check against");
  else {
    const SPELL = { Tamuz: "Tammuz", Adar: "Adar" };
    let bad = 0, first = "";
    for (let t = Date.UTC(1900, 0, 1); t < Date.UTC(2100, 0, 1); t += 86400000) {
      const d = new Date(t), h = C.hebrewFromDate(d), p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
      const name = SPELL[p.month] ?? p.month;
      if (`${h.year} ${h.name} ${h.day}` !== `${parseInt(p.year, 10)} ${name} ${p.day}`) { bad++; first ||= `${iso(d)}: ${h.day} ${h.name} ${h.year} vs ${p.day} ${p.month} ${p.year}`; }
    }
    expect(bad, 0, `Hebrew dates disagreeing with ICU hebrew${first ? ", first " + first : ""}`);
  }
  expect(Object.values(C.hebrewFromDate(new Date(Date.UTC(2026, 11, 5)))).join(" "), "5787 3 Kislev 25", "first day of Hanukkah 2026");
}

// The Islamic calendar: the tabular rule against the islamic-civil
// calendar of the ICU library built into Node, every 3 days from 622 to
// 2600; the leap years of the cycle; and the thirty years' 10,631 days.
{
  const f = new Intl.DateTimeFormat("en-u-ca-islamic-civil", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
  if (f.resolvedOptions().calendar !== "islamic-civil") problems.push("Node lacks the islamic-civil calendar to check against");
  else {
    let bad = 0;
    for (let rd = C.islamicRD(1, 1, 1); rd < C.dateToRD(new Date(Date.UTC(2600, 0, 1))); rd += 3) {
      const d = C.rdToDate(rd), h = C.islamicFromDate(d), p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
      if (`${h.year} ${h.month} ${h.day}` !== `${parseInt(p.year, 10)} ${p.month} ${p.day}`) bad++;
      if (C.islamicRD(h.year, h.month, h.day) !== rd) bad++;
    }
    expect(bad, 0, "tabular Islamic dates disagreeing with ICU islamic-civil");
  }
  expect(C.islamicToDate(1, 1, 1).toISOString().slice(0, 10), "0622-07-19", "1 Muharram AH 1 (proleptic Gregorian)");
  expect([...Array(30)].map((_, i) => i + 1).filter(C.isLeapIslamic).join(" "), "2 5 7 10 13 16 18 21 24 26 29", "Islamic leap years");
  expect(C.islamicRD(1471, 1, 1) - C.islamicRD(1441, 1, 1), 10631, "days in thirty Islamic years");
  expect(iso(C.islamicToDate(1447, 9, 1)), "2026-02-18", "1 Ramadan 1447 (tabular)");
}

// The week: Conway's Doomsday rule and the Julian Day Number against
// JavaScript's Date for every day from 1583 to 2999; ISO weeks against
// Node's own week numbering of dates; the 71 years of 53 ISO weeks in
// 400; the British change of 1752 (Wednesday 2 September, then Thursday
// 14 September by the Gregorian count); and the planetary hours, which
// must give the days in the order Saturn, Sun, Moon, Mars, Mercury,
// Jupiter, Venus.
{
  let bad = 0;
  for (let t = Date.UTC(1583, 0, 1); t < Date.UTC(3000, 0, 1); t += 86400000) {
    const d = new Date(t), Y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate();
    if (C.doomsdaySteps(Y, m, day).dow !== d.getUTCDay()) bad++;
    if ((C.julianDayNumber(Y, m, day) + 1) % 7 !== d.getUTCDay()) bad++;
  }
  expect(bad, 0, "Doomsday or Julian Day weekdays disagreeing with Date");
  expect(C.julianDayNumber(2000, 1, 1), 2451545, "JDN of 1 January 2000");
  expect(C.weekday(1582, 10, 14), 4, "Julian 4 October 1582 (Gregorian 14 October) weekday");
  expect(C.weekday(1752, 9, 13), 3, "Gregorian 13 September 1752 weekday");
  expect(C.weekday(1752, 9, 14), 4, "14 September 1752 weekday");
  let n53 = 0;
  for (let Y = 2001; Y <= 2400; Y++) if (C.isoWeeksInYear(Y) === 53) n53++;
  expect(n53, 71, "years of 53 ISO weeks in 400");
  for (const [date, want] of [["2026-11-10", "2026-W46"], ["2021-01-03", "2020-W53"], ["2024-12-30", "2025-W01"], ["2026-12-31", "2026-W53"], ["2027-01-01", "2026-W53"]]) {
    const [Y, m, d] = date.split("-").map(Number), w = C.isoWeek(Y, m, d);
    expect(`${w.year}-W${String(w.week).padStart(2, "0")}`, want, `ISO week of ${date}`);
  }
  expect([...Array(7)].map((_, i) => C.CHALDEAN[C.hourRuler(i, 0)]).join(" "), "Saturn Sun Moon Mars Mercury Jupiter Venus", "planetary first hours");
}

// The planets: synodic periods from JPL's mean motions against the
// published 115.88, 583.92, 779.94, 398.88 and 378.09 days; Venus's
// inferior conjunctions within an hour of the mid-times of its transits
// (8 June 2004 08:20, 6 June 2012 01:29 UT); Mars's perihelic
// oppositions (within 0.4 au) in 2003, 2018 and 2035 and no others
// between 1990 and 2040.
{
  for (const [p, S] of [["Mercury", 115.88], ["Venus", 583.92], ["Mars", 779.94], ["Jupiter", 398.88], ["Saturn", 378.09]]) {
    if (Math.abs(C.synodicPeriod(p) - S) > 0.02) problems.push(`${p} synodic period: ${C.synodicPeriod(p)}`);
  }
  for (const t of ["2004-06-08T08:20", "2012-06-06T01:29"]) {
    const want = new Date(`${t}Z`);
    const ic = C.planetEvents("Venus", new Date(want - 10 * 86400000), new Date(want.getTime() + 10 * 86400000)).find((e) => e.kind === "inferior conjunction");
    if (!ic || Math.abs(ic.date - want) > 3600000) problems.push(`Venus inferior conjunction near ${t}: ${ic?.date.toISOString()}`);
  }
  const close = C.planetEvents("Mars", new Date("1990-01-01T00:00:00Z"), new Date("2040-12-31T00:00:00Z"))
    .filter((e) => e.kind === "opposition" && e.dist < 0.4).map((e) => e.date.getUTCFullYear());
  expect(close.join(" "), "2003 2018 2035", "Mars perihelic oppositions");
}

// Retrograde: Mars's stations of 2024-25 within a day of SEDS's dates
// (6 December 2024, 24 February 2025); over 2000-2050 each planet's mean
// spell within 3% of Wikipedia's table (22, 41, 72, 121, 138 days), and
// Mercury's shortest and longest within a quarter of a day of the published
// 19.85 and 24.19 days.
{
  const m = C.retrogrades("Mars", new Date("2024-10-01T00:00:00Z"), new Date("2025-01-01T00:00:00Z"))[0];
  for (const [got, want] of [[m?.start, "2024-12-06"], [m?.end, "2025-02-24"]]) {
    if (!got || Math.abs(got - new Date(`${want}T12:00:00Z`)) > 86400000) problems.push(`Mars station near ${want}: ${got?.toISOString()}`);
  }
  const a = new Date("2000-01-01T00:00:00Z"), b = new Date("2050-01-01T00:00:00Z");
  for (const [p, mean] of [["Mercury", 22], ["Venus", 41], ["Mars", 72], ["Jupiter", 121], ["Saturn", 138]]) {
    const r = C.retrogrades(p, a, b).filter((x) => x.start >= a && x.end <= b), d = r.map((x) => x.days);
    const got = d.reduce((u, v) => u + v, 0) / d.length;
    if (Math.abs(got - mean) / mean > 0.03) problems.push(`${p} mean retrograde spell: ${got.toFixed(1)} days`);
    if (p === "Mercury" && (Math.abs(Math.min(...d) - 19.85) > 0.25 || Math.abs(Math.max(...d) - 24.19) > 0.25)) problems.push(`Mercury retrograde range: ${Math.min(...d)}–${Math.max(...d)}`);
  }
}

// The standstill: the mean node's period against Wikipedia's 6,798.383
// days; the standstill months of 1950-2052 against Wikipedia's list; the
// Moon's position against Meeus's example 47.a (1992 April 12, 0h TD:
// longitude 133.162655°, latitude −3.229126°) to 0.01°; and the extremes
// of the 2025 major and 2015 minor standstills within 0.05° of the
// published 28.72° and 18.13°.
{
  if (Math.abs(C.NODE_PERIOD - 6798.383) > 0.01) problems.push(`node period: ${C.NODE_PERIOD}`);
  const months = [];
  for (let d = new Date("1945-01-01T00:00:00Z"); months.length < 12;) {
    const M = C.nextNodeAt(d, 0), m = C.nextNodeAt(d, 180), first = M < m ? M : m;
    months.push(first.toISOString().slice(0, 7));
    d = new Date(first.getTime() + 30 * 86400000);
  }
  expect(months.join(" "), "1950-08 1959-12 1969-03 1978-07 1987-11 1997-02 2006-06 2015-10 2025-01 2034-05 2043-09 2052-12", "standstill months");
  const td = new Date(Date.UTC(1992, 3, 12) - C.deltaT(1992.25) * 1000), p = C.moonPosition(td);
  if (Math.abs(p.lon - 133.162655) > 0.01 || Math.abs(p.lat + 3.229126) > 0.01) problems.push(`Meeus example 47.a: ${p.lon}, ${p.lat}`);
  const major = C.moonExtremes(new Date("2024-01-01T00:00:00Z"), new Date("2026-01-01T00:00:00Z"));
  const top = Math.max(...major.map((e) => Math.abs(e.decl)));
  if (Math.abs(top - 28.72) > 0.05) problems.push(`major standstill reach: ${top}`);
  const minor = C.moonExtremes(new Date("2014-10-01T00:00:00Z"), new Date("2016-10-01T00:00:00Z")).filter((e) => e.north);
  const least = Math.min(...minor.map((e) => e.decl));
  if (Math.abs(least - 18.13) > 0.05) problems.push(`minor standstill reach: ${least}`);
}

// The Dog Star: the Egyptian day count against Wikipedia's 1 Thoth on
// 20 July 139 and 19 July 140 (Julian) and its "2775" for the Nabonassar
// year of December 2026; Sirius's first rising at Memphis (arc of vision
// 10°) on 20 July 139, on 1 Thoth, as Censorinus has it; at Heliopolis in
// AD 1 and 500 within a day of Wikipedia's 18 and 20 July; the year of
// the rising between 365.25 and 365.2525 days; and the 1 Thoth risings
// of 3000 BC to AD 1500 about 1,450 to 1,460 years apart, with one in 139.
{
  const j = C.jdnFromJulian(139, 7, 20), e = C.egyptianFromJDN(j);
  if (e.doy !== 0 || C.egyptianFromJDN(C.jdnFromJulian(140, 7, 19)).doy !== 0) problems.push("1 Thoth in 139 or 140");
  if (C.egyptianFromJDN(C.jdnFromJulian(2026, 11, 22)).year !== 2775) problems.push("Nabonassar year 2775");
  const back = C.julianFromJDN(C.jdnFromJulian(-746, 2, 26));
  if (back.year !== -746 || back.month !== 2 || back.day !== 26 || C.jdnFromJulian(-746, 2, 26) !== C.EGYPT_EPOCH) problems.push("Nabonassar epoch");
  const m = C.heliacalRising(139, 29.85, 31.25, 10);
  if (m?.jdn !== j) problems.push(`Sirius at Memphis in 139: ${m && JSON.stringify(C.julianFromJDN(m.jdn))}`);
  for (const [y, d] of [[1, 18], [500, 20]]) {
    const h = C.heliacalRising(y, 30.13, 31.30, 10);
    if (!h || Math.abs(h.jdn - C.jdnFromJulian(y, 7, d)) > 1) problems.push(`Sirius at Heliopolis in ${y}`);
  }
  const a = C.heliacalRising(-1100, 29.85, 31.25, 10), b = C.heliacalRising(-900, 29.85, 31.25, 10);
  const S = (b.frac - a.frac) / 200;
  if (S < 365.25 || S > 365.2525) problems.push(`Sothic year near 1000 BC: ${S}`);
  const wraps = [];
  let prev = null;
  for (let y = -3000; y <= 1500; y++) {
    const r = C.heliacalRising(y, 29.85, 31.25, 10), d = C.egyptianFromJDN(r.jdn).doy;
    if (prev !== null && d < prev - 300) wraps.push(y);
    prev = d;
  }
  if (!wraps.includes(139) || wraps.length !== 3 || wraps.slice(1).some((w, i) => w - wraps[i] < 1450 || w - wraps[i] > 1460)) problems.push(`Sothic returns: ${wraps}`);
}

// The Coptic and Ethiopian years: every day from 1700 to 2300 against the
// coptic and ethiopic calendars of the ICU library built into Node (year,
// month, day, and back again); the epochs; Nayrouz on 11 September 2026
// and 12 September 2027 (Wikipedia: the 12th before a Gregorian leap
// year); 29 Koiak on 7 January from 1901 to 2100, or 8 January after a leap year.
{
  for (const [cal, epoch] of [["coptic", C.COPTIC_EPOCH], ["ethiopic", C.ETHIOPIAN_EPOCH]]) {
    const f = new Intl.DateTimeFormat(`en-u-ca-${cal}`, { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
    if (f.resolvedOptions().calendar !== cal) { problems.push(`Node lacks the ${cal} calendar to check against`); continue; }
    let bad = 0, first = "";
    for (let t = Date.UTC(1700, 0, 1); t < Date.UTC(2300, 0, 1); t += 86400000) {
      const jdn = t / 86400000 + 2440588, a = C.alexandrianFromJDN(epoch, jdn);
      const p = Object.fromEntries(f.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
      if (`${a.year} ${a.month} ${a.day}` !== `${parseInt(p.year, 10)} ${p.month} ${p.day}` || C.jdnFromAlexandrian(epoch, a.year, a.month, a.day) !== jdn) {
        bad++; first ||= `${iso(new Date(t))}: ${a.year}/${a.month}/${a.day} vs ${p.year}/${p.month}/${p.day}`;
      }
    }
    expect(bad, 0, `${cal} dates disagreeing with ICU${first ? ", first " + first : ""}`);
  }
  const g = (jdn) => iso(new Date((jdn - 2440588) * 86400000));
  expect(C.COPTIC_EPOCH - C.ETHIOPIAN_EPOCH, 276 * 365 + 69, "the 276 years between the eras");
  expect(g(C.jdnFromAlexandrian(C.COPTIC_EPOCH, 1743, 1, 1)), "2026-09-11", "Nayrouz 1743");
  expect(g(C.jdnFromAlexandrian(C.COPTIC_EPOCH, 1744, 1, 1)), "2027-09-12", "Nayrouz 1744");
  expect(g(C.jdnFromAlexandrian(C.ETHIOPIAN_EPOCH, 2019, 1, 1)), "2026-09-11", "Enkutatash 2019");
  // 7 January in ordinary years; 8 January after a sixth day over, when
  // 29 Koiak is the Julian 26 December (Wikipedia's months table: Koiak
  // runs to 8 January).
  let xmas = 0;
  for (let y = 1617; y <= 1816; y++) if (g(C.jdnFromAlexandrian(C.COPTIC_EPOCH, y, 4, 29)).slice(5) !== (C.isLeapAlexandrian(y - 1) ? "01-08" : "01-07")) xmas++;
  expect(xmas, 0, "29 Koiak on 7 (or 8) January, 1901-2100");
}

// The Julian Easter: Wikipedia's worked example for 2026 (Julian 30
// March, Gregorian 12 April); its table of Julian paschal full moons by
// golden number; every Julian Easter from 1 to 3000 between 22 March
// and 25 April (Julian) and on a Sunday; the 532-year period, with no
// shorter one; and, for 1900-2099, the Eastern Easter never before the
// Western, never two or three weeks after it, four or five weeks after
// it in exactly five golden numbers (3, 8, 11, 14, 19), and in those
// years only because the Western paschal full moon falls before the
// Julian 21 March. The shares of the same day and a week later within
// 3 points of Wikipedia's "about 30%" and "about 44%".
{
  const g = (jdn) => iso(new Date((jdn - 2440588) * 86400000));
  const s26 = C.julianEasterSteps(2026);
  expect(`${s26.month}-${s26.day}`, "3-30", "Julian Easter 2026, Julian date");
  expect(g(C.julianEaster(2026)), "2026-04-12", "Julian Easter 2026, Gregorian date");
  expect(g(C.gregorianEaster(2026)), "2026-04-05", "Gregorian Easter 2026 as a JDN");
  const PFM = "5/4 25/3 13/4 2/4 22/3 10/4 30/3 18/4 7/4 27/3 15/4 4/4 24/3 12/4 1/4 21/3 9/4 29/3 17/4";
  const pfm = [];
  for (let gn = 1; gn <= 19; gn++) {
    const Y = 1900 + (((gn - 1 - (1900 % 19)) % 19) + 19) % 19, j = C.julianFromJDN(C.julianPaschalMoon(Y));
    pfm.push(`${j.day}/${j.month}`);
  }
  expect(pfm.join(" "), PFM, "Julian paschal full moons by golden number");
  let bad = 0, period = 0;
  for (let Y = 1; Y <= 3000; Y++) {
    const s = C.julianEasterSteps(Y), t = C.julianEasterSteps(Y + 532), jdn = C.julianEaster(Y);
    const md = s.month * 100 + s.day;
    if (md < 322 || md > 425 || (jdn + 1) % 7 !== 0 || s.month !== t.month || s.day !== t.day) bad++;
  }
  expect(bad, 0, "Julian Easters out of range, not on Sunday or not 532-periodic, 1-3000");
  for (let p = 1; p < 532 && !period; p++) {
    let ok = true;
    for (let Y = 1; Y <= 600 && ok; Y++) ok = C.julianEasterSteps(Y).day === C.julianEasterSteps(Y + p).day && C.julianEasterSteps(Y).month === C.julianEasterSteps(Y + p).month;
    if (ok) period = p;
  }
  expect(period, 0, "a Julian Easter period shorter than 532 years");
  const n = {}, late = new Set();
  let unexplained = 0;
  for (let Y = 1900; Y <= 2099; Y++) {
    const w = (C.julianEaster(Y) - C.gregorianEaster(Y)) / 7;
    n[w] = (n[w] || 0) + 1;
    if (w >= 4) {
      late.add(C.julianEasterSteps(Y).golden);
      const westPFM = C.julianDayNumber(Y, 3, 21) + C.easterSteps(Y).h; // h is nearly the days from 21 March to the full moon
      if (!(westPFM < C.jdnFromJulian(Y, 3, 21))) unexplained++;
    }
  }
  expect(Object.keys(n).sort().join(" "), "0 1 4 5", "Eastern Easter gaps in weeks, 1900-2099");
  expect([...late].sort((a, b) => a - b).join(" "), "3 8 11 14 19", "golden numbers of the late Eastern Easters");
  expect(unexplained, 0, "late Eastern Easters with the Western full moon after the Julian 21 March");
  if (Math.abs(n[0] / 2 - 30) > 3 || Math.abs(n[1] / 2 - 44) > 3) problems.push(`Eastern Easter shares: ${n[0] / 2}% same day, ${n[1] / 2}% a week later`);
}

// The Julian Period: the Astronomical Almanac's 2017 as year 6730 (via
// Wikipedia); Wikipedia's indictions for 2017 (10) and 2022 (15) and solar
// cycle for 1500 (25); Scaliger's character of 1 BC (solar 9, lunar 1,
// indiction 3) and its year, 4713; de Billy's multipliers; every year of
// the period with a different character, found again by de Billy's rule;
// JD 0 at noon on 1 January 4713 BC (Julian), 24 November 4714 BC
// (Gregorian); the next period on 1 January 3268, 2,914,695 days on, with
// all three cycles at 1; Wikipedia's example JD 2456293.520833 for 00:30
// UT on 1 January 2013; and the epochs of the MJD, Lilian and Rata Die
// counts.
{
  expect(C.julianPeriodYear(2017), 6730, "Julian Period year of 2017");
  expect(C.indiction(2017), 10, "indiction of 2017");
  expect(C.indiction(2022), 15, "indiction of 2022");
  expect(C.solarCycle(1500), 25, "solar cycle of 1500");
  const c0 = C.character(0);
  expect(`${c0.solar} ${c0.lunar} ${c0.indiction}`, "9 1 3", "character of 1 BC");
  expect(C.yearOfPeriod(3, 1, 9), 4713, "year of the period of 1 BC");
  expect([15, 19, 28].map((n) => C.billyMultiplier(n).value).join(" "), "6916 4200 4845", "de Billy's multipliers");
  const seen = new Set();
  let wrong = 0;
  for (let Y = -4712; Y <= 3267; Y++) {
    const ch = C.character(Y);
    seen.add(`${ch.indiction}-${ch.lunar}-${ch.solar}`);
    if (C.yearOfPeriod(ch.indiction, ch.lunar, ch.solar) !== C.julianPeriodYear(Y) || C.julianPeriodYear(Y) !== Y + 4713) wrong++;
  }
  expect(seen.size, 7980, "distinct characters in the Julian Period");
  expect(wrong, 0, "years not found again by de Billy's rule");
  const c1 = C.character(3268), cs = C.character(-4712);
  expect(`${c1.indiction}${c1.lunar}${c1.solar} ${cs.indiction}${cs.lunar}${cs.solar}`, "111 111", "cycles at 1 in 4713 BC and AD 3268");
  expect(C.jdnFromJulian(-4712, 1, 1), 0, "JD 0 in the Julian calendar");
  expect(C.julianDayNumber(-4713, 11, 24), 0, "JD 0 in the Gregorian calendar");
  expect(C.jdnFromJulian(3268, 1, 1), C.JP_DAYS, "the next period's first day");
  expect((Date.UTC(2013, 0, 1, 0, 30) / 86400000 + 2440587.5).toFixed(6), "2456293.520833", "Wikipedia's Julian date example");
  expect(C.julianDayNumber(1858, 11, 17), 2400001, "MJD epoch");
  expect(C.julianDayNumber(1582, 10, 15), 2299161, "Lilian day 1");
  expect(C.julianDayNumber(1, 1, 1), 1721426, "Rata Die day 1");
}

// The Revised Julian calendar (Wikipedia): 2000 and 2400 leap, 2800 not,
// 2900 leap; the same dates as ours from 1 March 1600 to 28 February 2800;
// our 29 February 2800 is its 1 March, and both have 1 March 2900; every
// day from AD 1 to 9999 converts and converts back; 218 leap days and
// 328,718 days in 900 years; a day of drift in exactly 3,600 years; and
// weekdays that repeat after 6,300 years and no fewer multiple of 900.
{
  expect([2000, 2400, 2800, 2900, 1500, 1600].map((Y) => +C.isLeapRevised(Y)).join(""), "110110", "Revised Julian leap years 2000 2400 2800 2900 1500 1600");
  let off = 0;
  for (let j = C.julianDayNumber(1600, 3, 1); j <= C.julianDayNumber(2800, 2, 28); j++) {
    const r = C.revisedFromJDN(j), d = new Date((j - 2440588) * 86400000);
    if (r.year !== d.getUTCFullYear() || r.month !== d.getUTCMonth() + 1 || r.day !== d.getUTCDate()) off++;
  }
  expect(off, 0, "days 1600-2800 where the Revised Julian date differs from ours");
  const p = C.revisedFromJDN(C.julianDayNumber(2800, 2, 29));
  expect(`${p.month}-${p.day}`, "3-1", "Revised Julian date of our 29 February 2800");
  expect(C.jdnFromRevised(2900, 3, 1), C.julianDayNumber(2900, 3, 1), "1 March 2900 in both");
  let bad = 0;
  for (let j = C.julianDayNumber(1, 1, 1); j <= C.julianDayNumber(9999, 12, 31); j++) {
    const r = C.revisedFromJDN(j);
    if (C.jdnFromRevised(r.year, r.month, r.day) !== j || r.day < 1 || r.day > 31) bad++;
  }
  expect(bad, 0, "Revised Julian round trips AD 1-9999");
  let leap = 0;
  for (let Y = 2000; Y < 2900; Y++) leap += C.isLeapRevised(Y);
  expect(leap, 218, "Revised Julian leap years in 900");
  expect(C.jdnFromRevised(2900, 1, 1) - C.jdnFromRevised(2000, 1, 1), C.REVISED_CYCLE_DAYS, "days in 900 Revised Julian years");
  expect(C.REVISED_CYCLE_DAYS, 328718, "Revised Julian cycle");
  expect(C.revisedAhead(1600 + 3600 * 5) - C.revisedAhead(1600), 5, "Revised Julian drift over 18,000 years");
  let w = 900;
  while ((w / 900 * C.REVISED_CYCLE_DAYS) % 7) w += 900;
  expect(w, 6300, "Revised Julian weekday cycle");
}

// Tides: NOAA's own high and low waters for 1-14 March 2027 at the six
// stations, from the harmonic constants kept in tide-stations.js. Every
// one must be matched, within 6 minutes (16 at Pensacola, whose diurnal
// turns are flat) and 5 cm, with no extra turns found.
{
  const { STATIONS } = await import("./src/assets/tide-stations.js");
  const T = JSON.parse(readFileSync("tests/noaa-tides-2027-03.json", "utf8"));
  for (const s of STATIONS) {
    const want = T.stations[s.id];
    if (!want) { problems.push(`tides: no test data for ${s.name}`); continue; }
    const first = new Date(`${want[0][0].replace(" ", "T")}Z`), last = new Date(`${want[want.length - 1][0].replace(" ", "T")}Z`);
    const got = C.tideExtremes(s.c, new Date(first - 30 * 60000), new Date(last.getTime() + 30 * 60000));
    const slack = s.id === "8729840" ? 16 : 6;
    for (const [t, v, ty] of want) {
      const w = new Date(`${t.replace(" ", "T")}Z`);
      const g = got.filter((e) => e.high === (ty === "H")).reduce((p, q) => (Math.abs(q.date - w) < Math.abs(p.date - w) ? q : p), { date: new Date(0) });
      const dt = Math.abs(g.date - w) / 60000;
      if (dt > slack || Math.abs(g.height - v) > 0.05) problems.push(`tide at ${s.name} ${t} ${ty}: got ${g.date.toISOString()} ${g.height?.toFixed(3)}, want ${v}`);
    }
    if (got.length !== want.length) problems.push(`tides at ${s.name}: ${got.length} turns found, NOAA lists ${want.length}`);
  }
  // The beats, against the periods in Wikipedia's table of constituents.
  const beat = (a, b) => 360 / Math.abs(C.tideSpeed(a) - C.tideSpeed(b)) / 24;
  if (Math.abs(360 / C.tideSpeed("M2") - 12.4206012) > 1e-6) problems.push(`M2 period ${360 / C.tideSpeed("M2")}`);
  if (Math.abs(beat("M2", "S2") - 14.765294442) > 1e-4) problems.push(`M2-S2 beat ${beat("M2", "S2")}`);
  if (Math.abs(beat("K1", "O1") - 13.660830779) > 1e-4) problems.push(`K1-O1 beat ${beat("K1", "O1")}`);
  for (const s of STATIONS) for (const [n] of s.c) if (!C.TIDE_NAMES.includes(n)) problems.push(`tides: unknown constituent ${n}`);
}

if (problems.length) {
  console.error(`Build check failed:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`Built ${files.length} files into ${OUT}/ and checked them.`);
