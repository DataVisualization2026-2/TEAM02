"use strict";
const DATA = __inline_json__("data/data.json");
// B·C 자리 비움 판: built from data without the seaweed (B) and urchin (C) values, every place that would show them shows its owner instead
const BLANK_BC = !DATA.rp.pair;
const LAND = __inline_json__("data/map-korea.json");
const DEPTH = __inline_json__("data/map-depth.json");
const NEIGHBORS = __inline_json__("data/map-neighbors.json");
const DEPTH_TAGS = [[200, 478, 292], [2000, 420, 112]];
// the view, in the map's Mercator units (about 123.2–133.3°E, 32.9–38.4°N); wider than tall so the map can lead the page
let VX = 0, VW = 600, VY = 60, VH = 410;
const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
const MB = (384.96 - 90.84) / (merc(38) - merc(34)), MA = 384.96 + MB * merc(34), PX_DEG = (461.63 - 104.86) / 6;
const lonX = lon => 104.86 + (lon - 125) * PX_DEG, latY = lat => MA - MB * merc(lat);
const xLon = x => 125 + (x - 104.86) / PX_DEG, yLat = y => (2 * Math.atan(Math.exp((MA - y) / MB)) - Math.PI / 2) * 180 / Math.PI;
const pct = (x, y) => `left:${(x - VX) / VW * 100}%;top:${(y - VY) / VH * 100}%`;
let COMPASS = [560, 200], SCALE = [16, 300];
const Y_N = latY(39.5), Y_S = latY(32);
// a phone keeps the tight view around the peninsula, so the land and dots stay large
const NARROW = matchMedia("(max-width: 720px)"), WIDE = matchMedia("(min-width: 1100px)");
// compass and scale bar sit in open water, clear of land (neighbours included), dots and labels
function setView() {
  const n = NARROW.matches; VX = n ? 40 : 0; VW = n ? 480 : 600; VY = 60; VH = 410;
  COMPASS = n ? [495, 155] : [560, 200]; SCALE = n ? [56, 290] : [16, 300];
  // a wide screen's map cell is often taller than 600:410: show more sea north and south instead of leaving bands
  const r = $("#map").getBoundingClientRect();
  if (WIDE.matches && r.width > 0) {
    const want = Math.min(Y_S - Y_N, VW * r.height / r.width);
    if (want > VH + 1) { VY = Math.max(Y_N, Math.min(265 - want / 2, Y_S - want)); VH = want; }
  }
}
const SEAS = ["동해", "남해", "서해", "제주"];
const ALL = "종합"; const VIEWS = [ALL, ...SEAS];  // 종합 = the four seas side by side
const MAP_POS = { 동해: [450, 200], 남해: [330, 410], 서해: [110, 250], 제주: [120, 445] };
const YEARS_SHORT = { 동해: "짝수 해 조사", 서해: "홀수 해 조사", 남해: "거의 해마다 조사", 제주: "2018년 이후 짝수 해 조사" };
const YEARS_NOTE = { 동해: "해조·성게는 짝수 해에 조사", 서해: "해조·성게는 홀수 해에 조사", 남해: "해조·성게는 거의 해마다 조사", 제주: "해조·성게는 2018년 이후 짝수 해에 조사" };
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const $ = s => document.querySelector(s);
const unit = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
const fmt = (v, d = 2) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(d);
// the longest chart title that fits the width (Hangul is about one em wide; a little under for mixed text)
const fitText = (cands, w, u) => cands.find(c => [...c].length * 15.5 * u <= w) || cands[cands.length - 1];
const sgn = (v, d = 2) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d);
// last 10 years (2016–25) against the 1962–2025 normal, from the same moving average the chart draws
const recent = k => ma10(DATA.sst[k]).at(-1)[1];
// how much shallower light reaches now (2016–25) than in 1966–75
// a rank correlation in words: unclear when its interval crosses zero
let sea = VIEWS.includes(decodeURIComponent(location.hash.slice(1))) ? decodeURIComponent(location.hash.slice(1)) : ALL;
const sum = a => a.reduce((p, q) => p + q, 0);
const mean = a => sum(a) / a.length;
// one value per year: the mean of the seas observed that year
function meanSeries(list) { const m = new Map(); list.forEach(ser => ser.forEach(([yr, v]) => m.set(yr, [...(m.get(yr) || []), v]))); return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([yr, a]) => [yr, mean(a)]); }

function scale(d0, d1, r0, r1) { return v => r0 + (v - d0) / (d1 - d0) * (r1 - r0); }
function svgOpen(w, h, label) { return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">`; }
function size(el) { const r = el.getBoundingClientRect(); return [Math.max(200, Math.round(r.width)), Math.max(140, Math.round(r.height))]; }
function ma10(series) {
  const m = new Map(series); const out = [];
  for (const [y] of series) {
    const w = []; for (let k = y - 9; k <= y; k++) if (m.has(k)) w.push(m.get(k));
    if (w.length >= 7) out.push([y, w.reduce((a, b) => a + b, 0) / w.length]);
  }
  return out;
}
function hatchDefs(id, color) {
  return `<defs><pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><line x1="0" y1="0" x2="0" y2="6" stroke="${color}" stroke-width="2.4"/></pattern></defs>`;
}
const median = a => { const b = [...a].sort((p, q) => p - q); const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };

