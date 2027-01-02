import * as C from "./cycles.js";
import { STATIONS } from "./tide-stations.js";

const $ = (id) => document.getElementById(id);
const HOUR = 3600000, DAY = 86400000;
const now = new Date();
const f = (v, d = 0) => v.toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });
const m = (v) => `${v < 0 ? "−" : ""}${f(Math.abs(v), 2)}\u00a0m`;
const ZONES = { EST: "America/New_York", CST: "America/Chicago", PST: "America/Los_Angeles", HAST: "Pacific/Honolulu" };
const NAMES = {
  M2: "principal lunar, half-daily", S2: "principal solar, half-daily", N2: "larger lunar elliptic", K2: "lunisolar, half-daily",
  K1: "lunisolar, daily", O1: "principal lunar, daily", P1: "principal solar, daily", Q1: "larger lunar elliptic, daily",
  NU2: "larger lunar evectional", MU2: "variational", "2N2": "lunar elliptic, second order", L2: "smaller lunar elliptic",
  SA: "solar annual", SSA: "solar semiannual", M4: "shallow-water overtide of M2", MK3: "shallow-water, M2 with K1",
  "2MK3": "shallow-water, 2M2 less K1", J1: "smaller lunar elliptic, daily", OO1: "lunar, daily, second order",
  MN4: "shallow-water, M2 with N2", MS4: "shallow-water, M2 with S2", M6: "shallow-water overtide of M2",
  LAM2: "smaller lunar evectional", M1: "smaller lunar elliptic, daily", S4: "shallow-water overtide of S2",
};

let station = STATIONS[0];
try {
  const s = STATIONS.find((x) => x.id === localStorage.getItem("tide-station"));
  if (s) station = s;
} catch (_) { /* storage unavailable */ }

const zone = () => ZONES[station.tz] || "UTC";
const local = (d, opts) => d.toLocaleString("en-GB", { timeZone: zone(), ...opts });
const clock = (d) => local(d, { hour: "2-digit", minute: "2-digit" });
const dayName = (d) => local(d, { weekday: "short", day: "numeric", month: "short" });
const zoneName = (d) => (d.toLocaleString("en-US", { timeZone: zone(), timeZoneName: "short" }).split(" ").pop());

// Speeds and the beats between them, from the constituents themselves.
{
  const M2 = C.tideSpeed("M2"), S2 = C.tideSpeed("S2"), K1 = C.tideSpeed("K1"), O1 = C.tideSpeed("O1"), N2 = C.tideSpeed("N2");
  const hm = (h) => `${Math.floor(h)}\u00a0h ${Math.round((h % 1) * 60)}\u00a0min`;
  $("m2").textContent = f(360 / M2, 4);
  $("m2hm").textContent = hm(360 / M2);
  $("lday").textContent = hm(720 / M2);
  $("sn").textContent = f(360 / (S2 - M2) / 24, 2);
  $("sn2").textContent = f(360 / (S2 - M2) / 24, 2);
  $("trop").textContent = f(360 / (K1 - O1) / 24, 2);
  $("anom").textContent = f(360 / (M2 - N2) / 24, 2);
}

function draw() {
  for (const b of $("stations").querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.id === station.id));
  const cons = station.c;
  $("where").textContent = station.name;
  $("where2").textContent = station.name;
  $("where3").textContent = station.name;

  // ---------- the next three days ----------
  const a = now.getTime() - 6 * HOUR, b = now.getTime() + 66 * HOUR;
  const ref = C.tideReference(now);
  const ext = C.tideExtremes(cons, new Date(a), new Date(b));
  const H = (t) => C.tideHeight(cons, new Date(t), ref);
  const pts = [];
  for (let t = a; t <= b; t += 10 * 60000) pts.push([t, H(t)]);
  const hi = Math.max(...pts.map((p) => p[1])), lo = Math.min(...pts.map((p) => p[1]));
  const span = Math.max(0.5, Math.ceil(Math.max(hi, -lo) * 4) / 4);
  {
    const W = 720, Ht = 260, L = 52, R = 12, T = 14, B = 30;
    const X = (t) => L + (t - a) / (b - a) * (W - L - R);
    const Y = (h) => T + (span - h) / (2 * span) * (Ht - T - B);
    let s = "";
    const stepM = span > 1.5 ? 1 : span > 0.75 ? 0.5 : 0.25;
    for (let h = -Math.floor(span / stepM) * stepM; h <= span + 1e-9; h += stepM) {
      s += `<line class="${Math.abs(h) < 1e-9 ? "axis" : "grid"}" x1="${L}" x2="${W - R}" y1="${Y(h).toFixed(1)}" y2="${Y(h).toFixed(1)}"/><text x="${L - 6}" y="${(Y(h) + 4).toFixed(1)}" text-anchor="end">${h < 0 ? "−" : ""}${f(Math.abs(h), stepM < 1 ? 2 : 0)}</text>`;
    }
    // local midnights
    for (let t = a - DAY; t < b + DAY; t += HOUR) {
      const d = new Date(t);
      if (local(d, { hour: "2-digit", hourCycle: "h23" }) === "00" && t > a && t < b) {
        s += `<line class="grid" x1="${X(t).toFixed(1)}" x2="${X(t).toFixed(1)}" y1="${T}" y2="${Ht - B}"/><text x="${(X(t) + 4).toFixed(1)}" y="${Ht - 10}">${dayName(d)}</text>`;
      }
    }
    s += `<path class="water" d="M${X(a).toFixed(1)},${Y(-span).toFixed(1)} ${pts.map(([t, h]) => `L${X(t).toFixed(1)},${Y(h).toFixed(1)}`).join(" ")} L${X(b).toFixed(1)},${Y(-span).toFixed(1)}Z"/>`;
    s += `<polyline class="line" points="${pts.map(([t, h]) => `${X(t).toFixed(1)},${Y(h).toFixed(1)}`).join(" ")}"/>`;
    s += `<line class="today" x1="${X(now).toFixed(1)}" x2="${X(now).toFixed(1)}" y1="${T}" y2="${Ht - B}"/><text class="tag" x="${(X(now) + 4).toFixed(1)}" y="${T + 10}">now</text>`;
    for (const e of ext) {
      s += `<circle class="dot${e.high ? "" : " ink"}" cx="${X(e.date).toFixed(1)}" cy="${Y(e.height).toFixed(1)}" r="3"/>`;
      s += `<text x="${X(e.date).toFixed(1)}" y="${(e.high ? Y(e.height) - 8 : Y(e.height) + 16).toFixed(1)}" text-anchor="middle" style="font-size:11px">${clock(e.date)}</text>`;
    }
    $("curve").innerHTML = s;
    const rising = H(now.getTime() + 5 * 60000) > H(now.getTime());
    $("curve-cap").textContent = `The height of the tide at ${station.name}, in metres above or below mean sea level, from six hours ago to nearly three days ahead, with each high water (red) and low water (black) at its local time (${zoneName(now)}). Now: ${m(H(now))} and ${rising ? "rising" : "falling"}.`;
  }
  $("next").innerHTML = ext.filter((e) => e.date > now).slice(0, 8).map((e, i) =>
    `<tr${i === 0 ? ' class="hit"' : ""}><td>${e.high ? "High water" : "Low water"}</td><td>${dayName(e.date)}</td><td class="num">${clock(e.date)}</td><td class="r num">${m(e.height)}</td></tr>`).join("");

  // ---------- the constituents ----------
  const F = C.tideFactors(now);
  const top = [...cons].sort((p, q) => q[1] - p[1]);
  $("cons").innerHTML = top.slice(0, 12).map(([n, A, G]) => {
    const sp = C.tideSpeed(n), per = 360 / sp;
    const period = per > 24 * 20 ? `${f(per / 24, 1)} days` : `${f(per, 2)} h`;
    return `<tr><td><b>${n}</b></td><td>${NAMES[n] || ""}</td><td class="r num">${period}</td><td class="r num">${f(A, 3)}</td><td class="r num">${f(G, 1)}°</td><td class="r num">${f(F[n].f, 3)}</td></tr>`;
  }).join("");
  const total = cons.reduce((s, c) => s + c[1], 0);
  $("cons-note").textContent = `${station.name} has ${cons.length} constituents in NOAA’s list; the twelve largest are shown, and together they hold ${f(top.slice(0, 12).reduce((s, c) => s + c[1], 0) / total * 100)}% of the sum of all the amplitudes. The page adds up all ${cons.length}.`;

  // ---------- the machine: five waves and their sum, over two days ----------
  {
    const five = top.filter((c) => c[0] !== "SA" && c[0] !== "SSA").slice(0, 5);
    const a2 = now.getTime(), b2 = a2 + 2 * DAY;
    const W = 720, rowH = 40, L = 52, R = 12, T = 8;
    const sumH = 120, Ht = T + five.length * rowH + sumH + 30;
    const amp = Math.max(...five.map((c) => c[1]));
    const X = (t) => L + (t - a2) / (b2 - a2) * (W - L - R);
    let s = "";
    five.forEach(([n, A, G], i) => {
      const y0 = T + i * rowH + rowH / 2, k = (rowH / 2 - 3) / amp;
      const p = [];
      for (let t = a2; t <= b2; t += 15 * 60000) {
        const c = ref[n], dh = (t - ref.at) / HOUR;
        p.push(`${X(t).toFixed(1)},${(y0 - c.f * A * Math.cos((c.Vu + c.speed * dh - G) * Math.PI / 180) * k).toFixed(1)}`);
      }
      s += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y0}" y2="${y0}"/><text x="${L - 8}" y="${y0 + 4}" text-anchor="end">${n}</text><polyline class="line thin" points="${p.join(" ")}"/>`;
    });
    const y0 = T + five.length * rowH + 14 + sumH / 2, k = (sumH / 2 - 4) / span;
    const p = [], q = [];
    for (let t = a2; t <= b2; t += 15 * 60000) {
      p.push(`${X(t).toFixed(1)},${(y0 - H(t) * k).toFixed(1)}`);
      q.push(`${X(t).toFixed(1)},${(y0 - C.tideHeight(five, new Date(t), ref) * k).toFixed(1)}`);
    }
    s += `<line class="axis" x1="${L}" x2="${W - R}" y1="${y0}" y2="${y0}"/><text x="${L - 8}" y="${y0 + 4}" text-anchor="end">sum</text>`;
    s += `<polyline class="line ref" points="${q.join(" ")}"/><polyline class="line" points="${p.join(" ")}"/>`;
    for (let h = 0; h <= 48; h += 12) s += `<text x="${X(a2 + h * HOUR).toFixed(1)}" y="${Ht - 8}" text-anchor="middle">${h === 0 ? "now" : `+${h} h`}</text>`;
    const svg = $("machine");
    svg.setAttribute("viewBox", `0 0 ${W} ${Ht}`);
    svg.innerHTML = s;
    $("machine-cap").textContent = `The five largest constituents at ${station.name} over the next two days (${five.map((c) => c[0]).join(", ")}), each drawn to the same scale, and below them the tide they make. The dashed line adds only those five; the solid line adds all ${cons.length}.`;
  }

  // ---------- spring and neap: sixty days of range ----------
  {
    const a3 = now.getTime() - 10 * DAY, b3 = a3 + 60 * DAY;
    const ex = C.tideExtremes(cons, new Date(a3 - DAY), new Date(b3 + DAY));
    // The range of each tide: from each high water to the low water after it.
    const ranges = [];
    for (let i = 0; i + 1 < ex.length; i++) if (ex[i].high && !ex[i + 1].high) ranges.push([(ex[i].date.getTime() + ex[i + 1].date.getTime()) / 2, ex[i].height - ex[i + 1].height]);
    const W = 720, Ht = 290, L = 52, R = 12, T = 26, B = 30;
    const top3 = Math.ceil(Math.max(...ranges.map((r) => r[1])) * 2) / 2;
    const X = (t) => L + (t - a3) / (b3 - a3) * (W - L - R);
    const Y = (v) => T + (top3 - v) / top3 * (Ht - T - B);
    let s = "";
    const st = top3 > 3 ? 1 : 0.5;
    for (let v = 0; v <= top3 + 1e-9; v += st) s += `<line class="${v === 0 ? "axis" : "grid"}" x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${L - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${f(v, st < 1 ? 1 : 0)}</text>`;
    for (let d = new Date(a3); d.getTime() < b3; d = new Date(d.getTime() + DAY)) {
      if (d.getUTCDate() === 1 || d.getUTCDate() === 15) {
        const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
        if (t > a3) s += `<line class="grid" x1="${X(t).toFixed(1)}" x2="${X(t).toFixed(1)}" y1="${T}" y2="${Ht - B}"/><text x="${X(t).toFixed(1)}" y="${Ht - 10}" text-anchor="middle">${new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}</text>`;
      }
    }
    // The Moon's declination, scaled to the chart, dashed.
    const dp = [];
    for (let t = a3; t <= b3; t += 6 * HOUR) dp.push(`${X(t).toFixed(1)},${Y(top3 * (0.5 + C.moonPosition(new Date(t)).decl / 60)).toFixed(1)}`);
    s += `<polyline class="line ref" points="${dp.join(" ")}"/>`;
    s += ranges.map(([t, v]) => `<circle class="dot ink" cx="${X(t).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="2.2"/>`).join("");
    for (const which of [0, 0.5]) {
      for (let t = C.nextPhase(new Date(a3), which); t.getTime() < b3; t = C.nextPhase(new Date(t.getTime() + DAY), which)) {
        s += `<line class="today" x1="${X(t).toFixed(1)}" x2="${X(t).toFixed(1)}" y1="${T}" y2="${Ht - B}" style="stroke-dasharray:2 3"/><text class="tag" x="${X(t).toFixed(1)}" y="${T - 8}" text-anchor="middle">${which ? "full" : "new"}</text>`;
      }
    }
    s += `<line class="today" x1="${X(now).toFixed(1)}" x2="${X(now).toFixed(1)}" y1="${T}" y2="${Ht - B}"/>`;
    $("springs").innerHTML = s;
    $("springs-cap").textContent = `The range of each tide at ${station.name}, from a high water to the low water after it, in metres, for sixty days (dots), with new and full moons marked in red and today as a solid red line. The dashed curve is the Moon’s declination, north at the top, south at the bottom, not to the scale of metres.`;
    const future = ranges.filter((r) => r[0] > now.getTime());
    const firstFortnight = future.filter((r) => r[0] < now.getTime() + 15 * DAY);
    const big = firstFortnight.reduce((p, q) => (q[1] > p[1] ? q : p));
    const small = firstFortnight.reduce((p, q) => (q[1] < p[1] ? q : p));
    $("sp-big").textContent = `${new Date(big[0]).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: zone() })}, ${m(big[1])}`;
    $("sp-small").textContent = `${new Date(small[0]).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: zone() })}, ${m(small[1])}`;
    const semi = (station.c.find((c) => c[0] === "K1")?.[1] || 0) + (station.c.find((c) => c[0] === "O1")?.[1] || 0);
    const halfd = (station.c.find((c) => c[0] === "M2")?.[1] || 0) + (station.c.find((c) => c[0] === "S2")?.[1] || 0);
    const ff = semi / halfd;
    $("ff").textContent = f(ff, 2);
  }
}

// ---------- the nodal cycle ----------
{
  const a = Date.UTC(1990, 0, 1), b = Date.UTC(2046, 0, 1);
  const W = 720, Ht = 260, L = 52, R = 70, T = 14, B = 30, lo = 0.8, hi = 1.2;
  const X = (t) => L + (t - a) / (b - a) * (W - L - R);
  const Y = (v) => T + (hi - v) / (hi - lo) * (Ht - T - B);
  let s = "";
  for (let v = 0.8; v <= 1.2001; v += 0.1) s += `<line class="${Math.abs(v - 1) < 1e-6 ? "axis" : "grid"}" x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${L - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${f(v, 1)}</text>`;
  for (let y = 1990; y <= 2045; y += 5) s += `<line class="grid" x1="${X(Date.UTC(y, 0, 1)).toFixed(1)}" x2="${X(Date.UTC(y, 0, 1)).toFixed(1)}" y1="${T}" y2="${Ht - B}"/><text x="${X(Date.UTC(y, 0, 1)).toFixed(1)}" y="${Ht - 10}" text-anchor="middle">${y}</text>`;
  const series = { M2: [], K1: [], O1: [] };
  for (let t = a; t <= b; t += 30 * DAY) {
    const F = C.tideFactors(new Date(t));
    for (const k in series) series[k].push([t, F[k].f]);
  }
  for (const [k, cls] of [["M2", "line"], ["K1", "line thin"], ["O1", "line ref"]]) {
    const p = series[k];
    s += `<polyline class="${cls}" points="${p.map(([t, v]) => `${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}"/>`;
    s += `<text x="${W - R + 6}" y="${(Y(p[p.length - 1][1]) + 4).toFixed(1)}">${k}</text>`;
  }
  s += `<line class="today" x1="${X(now).toFixed(1)}" x2="${X(now).toFixed(1)}" y1="${T}" y2="${Ht - B}"/>`;
  $("nodal").innerHTML = s;
  const ext = (k) => [Math.min(...series[k].map((p) => p[1])), Math.max(...series[k].map((p) => p[1]))];
  const [m2a, m2b] = ext("M2"), [k1a, k1b] = ext("K1"), [o1a, o1b] = ext("O1");
  $("nodal-cap").textContent = `The node factor f of three constituents, 1990–2045: M2 (heavy line) from ${f(m2a, 3)} to ${f(m2b, 3)}, K1 (thin) from ${f(k1a, 3)} to ${f(k1b, 3)}, and O1 (dashed) from ${f(o1a, 3)} to ${f(o1b, 3)}. The red line is today.`;
  const F = C.tideFactors(now);
  $("f-now").textContent = `M2 ${f(F.M2.f, 3)}, K1 ${f(F.K1.f, 3)}, O1 ${f(F.O1.f, 3)}`;
}

$("stations").innerHTML = STATIONS.map((s) => `<button type="button" data-id="${s.id}">${s.name}</button>`).join(" ");
$("stations").addEventListener("click", (ev) => {
  const b = ev.target.closest("button"); if (!b) return;
  station = STATIONS.find((s) => s.id === b.dataset.id);
  try { localStorage.setItem("tide-station", station.id); } catch (_) { /* storage unavailable */ }
  draw();
});
draw();
