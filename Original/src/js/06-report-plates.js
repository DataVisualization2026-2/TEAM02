/* ---------- Report plates (2026-12-08): the report's figures that had no plate here, redrawn in the plates' grammar ----------
   Order follows the report (docx 12/8 18시 판): sea conditions → seaweed → where seaweed is scarce → what is lost and what is done.
   Every plate: big number, claim, explanation, chart, source line. Sea choice lifts the chosen sea and dims the rest. */
const RP = DATA.rp;
const lifted = k => sea === ALL || k === sea;
const f1 = v => (v < 0 ? "−" : "") + Math.abs(v).toFixed(1);
const f0 = v => (v < 0 ? "−" : "") + Math.abs(v).toFixed(0);
const s0 = v => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(0);
function say(key, big, h, p) { $(`#${key}-big`).innerHTML = big; $(`#${key}-h`).innerHTML = h; $(`#${key}-p`).textContent = p; }
// B·C 자리 비움 판: the plate keeps its size and names its owner
function holeBC(key, who, what) {
  $(`#c-${key}`).innerHTML = `<div class="bc-hole"><b>${who} 담당 · 그래프 자리</b><span>${what}</span></div>`;
  say(key, `<span class="bc-tag">${who} 담당</span>`, `${who} 표가 확정되면 채움`, "큰 숫자, 한 줄 주장, 설명, 출처 줄이 이 자리에 들어간다.");
}
// a seeded jitter, so dots stay put between redraws
function jitter(seed) { let j = seed; return () => { j = (j * 9301 + 49297) % 233280; return j / 233280 - .5; }; }
const textW = (t, u) => [...t].length * 15.5 * u;
const axisTitle = (x, y, a, b, W, u) => textW(`${a} · ${b}`, u) * .92 <= W - x
  ? [`<text x="${x}" y="${y}" class="t-axis">${a} · ${b}</text>`, 0]
  : [`<text x="${x}" y="${y}" class="t-axis">${a}</text><text x="${x}" y="${y + 18 * u}" class="t-axis">${b}</text>`, 18 * u];
// a legend swatch and its words, wrapping to a new row when the width runs out; returns [svg, height]
function legendRow(items, x0, y0, w, u) {
  let s = "", x = x0, y = y0; const rowH = 23 * u;
  for (const it of items) {
    const tw = textW(it.t, u) + 24 * u;
    if (x > x0 && x + tw > x0 + w) { x = x0; y += rowH; }
    s += swatch(it, x, y - 5.5 * u, u) + `<text x="${x + 22 * u}" y="${y}" class="t-axis">${it.t}</text>`;
    x += tw + 12 * u;
  }
  return [s, y - y0 + rowH];
}
function swatch(it, x, cy, u) {
  const c = it.c;
  if (it.k === "bar") return `<rect x="${x}" y="${cy - 7 * u}" width="${16 * u}" height="${14 * u}" fill="${c}" opacity="${it.o ?? 1}"/>`;
  if (it.k === "line") return `<line x1="${x}" x2="${x + 16 * u}" y1="${cy}" y2="${cy}" stroke="${c}" stroke-width="${it.w || 3}"${it.dash ? ` stroke-dasharray="${it.dash}"` : ""}/>`;
  if (it.k === "dot") return `<circle cx="${x + 8 * u}" cy="${cy}" r="${5.5 * u}" fill="${it.hollow ? "#FFFFFF" : c}" stroke="${c}" stroke-width="2"/>`;
  if (it.k === "sq") return `<rect x="${x + 2.5 * u}" y="${cy - 5.5 * u}" width="${11 * u}" height="${11 * u}" fill="${it.hollow ? "#FFFFFF" : c}" stroke="${c}" stroke-width="2"/>`;
  if (it.k === "diamond") return `<path d="M${x + 8 * u},${cy - 7 * u}L${x + 15 * u},${cy}L${x + 8 * u},${cy + 7 * u}L${x + u},${cy}Z" fill="${it.hollow ? "#FFFFFF" : c}" stroke="${c}" stroke-width="2"/>`;
  if (it.k === "cell") return `<rect x="${x + 2 * u}" y="${cy - 6 * u}" width="${12 * u}" height="${12 * u}" rx="2" fill="${it.hollow ? "#FFFFFF" : c}" stroke="${it.hollow ? css("--ink-3") : c}" stroke-width="1.5"/>`;
  if (it.k === "dash") return `<line x1="${x + 3 * u}" x2="${x + 13 * u}" y1="${cy}" y2="${cy}" stroke="${c}" stroke-width="2"/>`;
  return "";
}
// small multiples: n cells in `cols` columns
function cells(n, cols, x0, y0, W, H, gx, gy) {
  const rows = Math.ceil(n / cols), cw = (W - gx * (cols - 1)) / cols, ch = (H - gy * (rows - 1)) / rows;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + (i % cols) * (cw + gx), y: y0 + Math.floor(i / cols) * (ch + gy), w: cw, h: ch, first: i % cols === 0 }));
}
const hline = (cls, x1, x2, y) => `<line class="${cls}" x1="${x1.toFixed(1)}" x2="${x2.toFixed(1)}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/>`;
const vline = (cls, x, y1, y2) => `<line class="${cls}" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${y1.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
// a dot-and-interval row mark: shape at v, line from lo to hi
function mark(kind, x, y, r, c, filled, w = 3) {
  const f = filled ? c : "#FFFFFF";
  if (kind === "sq") return `<rect x="${(x - r).toFixed(1)}" y="${(y - r).toFixed(1)}" width="${2 * r}" height="${2 * r}" fill="${f}" stroke="${c}" stroke-width="${w * .7}"/>`;
  if (kind === "diamond") return `<path d="M${x.toFixed(1)},${(y - r * 1.3).toFixed(1)}L${(x + r * 1.3).toFixed(1)},${y.toFixed(1)}L${x.toFixed(1)},${(y + r * 1.3).toFixed(1)}L${(x - r * 1.3).toFixed(1)},${y.toFixed(1)}Z" fill="${f}" stroke="${c}" stroke-width="${w * .7}"/>`;
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${f}" stroke="${c}" stroke-width="${w * .7}"/>`;
}
const quant = (a, q) => { const b = [...a].sort((p, r) => p - r), i = (b.length - 1) * q, lo = Math.floor(i); return b[lo] + (b[Math.ceil(i)] - b[lo]) * (i - lo); };
const r0 = v => { const f = Math.floor(v), d = v - f; return Math.abs(d - .5) < 1e-9 ? (f % 2 ? f + 1 : f) : Math.round(v); };
const md = i => { const d = new Date(Date.UTC(2023, 0, 1 + i)); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };

/* --- 수온: 배 관측과 위성 (보고서 그림 3) --- */
function drawSat() {
  const el = $("#c-sat"); const [W, H] = size(el); const u = unit(); const all = sea === ALL;
  const warm = css("--warm"), dim = css("--dim"), ink2 = css("--ink-2");
  let s = svgOpen(W, H, `해역마다 연평균 바다 표면 수온의 10년당 상승률 1983–2023: 배 관측, 배 관측 자리의 위성, 조사 지점 근처의 위성. ${all ? "네 해역" : sea + " 강조"}`);
  const [lg, lh] = legendRow([{ k: "sq", c: ink2, t: "배 관측(KODC)" }, { k: "sq", c: ink2, hollow: 1, t: "위성, 배 관측 자리" }, { k: "dot", c: ink2, hollow: 1, t: "위성, 조사 지점 근처" }], 0, 16 * u, W, u);
  s += lg;
  const top = lh + 30 * u, bottom = H - 30 * u, x0 = 58 * u, x1 = W - (all ? 10 : 56) * u;
  const xv = scale(-0.2, 0.6, x0, x1);
  s += `<text x="${x0}" y="${top - 12 * u}" class="t-axis">10년당 ℃ (1983–2023년 연평균)</text>`;
  for (const v of [-0.2, 0, 0.2, 0.4, 0.6]) s += vline(v ? "grid-line" : "zero-line", xv(v), top - 4 * u, bottom) + `<text x="${xv(v)}" y="${H - 8 * u}" text-anchor="middle" class="t-axis">${v ? sgn(v, 1) : "0"}</text>`;
  const band = (bottom - top) / 4, kinds = ["sq", "sq", "dot"];
  SEAS.forEach((k, i) => {
    const on = lifted(k), c = on ? warm : dim, cy = top + band * (i + .5), rows = RP.sat[k].rows;
    s += `<text x="0" y="${cy + 5 * u}" class="${on ? "t-strong" : "t-axis"}">${k}</text>`;
    rows.forEach(([v], j) => {
      const y = cy + (j - 1) * Math.min(band * .28, 16 * u);
      s += mark(kinds[j], xv(v), y, on ? 6 * u : 4.5 * u, c, j === 0, on ? 3 : 2.4);
      if (!all && on) s += `<text x="${xv(v) + 12 * u}" y="${y + 5 * u}" class="t-axis fs-s">${sgn(v, 2)}</text>`;
    });
  });
  el.innerHTML = s + `</svg>`;
  const near = k => RP.sat[k].rows[2][0], agree = k => { const [[, lo, hi]] = RP.sat[k].rows; return near(k) >= lo && near(k) <= hi; };
  if (all) {
    const ns = SEAS.map(near), ok = SEAS.filter(agree), no = SEAS.filter(k => !agree(k));
    say("sat", `${fmt(Math.min(...ns))}~${Math.max(...ns).toFixed(2)}<small>℃</small>`,
      `조사 지점 근처 바다는 ${ok.join("·")}만 배 관측만큼 따뜻해졌다`,
      `큰 숫자는 조사 지점 근처 위성 수온의 10년당 상승률이다(1983–2023) · ${ok.join("·")}는 세 값이 비슷하고 해마다 오르내림도 닮았다(상관 ${ok.map(k => RP.sat[k].cor.toFixed(2)).join("·")}) · ${no.join("·")}는 배 관측과 달라서 해조와 비교할 수온이 어느 자료를 쓰느냐에 따라 달라진다`);
    return;
  }
  const [[k0, lo0, hi0], [k1], [k2, lo2, hi2]] = RP.sat[sea].rows, cor = RP.sat[sea].cor;
  const rose = lo2 > 0, same = agree(sea), place = k1 >= lo0 && k1 <= hi0;
  say("sat", `${sgn(k2, 2)}<small>℃</small>`,
    same ? `${sea} 조사 지점 근처 위성 수온도 배 관측만큼 올랐다` : rose ? `${sea} 조사 지점 근처 수온은 배 관측보다 덜 올랐다` : `${sea} 조사 지점 근처 위성 수온은 오르지 않았다`,
    `10년당 상승률(1983–2023) · 배 관측 ${sgn(k0, 2)} · 같은 자리 위성 ${sgn(k1, 2)} · 조사 지점 근처 위성 ${sgn(k2, 2)} · 해마다 오르내림 상관 ${cor.toFixed(2)}` +
    (same ? "" : place ? " · 같은 위성도 먼바다 자리에서는 올라서 먼바다와 해안 바로 옆이 다르게 변했다" : " · 같은 자리에서도 배와 위성이 달라 자료에 따라 결론이 바뀐다"));
}

/* --- 수온: 해양열파를 세는 법 (그림 4) --- */
function drawMhwEx() {
  const el = $("#c-mhwx"); const [W, H] = size(el); const u = unit(); const e = RP.mhw_ex, n = e.x.length;
  const warm = css("--warm"), ink = css("--ink"), ink3 = css("--ink-3"), dim = css("--dim");
  let s = svgOpen(W, H, `${e.year}년 ${e.site} 지점에서 가장 가까운 위성 칸의 날마다 수온과 평년값, 기준 수온. 해양열파 ${e.days}일`);
  const [lg, lh] = legendRow([{ k: "line", c: ink, w: 2, t: "그날 수온" }, { k: "line", c: dim, w: 3, t: "평년" }, { k: "line", c: ink3, w: 2, dash: "6 4", t: "기준 수온" }, { k: "bar", c: warm, o: .85, t: "해양열파" }, { k: "bar", c: dim, t: "넘었지만 5일 안 됨" }], 0, 16 * u, W, u);
  s += lg;
  const top = lh + 26 * u, x0 = 40 * u, x1 = W - 8 * u, bottom = H - 28 * u;
  const lo = Math.floor(Math.min(...e.x) - 1), hi = Math.ceil(Math.max(...e.x) + 1.5);
  const xv = scale(0, n - 1, x0, x1), yv = scale(lo, hi, bottom, top);
  s += `<text x="${x0}" y="${top - 10 * u}" class="t-axis">바다 표면 수온 ℃</text>`;
  for (let v = Math.ceil(lo / 5) * 5; v <= hi; v += 5) s += hline("grid-line", x0, x1, yv(v)) + `<text x="${x0 - 6 * u}" y="${yv(v) + 5 * u}" text-anchor="end" class="t-axis">${v}</text>`;
  const starts = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  starts.forEach((d, m) => { if (W >= 560 || m % 3 === 0) s += `<text x="${xv(d + 14)}" y="${H - 8 * u}" text-anchor="middle" class="t-axis">${m + 1}월</text>`; });
  // filled runs between the threshold and the day's temperature
  const fill = (test, color, op) => {
    let out = "", i = 0;
    while (i < n) {
      if (!test(i)) { i++; continue; }
      let j = i; while (j + 1 < n && test(j + 1)) j++;
      const up = [], dn = [];
      for (let k = i; k <= j; k++) { up.push(`${xv(k).toFixed(1)},${yv(e.x[k]).toFixed(1)}`); dn.unshift(`${xv(k).toFixed(1)},${yv(e.thr[k]).toFixed(1)}`); }
      if (i === j) { up.push(`${(xv(i) + 1.5).toFixed(1)},${yv(e.x[i]).toFixed(1)}`); dn.unshift(`${(xv(i) + 1.5).toFixed(1)},${yv(e.thr[i]).toFixed(1)}`); }
      out += `<polygon points="${up.concat(dn).join(" ")}" fill="${color}" opacity="${op}"/>`;
      i = j + 1;
    }
    return out;
  };
  s += `<g class="fade">` + fill(i => e.ev[i] && e.x[i] > e.thr[i], warm, .85) + fill(i => e.hot[i] && !e.ev[i], dim, 1) + `</g>`;
  const path = a => a.map((v, i) => `${i ? "L" : "M"}${xv(i).toFixed(1)},${yv(v).toFixed(1)}`).join("");
  s += `<path d="${path(e.clim)}" fill="none" stroke="${dim}" stroke-width="3"/><path d="${path(e.thr)}" fill="none" stroke="${ink3}" stroke-width="2" stroke-dasharray="6 4"/><path d="${path(e.x)}" fill="none" stroke="${ink}" stroke-width="1.6"/>`;
  const [a, b] = e.long, px = xv(e.peak), py = yv(e.x[e.peak]);
  const lab = `${md(a)}~${md(b - 1)}, ${b - a}일 이어짐`, right = px + textW(lab, u) * .9 < x1;
  s += `<line x1="${px}" x2="${px}" y1="${py - 6 * u}" y2="${top + 8 * u}" stroke="${ink3}" stroke-width="1.2"/><text x="${right ? px + 6 * u : px - 6 * u}" y="${top + 14 * u}" text-anchor="${right ? "start" : "end"}" class="t-strong halo-light">${lab}</text>`;
  el.innerHTML = s + `</svg>`;
  say("mhwx", `${e.days}<small>일</small>`, `${e.year}년 ${e.site} 앞바다는 ${e.days}일이 해양열파였다`,
    `해양열파는 그 철치고 이례적으로 따뜻한 날(1983–2012년 같은 철의 상위 10%, 점선)이 5일 이상 이어진 때다 · ${e.summer}일이 6~9월로 여름 넉 달(122일)의 ${Math.abs(e.summer / 122 - 2 / 3) < .03 ? "약 3분의 2" : Math.round(e.summer / 122 * 100) + "%"}다 · 가장 긴 열파는 ${b - a}일 이어졌고 평년보다 최대 ${e.peak_diff} ℃ 높았다 · 해역을 골라도 이 예는 그대로다`);
}

/* --- 수온: 해마다 해양열파 일수 (그림 5) --- */
function drawMhw() {
  const el = $("#c-mhw"); const [W, H] = size(el); const u = unit(); const all = sea === ALL; const M = RP.mhw;
  const warm = css("--warm"), ink = css("--ink"), dim = css("--dim");
  const ser = all ? meanSeries(SEAS.map(k => M[k].y.map(r => [r[0], r[1]]))) : M[sea].y.map(r => [r[0], r[1]]);
  const det = all ? meanSeries(SEAS.map(k => M[k].y.map(r => [r[0], r[2]]))) : M[sea].y.map(r => [r[0], r[2]]);
  let s = svgOpen(W, H, `${all ? "네 해역 평균" : sea} 해마다 해양열파 일수 1982–2023과 평균 상승을 뺀 판, 네 해역 10년당 변화`);
  const rightW = Math.min(190 * u, W * .36), x0 = 42 * u, cw = W - rightW - x0 - 10 * u;
  const [lg, lh] = legendRow([{ k: "bar", c: warm, o: .85, t: "열파 일수" }, { k: "line", c: ink, w: 2.5, t: "평균 상승을 뺀 판" }], x0, 16 * u, cw, u);
  s += lg;
  const top = lh + 20 * u, bottom = H - 28 * u;
  const ymax = Math.max(50, Math.ceil(Math.max(...ser.map(r => r[1])) / 50) * 50);
  const x = scale(1981.5, 2023.5, x0, x0 + cw), yv = scale(0, ymax, bottom, top);
  s += `<rect x="${x(1982.5)}" y="${top}" width="${x(2012.5) - x(1982.5)}" height="${bottom - top}" fill="${css("--rule-soft")}" opacity=".7"/><text x="${x(1997.5)}" y="${top + 16 * u}" text-anchor="middle" class="t-axis fs-s">기준 기간 1983–2012</text>`;
  for (const v of [0, ymax / 2, ymax]) s += hline(v ? "grid-line" : "zero-line", x0, x0 + cw, yv(v)) + `<text x="${x0 - 6 * u}" y="${yv(v) + 5 * u}" text-anchor="end" class="t-axis">${v}</text>`;
  const bw = Math.max(1.5, cw / 42 - 1.5);
  s += `<g class="fade">` + ser.map(([yr, v]) => `<rect x="${(x(yr) - bw / 2).toFixed(1)}" y="${yv(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(yv(0) - yv(v)).toFixed(1)}" fill="${warm}" opacity=".85"/>`).join("") + `</g>`;
  s += `<path class="fade" d="${det.map(([yr, v], i) => `${i ? "L" : "M"}${x(yr).toFixed(1)},${yv(v).toFixed(1)}`).join("")}" fill="none" stroke="${ink}" stroke-width="2.5"/>`;
  for (const yr of [1982, 2000, 2023]) s += `<text x="${x(yr)}" y="${H - 8 * u}" text-anchor="middle" class="t-axis">${yr}</text>`;
  s += `<text x="${x0}" y="${top - 6 * u}" class="t-axis">${all ? "네 해역 평균, " : ""}일/년</text>`;
  const rx = W - rightW + 12 * u, ts = scale(-5, 40, rx + 46 * u, W - 8 * u);
  s += `<text x="${rx}" y="${16 * u}" class="t-axis">10년당 일</text>`;
  const step = (H - 44 * u - 40 * u) / 3;
  SEAS.forEach((k, i) => {
    const on = lifted(k), yy = 44 * u + i * step, [m] = M[k].tr, [md2] = M[k].trd;
    s += `<text x="${rx}" y="${yy + 5 * u}" class="${on ? "t-strong" : "t-axis"}">${k}</text>`;
    s += mark("dot", ts(m), yy - 7 * u, on ? 6.5 * u : 4.5 * u, on ? warm : dim, true);
    s += mark("dot", ts(md2), yy + 9 * u, on ? 5.5 * u : 4 * u, on ? ink : dim, false);
  });
  s += vline("zero-line", ts(0), 26 * u, 44 * u + 3 * step + 18 * u);
  for (const v of [0, 20, 40]) s += `<text x="${ts(v)}" y="${H - 8 * u}" text-anchor="middle" class="t-axis fs-s">${v ? "+" + v : 0}</text>`;
  el.innerHTML = s + `</svg>`;
  $("#mhw-n").innerHTML = `<b>n</b> ${all ? `위성 칸 ${sum(SEAS.map(k => M[k].cells))}개` : `${sea} 위성 칸 ${M[sea].cells}개`}`;
  if (all) {
    const trs = SEAS.map(k => M[k].tr[0]), big = SEAS.filter(k => M[k].tr[0] > 10), ds = SEAS.map(k => M[k].trd[0]);
    say("mhw", `${sgn(Math.min(...trs), 1)}~${Math.max(...trs).toFixed(1)}<small>일</small>`, `해양열파는 ${big.join("·")}에서 10년마다 ${Math.min(...big.map(k => M[k].tr[0])).toFixed(0)}~${Math.max(...big.map(k => M[k].tr[0])).toFixed(0)}일씩 늘었다`,
      `큰 숫자는 네 해역의 10년당 열파 일수 변화다 · 평균 수온 상승을 빼고 다시 세면 ${sgn(Math.min(...ds), 1)}~${Math.max(...ds).toFixed(1)}일 → 늘어난 열파는 대부분 평균 수온이 오른 결과다 · 기준이 1983–2012년 바다라 평균이 오르는 동안은 계속 늘어난다 · 막대는 네 해역 평균이다`);
    return;
  }
  const [m] = M[sea].tr, [d] = M[sea].trd, bigs = SEAS.filter(k => M[k].tr[0] > 10), isBig = m > 10;
  say("mhw", `${sgn(m, 1)}<small>일</small>`, isBig ? `${sea} 해양열파는 10년마다 ${m.toFixed(1)}일씩 늘었다` : `${sea} 해양열파는 10년마다 ${m.toFixed(1)}일 늘어 ${bigs.join("·")}보다 늘어난 폭이 작았다`,
    `10년당 열파 일수 변화 · 평균 수온 상승을 빼고 다시 세면 ${sgn(d, 1)}일` +
    (isBig ? (d < m / 3 ? " → 늘어난 열파는 대부분 평균 수온이 오른 결과다" : "") : " → 평균 상승을 빼도 거의 그대로다") + ` · 막대는 해마다 열파 일수(위성 칸 ${M[sea].cells}개 평균), 선은 평균 상승을 빼고 다시 센 값이다`);
}

/* --- 해조: 같은 지점의 감태류 (그림 9) --- */
function drawKelp() {
  if (BLANK_BC) return holeBC("kelp", "B", "같은 지점에서 감태류가 나온 해(해조 표 확정 후)");
  const el = $("#c-kelp"); el.classList.toggle("tall", sea !== ALL); const [W, H] = size(el); const u = unit(); const all = sea === ALL;
  const brown = css("--brown"), ink3 = css("--ink-3"), dim = css("--dim");
  const K = RP.kelp, firstLast = k => { const f = K[k].map(r => r[2].find(v => v != null)), l = K[k].map(r => r[2].filter(v => v != null).at(-1)); return [sum(f), sum(l), K[k].length]; };
  const kinds = k => { const o = {}; K[k].forEach(r => o[r[3]] = [...(o[r[3]] || []), r[1]]); return o; };
  let s = svgOpen(W, H, all ? "네 해역에서 감태류가 나온 조사 지점 수, 첫 조사와 마지막 조사" : `${sea} 조사 지점마다 해마다 감태류가 나왔는지 2015–2023`);
  if (all) {
    const [lg, lh] = legendRow([{ k: "dot", c: ink3, hollow: 1, t: "첫 조사" }, { k: "dot", c: brown, t: "마지막 조사" }], 0, 16 * u, W, u);
    s += lg;
    const x0 = 56 * u, x1 = W - Math.min(170 * u, W * .34), max = Math.max(...SEAS.map(k => K[k].length)), xv = scale(0, max, x0, x1);
    const top = lh + 30 * u, step = (H - top - 30 * u) / 4;
    s += `<text x="${x0}" y="${top - 12 * u}" class="t-axis">감태류가 나온 조사 지점 수</text>`;
    for (const v of [0, 10, 20]) if (v <= max) s += vline(v ? "grid-line" : "zero-line", xv(v), top - 4 * u, H - 30 * u) + `<text x="${xv(v)}" y="${H - 8 * u}" text-anchor="middle" class="t-axis">${v}</text>`;
    SEAS.forEach((k, i) => {
      const [f, l, n] = firstLast(k), y = top + step * (i + .5), kd = kinds(k);
      s += `<text x="0" y="${y + 5 * u}" class="t-strong">${k}</text>`;
      s += `<line x1="${xv(0)}" x2="${xv(n)}" y1="${y}" y2="${y}" stroke="${css("--rule-soft")}" stroke-width="${10 * u}" stroke-linecap="round"/>`;
      if (f !== l) s += `<line x1="${xv(f)}" x2="${xv(l)}" y1="${y}" y2="${y}" stroke="${ink3}" stroke-width="2.5"/>`;
      s += mark("dot", xv(f), y, 7 * u, ink3, false) + mark("dot", xv(l), y, 7 * u, brown, true);
      const note = [kd["새로 나옴"] ? `새로 나옴 ${kd["새로 나옴"].length}` : "", kd["사라짐"] ? `사라짐 ${kd["사라짐"].length}` : ""].filter(Boolean).join(" · ") || "그대로";
      const nx = x1 + 14 * u, wide = textW(`${n}곳 중 · ${note}`, u) * .8 <= W - nx;
      s += `<text x="${nx}" y="${y}" class="t-strong">${f} → ${l}곳</text>` + (wide ? `<text x="${nx}" y="${y + 19 * u}" class="t-axis fs-s">${n}곳 중 · ${note}</text>` : `<text x="${nx}" y="${y + 19 * u}" class="t-axis fs-s">${n}곳 중</text><text x="${nx}" y="${y + 36 * u}" class="t-axis fs-s">${note}</text>`);
    });
    el.innerHTML = s + `</svg>`;
    const t = SEAS.map(firstLast), up = SEAS.filter((k, i) => t[i][1] > t[i][0]), dn = SEAS.filter((k, i) => t[i][1] < t[i][0]);
    $("#kelp-n").innerHTML = `<b>n</b> 3개 해 이상 조사한 지점 ${sum(t.map(r => r[2]))}곳`;
    const gi = t.reduce((a, r, i) => r[1] - r[0] > t[a][1] - t[a][0] ? i : a, 0), lost = dn.map(k => `${k}에서는 ${(kinds(k)["사라짐"] || []).length}곳에서 사라졌다`);
    say("kelp", `${t[gi][0]} → ${t[gi][1]}<small>곳</small>`, `감태류가 나온 조사 지점은 ${SEAS[gi]}에서 ${t[gi][0]}곳에서 ${t[gi][1]}곳으로 늘었고 ${lost.join(", ")}`,
      `감태류는 감태·곰피·대황·다시마를 말한다 · 같은 지점의 첫 조사와 마지막 조사를 비교했다(해마다 조사한 지점이 달라 해역·연도 비율은 쓰지 않았다) · 큰 숫자는 동해 값이다 · 수온이 가장 빨리 오른 동해에서는 줄지 않았다 · 동해 북부(속초·양양·강릉·삼척)는 조사 내내 없었고 성게가 가장 많은 곳이다`);
    return;
  }
  const rows = K[sea], names = rows.map(r => r[1]), dup = n => names.filter(x => x === n).length > 1;
  const label = r => dup(r[1]) ? `${r[1]} ${r[0].slice(-2)}` : r[1];
  const [lg, lh] = legendRow([{ k: "cell", c: brown, t: "나옴" }, { k: "cell", c: brown, hollow: 1, t: "조사했지만 없음" }, { k: "dash", c: ink3, t: "조사 안 함" }], 0, 16 * u, W, u);
  s += lg;
  const labW = Math.min(Math.max(...rows.map(r => textW(label(r), u))) + 10 * u, W * .4);
  let chW = 92 * u, cell = Math.min(30 * u, (W - labW - chW) / 9);
  if (cell < 17 * u) { chW = 0; cell = Math.min(30 * u, (W - labW - 4 * u) / 9); }
  const top = lh + 30 * u, rowH = Math.min(32 * u, (H - top - 6 * u) / rows.length), sq = Math.min(cell, rowH) - 4 * u;
  const cx = j => labW + cell * (j + .5);
  for (let j = 0; j < 9; j++) if (cell >= 24 * u || j % 2 === 0) s += `<text x="${cx(j)}" y="${top - 10 * u}" text-anchor="middle" class="t-axis fs-s">${String(2015 + j).slice(2)}</text>`;
  if (chW) s += `<text x="${labW + cell * 9 + 10 * u}" y="${top - 10 * u}" class="t-axis fs-s">첫 → 마지막</text>`;
  s += `<g class="fade">`;
  rows.forEach((r, i) => {
    const cy = top + rowH * (i + .5), strong = r[3] === "새로 나옴" || r[3] === "사라짐";
    s += `<text x="${labW - 10 * u}" y="${cy + 5 * u}" text-anchor="end" class="${strong ? "t-strong" : "t-axis"}${rowH < 22 * u ? " fs-s" : ""}">${label(r)}</text>`;
    r[2].forEach((v, j) => {
      if (v == null) s += `<line x1="${cx(j) - sq / 4}" x2="${cx(j) + sq / 4}" y1="${cy}" y2="${cy}" stroke="${ink3}" stroke-width="2"/>`;
      else s += `<rect x="${(cx(j) - sq / 2).toFixed(1)}" y="${(cy - sq / 2).toFixed(1)}" width="${sq.toFixed(1)}" height="${sq.toFixed(1)}" rx="2" fill="${v ? brown : "#FFFFFF"}" stroke="${v ? brown : ink3}" stroke-width="1.5"/>`;
    });
    if (chW) s += `<text x="${labW + cell * 9 + 10 * u}" y="${cy + 5 * u}" class="${strong ? "t-strong" : "t-axis"}${rowH < 22 * u ? " fs-s" : ""}">${r[3]}</text>`;
  });
  el.innerHTML = s + `</g></svg>`;
  const [f, l, n] = firstLast(sea), kd = kinds(sea), list = k => kd[k] ? `${k}: ${kd[k].join(", ")}` : "";
  $("#kelp-n").innerHTML = `<b>n</b> ${sea} 3개 해 이상 조사한 지점 ${n}곳`;
  say("kelp", `${f} → ${l}<small>곳</small>`, `${sea}는 감태류가 나온 조사 지점이 ${f === l ? `${f}곳 그대로였다` : `${f}곳에서 ${l}곳으로 ${l > f ? "늘었다" : "줄었다"}`}`,
    [`첫 조사와 마지막 조사를 비교했다(감태·곰피·대황·다시마)`, list("새로 나옴"), list("사라짐"), kd["늘 없음"] ? `조사 내내 없음 ${kd["늘 없음"].length}곳` : ""].filter(Boolean).join(" · "));
}

/* --- 해조: 군집 수온 지수 (그림 11) --- */
function drawCti() {
  if (BLANK_BC) return holeBC("cti", "B", "같은 지점 해조 군집 수온 지수의 변화(해조 표 확정 후)");
  const el = $("#c-cti"); const [W, H] = size(el); const u = unit(); const all = sea === ALL;
  const brown = css("--brown"), dim = css("--dim"), ink = css("--ink");
  let s = svgOpen(W, H, `해역마다 같은 지점 해조 군집 수온 지수의 10년당 변화, 해역 중앙값${all ? "" : `, ${sea} 강조`}`);
  const [lg, lh] = legendRow([{ k: "diamond", c: brown, t: "해역 중앙값" }, { k: "dot", c: brown, t: "지점·계절 하나" }], 0, 16 * u, W, u);
  s += lg;
  const [at, ah] = axisTitle(58 * u, lh + 18 * u, "10년당 ℃", "오른쪽이면 따뜻한 곳의 종이 늘었다", W, u); s += at;
  const top = lh + 30 * u + ah, bottom = H - 30 * u, valW = W > 560 ? 150 * u : 0, x0 = 58 * u, x1 = W - valW - 8 * u, xv = scale(-2.5, 3.5, x0, x1);
  for (const v of [-2, -1, 0, 1, 2, 3]) s += vline(v ? "grid-line" : "zero-line", xv(v), top - 4 * u, bottom) + `<text x="${xv(v)}" y="${H - 8 * u}" text-anchor="middle" class="t-axis">${v ? sgn(v, 0) : "0"}</text>`;
  const rows = RP.cti_est, step = (bottom - top) / rows.length, J = jitter(7);
  rows.forEach(([k, v, , , n], i) => {
    const y = top + step * (i + .5), tot = k === "전체", on = tot || lifted(k), c = tot ? ink : on ? brown : dim;
    s += `<text x="0" y="${y + 5 * u}" class="${on ? "t-strong" : "t-axis"}">${k}</text>`;
    const pts = tot ? [] : RP.cti_pts[k];
    s += `<g class="fade">` + pts.map(p => `<circle cx="${xv(Math.max(-2.5, Math.min(3.5, p))).toFixed(1)}" cy="${(y + J() * step * .5).toFixed(1)}" r="${3.5 * u}" fill="${c}" opacity="${on ? .35 : .3}"/>`).join("") + `</g>`;
    s += mark("diamond", xv(v), y, on ? 6.5 * u : 5 * u, c, true);
    if (valW) s += `<text x="${x1 + 12 * u}" y="${y + 5 * u}" class="${on ? "t-strong" : "t-axis"}">${sgn(v, 2)}</text><text x="${x1 + 64 * u}" y="${y + 5 * u}" class="t-axis fs-s">${n}곳</text>`;
  });
  el.innerHTML = s + `</svg>`;
  const get = k => rows.find(r => r[0] === k), [, tv] = get("전체"), lead = SEAS.reduce((a, k) => get(k)[1] > get(a)[1] ? k : a), flat = k => Math.abs(get(k)[1]) < 0.1;
  const what = "값은 같은 지점·같은 계절의 군집 수온 지수(그날 나온 종들이 사는 곳의 평균 수온, 바위를 덮은 비율로 가중)가 10년에 변한 정도다";
  if (all) {
    say("cti", `${sgn(tv, 2)}<small>℃</small>`, `해조 군집은 따뜻한 물에 사는 종 쪽으로 바뀌었다(10년에 ${sgn(tv, 2)} ℃)`,
      `가장 많이 오른 곳은 ${lead}다(${sgn(get(lead)[1], 2)}) · ${SEAS.filter(flat).map(k => `${k}(${sgn(get(k)[1], 2)})`).join("와 ")}는 거의 0이었다 · ${SEAS.filter(k => k !== lead && !flat(k)).map(k => `${k}(${sgn(get(k)[1], 2)})는 조사 지점이 ${get(k)[4]}곳뿐이고 값이 크게 갈렸다`).join(" · ")} · ${what}`);
    return;
  }
  const [, v, , , n] = get(sea);
  say("cti", `${sgn(v, 2)}<small>℃</small>`, sea === lead ? `${sea} 해조 군집은 따뜻한 물에 사는 종 쪽으로 바뀌었다(10년에 ${sgn(v, 2)} ℃)` : flat(sea) ? `${sea} 해조 군집 수온 지수는 거의 변하지 않았다` : `${sea} 해조 군집은 조사 지점이 ${n}곳뿐이고 값이 크게 갈려 숫자 하나로 말하기 어려웠다`,
    `조사 지점 ${n}곳 · 네 해역 전체 ${sgn(tv, 2)} · ${what}`);
}

/* --- 성게: 어디에 많은가 (그림 12) --- */
function drawUdist() {
  if (BLANK_BC) return holeBC("udist", "C", "조사마다 성게 밀도 분포(성게 표 확정 후)");
  const el = $("#c-udist"); const [W, H] = size(el); const u = unit(); const all = sea === ALL;
  const urc = css("--urchin"), dim = css("--dim");
  const U = k => RP.urc.filter(r => r[0] === k).map(r => r[1]);
  let s = svgOpen(W, H, `해역마다 조사별 성게 밀도의 분포, 1제곱미터당 1마리 구간${all ? "" : `, ${sea} 강조`}`);
  const x0 = 86 * u, x1 = W - 10 * u, xv = scale(0, 36, x0, x1), top = 30 * u, bottom = H - 30 * u, band = (bottom - top) / 4;
  const counts = SEAS.map(k => { const c = Array(36).fill(0); U(k).forEach(v => c[Math.min(35, Math.floor(v))]++); return c; });
  const cmax = Math.max(...counts.flat()), bw = Math.max(1.5, (x1 - x0) / 36 - 2);
  s += `<text x="${x0}" y="${16 * u}" class="t-axis">조사 수 · 가로: 성게 1㎡에 몇 마리</text>`;
  for (const v of [0, 5, 10, 20, 30]) s += vline(v ? "grid-line" : "zero-line", xv(v), top, bottom) + `<text x="${xv(v)}" y="${H - 8 * u}" text-anchor="middle" class="t-axis">${v}</text>`;
  SEAS.forEach((k, i) => {
    const on = lifted(k), base = top + band * (i + 1) - 4 * u, hv = v => v / cmax * (band - 14 * u), n = U(k).length;
    s += `<text x="0" y="${base - band / 2 + 5 * u}" class="${on ? "t-strong" : "t-axis"}">${k}</text><text x="0" y="${base - band / 2 + 24 * u}" class="t-axis fs-s">${n}건</text>`;
    s += hline("zero-line", x0, x1, base);
    s += `<g class="fade">` + counts[i].map((c, j) => c ? `<rect x="${(xv(j) + 1).toFixed(1)}" y="${(base - hv(c)).toFixed(1)}" width="${bw.toFixed(1)}" height="${hv(c).toFixed(1)}" fill="${on ? urc : dim}" opacity="${on ? .85 : .7}"/>` : "").join("") + `</g>`;
    const z = U(k).filter(v => v === 0).length;
    s += `<text x="${x1}" y="${base - band / 2 + 5 * u}" text-anchor="end" class="${on ? "t-strong" : "t-axis"} fs-s halo-light">성게 없는 조사 ${Math.round(z / n * 100)}%</text>`;
  });
  el.innerHTML = s + `</svg>`;
  const allv = RP.urc.map(r => r[1]), zero = allv.filter(v => v === 0).length / allv.length, many = RP.urc.filter(r => r[1] > 5), east = many.filter(r => r[0] === "동해").length;
  if (all) {
    say("udist", `${east}<small>/${many.length}건</small>`, `성게가 1㎡에 5마리 넘게 나온 조사 ${many.length}건 가운데 ${east}건이 동해였다`,
      `조사 ${allv.length}건의 ${Math.round(zero * 100)}%는 성게가 한 마리도 없었다 · 지점 평균이 가장 높은 곳은 모두 동해 북부다(속초 연금정 12.1마리, 강릉·고성·삼척 6.1마리) · 값은 성게 4종의 수심 평균 밀도다`);
    return;
  }
  const v = U(sea), seen = v.filter(x => x > 0).length / v.length;
  say("udist", `${Math.round(seen * 100)}<small>%</small>`, `${sea}는 조사의 ${Math.round(seen * 100)}%에서 성게가 나왔다`,
    `평균 1㎡에 ${mean(v).toFixed(1)}마리 · 가장 많은 날 ${Math.max(...v).toFixed(1)}마리 · 5마리 넘는 조사 ${v.filter(x => x > 5).length}건(네 해역 ${many.length}건 중) · 조사 ${v.length}건 · 값은 성게 4종의 수심 평균 밀도다`);
}

/* --- 성게: 성게가 많은 조사의 해조 (그림 13) --- */
function drawUbox() {
  if (BLANK_BC) return holeBC("ubox", "B·C", "성게 밀도 구간별 해조 피도(두 표 확정 후)");
  const el = $("#c-ubox"); const [W, H] = size(el); const u = unit(); const all = sea === ALL;
  const urc = css("--urchin"), dim = css("--dim"), ink = css("--ink"), ink3 = css("--ink-3");
  const pts = RP.urc.filter(r => r[2] != null), BINS = [["0마리", v => v === 0], ["0~2", v => v > 0 && v <= 2], ["2~5", v => v > 2 && v <= 5], ["5 넘게", v => v > 5]];
  let s = svgOpen(W, H, `성게 밀도 구간별로 해조가 바위를 덮은 비율의 상자그림, 같은 지점 같은 날 ${pts.length}건${all ? "" : `, ${sea} 조사 강조`}`);
  const [at, ah] = axisTitle(46 * u, 14 * u, "해조가 바위를 덮은 비율", "가로: 성게 1㎡에 몇 마리", W, u); s += at;
  const x0 = 46 * u, x1 = W - 8 * u, top = 28 * u + ah, bottom = H - 30 * u, ymax = Math.max(105, Math.ceil(Math.max(...pts.map(r => r[2])) / 10) * 10), yv = scale(0, ymax, bottom, top), slot = (x1 - x0) / 4, bw = Math.min(slot * .42, 90 * u);
  for (const v of [0, 50, 100]) s += hline(v ? "grid-line" : "zero-line", x0, x1, yv(v)) + `<text x="${x0 - 6 * u}" y="${yv(v) + 5 * u}" text-anchor="end" class="t-axis">${v}%</text>`;
  const J = jitter(11);
  BINS.forEach(([name, f], i) => {
    const cx = x0 + slot * (i + .5), v = pts.filter(p => f(p[1])), c = v.map(p => p[2]), q1 = quant(c, .25), q3 = quant(c, .75), m = median(c);
    const dot = (p, on) => `<circle cx="${(cx + J() * slot * .62).toFixed(1)}" cy="${yv(Math.min(ymax, p[2])).toFixed(1)}" r="${on ? 4 * u : 3 * u}" fill="${on ? urc : dim}" opacity="${on ? (all ? .5 : .85) : .4}"/>`;
    s += `<g class="fade">` + v.filter(p => !lifted(p[0])).map(p => dot(p, false)).join("") + v.filter(p => lifted(p[0])).map(p => dot(p, true)).join("") + `</g>`;
    s += `<line x1="${cx}" x2="${cx}" y1="${yv(Math.min(ymax, Math.max(...c)))}" y2="${yv(q3)}" stroke="${ink3}" stroke-width="1.5"/><line x1="${cx}" x2="${cx}" y1="${yv(q1)}" y2="${yv(Math.min(...c))}" stroke="${ink3}" stroke-width="1.5"/>`;
    s += `<rect x="${cx - bw / 2}" y="${yv(q3)}" width="${bw}" height="${yv(q1) - yv(q3)}" fill="none" stroke="${ink}" stroke-width="2"/>`;
    s += `<line x1="${cx - bw / 2}" x2="${cx + bw / 2}" y1="${yv(m)}" y2="${yv(m)}" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>${(() => { const lab = `${m.toFixed(0)}%`, right = cx + bw / 2 + 6 * u + textW(lab, u) <= W - 4 * u; return `<text x="${right ? cx + bw / 2 + 6 * u : cx - bw / 2 - 6 * u}" y="${yv(m) + 5 * u}" class="t-strong halo-light"${right ? "" : ' text-anchor="end"'}>${lab}</text>`; })()}`;
    s += `<text x="${cx}" y="${H - 8 * u}" text-anchor="middle" class="t-axis">${name} <tspan class="fs-s">(${v.length})</tspan></text>`;
  });
  el.innerHTML = s + `</svg>`;
  const meds = BINS.map(([, f]) => median(pts.filter(p => f(p[1])).map(p => p[2])));
  const mine = all ? "" : ` · 진한 점은 ${sea} 조사 ${pts.filter(p => p[0] === sea).length}건이다`;
  say("ubox", `${meds[0].toFixed(0)} → ${meds[3].toFixed(0)}<small>%</small>`, "성게가 1㎡에 2마리를 넘는 조사에서 해조가 적었다",
    `해조가 바위를 덮은 비율의 중앙값: 성게 없음 ${meds[0].toFixed(0)}%, 0~2마리 ${meds[1].toFixed(0)}%, 2~5마리 ${meds[2].toFixed(0)}%, 5마리 넘게 ${meds[3].toFixed(0)}% → 더 많아져도 더 줄지는 않았다 · 성게가 많은 조사는 대부분 동해 조사라 성게 때문인지 동해라서인지는 이 그림만으로 모른다${pts.some(r => r[2] > 100) ? " · 100%를 넘는 값은 해조가 여러 층으로 자란 조사다" : ""}${mine}`);
}

/* --- 잃는 것: 소라·전복·해삼 (그림 16, 12/8 18:09 판) --- */
function drawBenthos() {
  if (BLANK_BC) return holeBC("benthos", "B·C", "해조 피도 구간별 수산 대상종이 나온 조사 비율(두 표 확정 후)");
  const el = $("#c-benthos"); const [W, H] = size(el); const u = unit(); const B = RP.benthos;
  const ink = css("--ink"), ink3 = css("--ink-3");
  let s = svgOpen(W, H, "해조가 바위를 덮은 비율 구간별로 소라·전복·해삼이 나온 조사 비율");
  const names = ["20% 미만", "20~50%", "50% 이상"], vmax = Math.max(60, Math.ceil(Math.max(...B.fish.map(r => r[0])) / 10) * 10);
  const x0 = 46 * u, x1 = W - 8 * u, top = 34 * u + (textW("소라·전복·해삼이 한 마리라도 나온 조사 % · 가로: 해조가 바위를 덮은 비율", u) * .92 > W - 46 * u ? 18 * u : 0), bottom = H - 50 * u, yv = scale(0, vmax, bottom, top), slot = (x1 - x0) / 3, bw = Math.min(slot * .5, 120 * u);
  const [at, ah] = axisTitle(x0, 14 * u, "소라·전복·해삼이 한 마리라도 나온 조사 %", "가로: 해조가 바위를 덮은 비율", W, u); s += at;
  for (let v = 0; v <= vmax; v += 20) s += hline(v ? "grid-line" : "zero-line", x0, x1, yv(v)) + `<text x="${x0 - 6 * u}" y="${yv(v) + 5 * u}" text-anchor="end" class="t-axis">${v}</text>`;
  B.fish.forEach(([v], j) => {
    const cx = x0 + slot * (j + .5);
    s += `<rect class="fade" x="${cx - bw / 2}" y="${yv(v)}" width="${bw}" height="${yv(0) - yv(v)}" fill="${ink}" opacity=".85"/>`;
    s += `<text x="${cx + bw / 2 + 6 * u}" y="${yv(v) + 16 * u}" class="t-strong halo-light">${r0(v)}%</text>`;
    s += `<text x="${cx}" y="${bottom + 20 * u}" text-anchor="middle" class="t-axis">${names[j]}</text><text x="${cx}" y="${bottom + 38 * u}" text-anchor="middle" class="t-axis fs-s">${B.n[j]}건</text>`;
  });
  el.innerHTML = s + `</svg>`;
  const f = B.fish.map(r => r[0]);
  say("benthos", `${r0(f[0])} → ${r0(f[2])}<small>%</small>`, "해조가 적은 조사에서는 소라·전복·해삼이 덜 나왔다",
    `소라·북방전복·돌기해삼이 한 마리라도 나온 조사: 해조가 바위의 20% 미만 ${r0(f[0])}%, 20~50% ${r0(f[1])}%, 50% 이상 ${r0(f[2])}%`);
}

/* --- 잃는 것: 해조가 담은 탄소 (그림 17) --- */
function drawCarbon() {
  if (BLANK_BC) return holeBC("carbon", "B", "해역별 해조 탄소 현존량(해조 표 확정 후)");
  const el = $("#c-carbon"); const [W, H] = size(el); const u = unit(); const all = sea === ALL; const C = RP.carbon;
  const col = [css("--brown"), css("--red"), css("--green")], dim = css("--dim");
  let s = svgOpen(W, H, `해역별 1제곱미터당 해조 탄소, 해조가 바위의 20% 미만인 조사와 나머지, 갈조·홍조·녹조${all ? "" : `, ${sea} 강조`}`);
  const [lg, lh] = legendRow([{ k: "bar", c: col[0], t: "갈조" }, { k: "bar", c: col[1], t: "홍조" }, { k: "bar", c: col[2], t: "녹조" }, { k: "bar", c: css("--ink-3"), o: .4, t: "흐림: 해조 20% 미만 조사" }], 44 * u, 16 * u, W - 44 * u, u);
  s += lg;
  const tot = a => a ? sum(a) : 0, vmax = Math.max(...SEAS.flatMap(k => [tot(C.sea[k].low), tot(C.sea[k].rest)])) * 1.12;
  const x0 = 44 * u, x1 = W - 8 * u, top = lh + 24 * u, bottom = H - 32 * u, yv = scale(0, vmax, bottom, top), slot = (x1 - x0) / 4, bw = Math.min(slot * .3, 64 * u);
  s += `<text x="${x0}" y="${top - 10 * u}" class="t-axis">g C/㎡</text>`;
  for (const v of [0, 20, 40, 60, 80].filter(v => v < vmax)) s += hline(v ? "grid-line" : "zero-line", x0, x1, yv(v)) + `<text x="${x0 - 6 * u}" y="${yv(v) + 5 * u}" text-anchor="end" class="t-axis">${v}</text>`;
  SEAS.forEach((k, i) => {
    const on = lifted(k), cx = x0 + slot * (i + .5), d = C.sea[k];
    [[d.low, -1, .45, "20% 미만"], [d.rest, 1, 1, "나머지"]].forEach(([a, o, op, nm]) => {
      if (!a) return; const x = cx + o * (bw / 2 + 3 * u) - bw / 2; let acc = 0;
      s += `<g class="fade">` + a.map((v, q) => { const y1 = yv(acc + v), y0 = yv(acc); acc += v; return `<rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, y0 - y1).toFixed(1)}" fill="${on ? col[q] : dim}" opacity="${op}"/>`; }).join("") + `</g>`;
      s += `<text x="${x + bw / 2}" y="${yv(acc) - 6 * u}" text-anchor="middle" class="${on && o > 0 ? "t-strong" : "t-axis"} fs-s halo-light">${acc.toFixed(0)}</text>`;
    });
    s += `<text x="${cx}" y="${H - 8 * u}" text-anchor="middle" class="${on ? "t-strong" : "t-axis"}">${k}</text>`;
  });
  el.innerHTML = s + `</svg>`;
  if (all) {
    say("carbon", `${C.low[0].toFixed(0)}<small>대</small> ${C.rest[0].toFixed(0)}<small>g C/㎡</small>`, "해조가 적은 조사의 탄소는 나머지의 4분의 1이었다",
      `1㎡에 담긴 해조 탄소(마른 무게 × 0.27, 석회조류 제외): 해조가 바위의 20% 미만인 조사 ${C.low[0].toFixed(0)} g, 나머지 ${C.rest[0].toFixed(0)} g · 차이는 ${C.diff[0].toFixed(0)} g이다 · 해역 평균 ${[...SEAS].sort((a, b) => C.sea[b].mean[0] - C.sea[a].mean[0]).map(k => `${k} ${C.sea[k].mean[0].toFixed(0)}`).join(", ")}`);
    return;
  }
  const d = C.sea[sea], lo = tot(d.low), re = tot(d.rest);
  say("carbon", `${lo.toFixed(0)}<small>대</small> ${re.toFixed(0)}<small>g C/㎡</small>`, `${sea}에서 해조가 적은 조사의 탄소는 나머지의 ${Math.round(lo / re * 100)}%였다`,
    `해조가 바위의 20% 미만인 조사 ${d.n[0]}건, 나머지 ${d.n[1]}건의 평균 · ${sea} 전체 평균 ${d.mean[0].toFixed(0)} g C/㎡ · 갈조 몫 ${Math.round(d.rest[0] / re * 100)}%(나머지 조사) · 네 해역 전체는 ${C.low[0].toFixed(0)} 대 ${C.rest[0].toFixed(0)} g C/㎡이다`);
}

function drawReport() { drawSat(); drawMhwEx(); drawMhw(); drawMhwCal(); drawKelp(); drawPair(); drawCti(); drawUdist(); drawUbox(); drawBenthos(); drawCarbon(); }

// touch screens have no hover: a tap on a claim opens its explanation, a tap anywhere else closes it; Esc closes too
const touchOnly = matchMedia("(hover: none)");
document.addEventListener("click", e => {
  const c = e.target.closest(".detail .claim");
  document.querySelectorAll(".detail .claim.open").forEach(x => { if (x !== c) x.classList.remove("open"); });
  if (c && touchOnly.matches) c.classList.toggle("open");
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  document.querySelectorAll(".detail .claim.open").forEach(x => x.classList.remove("open"));
  if (document.activeElement && document.activeElement.matches(".detail .claim")) document.activeElement.blur();
});

// claim titles end in the noun form with a period ("…관계는 약했음."), 2026-12-08 user; the explanations keep "~다"
function endClaims() {
  const pastJong = c => (c.charCodeAt(0) - 0xAC00) % 28 === 20;
  const fix = s => s.replace(/([가-힣])다(?=[()]|$)/g, (m, c) => c === "않" ? "않음" : c === "이" ? "임" : pastJong(c) ? c + "음" : m);
  document.querySelectorAll(".detail .claim h3").forEach(h => {
    const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); let n, last = null;
    while ((n = w.nextNode())) { n.nodeValue = fix(n.nodeValue); if (n.nodeValue.trim()) last = n; }
    if (last && !/\.\s*$/.test(last.nodeValue)) last.nodeValue = last.nodeValue.replace(/\s*$/, ".");
  });
}

/* ---------- Re-aligned with the report (docx 12/8 18:53, figures 19:11): figure 5 (heatwave calendar) and figure 8 (same station, first vs last survey)
   The yearly seaweed bars, the urchin scatter and the "different calculations" plate left with the report; the index's 해조 and 성게 now open figures 8 and 11. */

/* --- 수온: 열파 달력 (그림 5) --- */
// one sea's year × day grid, painted on a canvas at device pixels and placed in the svg as an image (16,000 cells per sea is too many svg rects)
function calImage(k, w, h) {
  const C = RP.mhw_cal, rows = C.cal[k], dpr = Math.min(2, window.devicePixelRatio || 1);
  const cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
  const g = cv.getContext("2d"), cw = cv.width / 366, rh = cv.height / rows.length;
  g.fillStyle = css("--warm");
  rows.forEach((r, i) => {
    const y0 = Math.round(i * rh), y1 = Math.round((i + 1) * rh);
    for (let d = 0; d < 366; d++) {
      // '.' is 2월 29일 in a common year: it takes the day before, so no white seam runs down the grid
      const ch = r[d] === "." && d ? r[d - 1] : r[d], c = ch.charCodeAt(0) - 48; if (c < 1 || c > 9) continue;
      g.globalAlpha = .12 + .88 * c / 9;
      const x0 = Math.floor(d * cw), x1 = Math.ceil((d + 1) * cw);
      g.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
  });
  return cv.toDataURL("image/png");
}
function drawMhwCal() {
  const el = $("#c-mhwcal"); const [W, H] = size(el); const u = unit(); const all = sea === ALL; const C = RP.mhw_cal;
  const warm = css("--warm"), ink2 = css("--ink-2"), [y0, y1] = C.years, ny = y1 - y0 + 1;
  let s = svgOpen(W, H, `해양열파 달력 ${y0}–${y1}, ${all ? "네 해역" : sea}: 가로 한 줄이 한 해, 칸 하나가 하루, 진할수록 그날 열파였던 위성 칸이 많다`);
  // legend: five steps of the one-hue ramp, then the dashed line
  const steps = [1, 3, 5, 7, 9], sw = 18 * u;
  s += steps.map((c, i) => `<rect x="${(i * sw).toFixed(1)}" y="${4 * u}" width="${sw.toFixed(1)}" height="${12 * u}" fill="${warm}" opacity="${(.12 + .88 * c / 9).toFixed(2)}"/>`).join("");
  const la = "그날 열파였던 위성 칸의 비율", lb = "(흰색 0, 진할수록 100%에 가깝다)", lx = steps.length * sw + 8 * u, oneLine = lx + textW(`${la} ${lb}`, u) * .92 <= W;
  s += oneLine ? `<text x="${lx}" y="${15 * u}" class="t-axis">${la} ${lb}</text>`
    : `<text x="${lx}" y="${15 * u}" class="t-axis">${la}</text><text x="0" y="${35 * u}" class="t-axis fs-s">${lb}</text>`;
  const ks = all ? SEAS : [sea], cols = all ? (W < 560 ? 1 : 2) : 1, top = (oneLine ? 34 : 52) * u;
  const grid = cells(ks.length, cols, 42 * u, top, W - 42 * u, H - top - 4 * u, 22 * u, 14 * u);
  const months = [[1, "1월"], [92, "4월"], [183, "7월"], [275, "10월"]];
  ks.forEach((k, i) => {
    const g = grid[i], ph = g.h - 46 * u, px = g.x, py = g.y + 22 * u, pw = g.w;
    const xd = d => px + (d - 1) / 366 * pw, yy = yr => py + (yr - y0) / ny * ph;
    s += `<text x="${g.x}" y="${g.y + 14 * u}" class="t-strong">${k} <tspan class="t-axis" font-weight="400">위성 칸 ${C.cells[k]}개 · 6~9월 비중 ${C.share[k].toFixed(0)}%</tspan></text>`;
    // 6~9월 under the grid, the span the claim is about
    s += `<rect x="${xd(153).toFixed(1)}" y="${py}" width="${(xd(275) - xd(153)).toFixed(1)}" height="${ph.toFixed(1)}" fill="${css("--rule-soft")}" opacity=".55"/>`;
    s += `<image href="${calImage(k, pw, ph)}" x="${px}" y="${py}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" preserveAspectRatio="none"/>`;
    s += `<rect x="${px}" y="${py}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" fill="none" stroke="${css("--rule")}" stroke-width="1"/>`;
    const yb = yy(2013);
    s += `<line x1="${px}" x2="${px + pw}" y1="${yb.toFixed(1)}" y2="${yb.toFixed(1)}" stroke="${ink2}" stroke-width="1.5" stroke-dasharray="5 3"/>`;
    const dl = textW("점선 아래가 2013년부터 (기준 기간 1983–2012 뒤)", u) * .8 + 8 * u <= pw ? "점선 아래가 2013년부터 (기준 기간 1983–2012 뒤)" : "점선 아래가 2013년부터";
    if (i === 0) s += `<text x="${px + 4 * u}" y="${(yb - 5 * u).toFixed(1)}" class="t-axis fs-s halo-light">${dl}</text>`;
    if (g.first) for (const yr of [1990, 2000, 2010, 2020]) s += `<text x="${px - 6 * u}" y="${(yy(yr) + ph / ny / 2 + 4 * u).toFixed(1)}" text-anchor="end" class="t-axis fs-s">${yr}</text>`;
    for (const [d, m] of months) s += `<text x="${xd(d).toFixed(1)}" y="${(py + ph + 16 * u).toFixed(1)}" class="t-axis fs-s">${m}</text>`;
    s += `<text x="${((xd(153) + xd(275)) / 2).toFixed(1)}" y="${(py + ph + 34 * u).toFixed(1)}" text-anchor="middle" class="t-axis fs-s">6~9월</text>`;
  });
  el.innerHTML = s + `</svg>`;
  $("#mhwcal-n").innerHTML = `<b>n</b> ${all ? `위성 칸 ${sum(SEAS.map(k => C.cells[k]))}개` : `${sea} 위성 칸 ${C.cells[sea]}개`}`;
  const sh = k => C.share[k].toFixed(0), summer = SEAS.filter(k => C.share[k] >= 50), spread = SEAS.filter(k => C.share[k] < 50);
  const base = "6~9월 넉 달은 한 해의 3분의 1(122일)이다 · 가로 한 줄이 한 해, 칸 하나가 하루다 · 진할수록 그 해역의 위성 칸 가운데 많은 칸이 그날 열파였다 · 회색 띠는 6~9월이다";
  if (all) {
    const v = SEAS.map(k => C.share[k]);
    say("mhwcal", `${Math.min(...v).toFixed(0)}~${Math.max(...v).toFixed(0)}<small>%</small>`, `${summer.join("·")}의 열파는 6~9월에 몰렸고 ${spread.join("·")}의 열파는 한 해 내내 퍼져 있었다`,
      `큰 숫자는 2013–2023년 열파 날 가운데 6~9월의 비중이다: ${[...SEAS].sort((a, b) => C.share[b] - C.share[a]).map(k => `${k} ${sh(k)}%`).join(", ")} · ${spread.join("·")}는 평균 수온이 올라 한 해 내내 기준 수온 언저리에 있다 · ${base}`);
    return;
  }
  say("mhwcal", `${sh(sea)}<small>%</small>`, C.share[sea] >= 50 ? `${sea} 열파는 6~9월에 몰렸다` : `2013년부터 ${sea} 열파는 계절을 가리지 않았다`,
    `큰 숫자는 2013–2023년 ${sea} 열파 날 가운데 6~9월의 비중이다(다른 해역: ${SEAS.filter(k => k !== sea).map(k => `${k} ${sh(k)}%`).join(", ")})` +
    (C.share[sea] < 50 ? " · 평균 수온이 올라 한 해 내내 기준 수온 언저리에 있다" : "") + ` · ${base}`);
}

/* --- 해조: 같은 지점의 해조 양 (그림 8) --- */
function drawPair() {
  if (BLANK_BC) return holeBC("pair", "B", "같은 지점의 첫 조사와 마지막 조사의 해조 피도(해조 표 확정 후)");
  const el = $("#c-pair"); const [W, H] = size(el); const u = unit(); const all = sea === ALL;
  const brown = css("--brown"), ink3 = css("--ink-3");
  const P = k => RP.pair.filter(r => r[0] === k);
  let s = svgOpen(W, H, `${all ? "네 해역" : sea} 같은 조사 지점의 첫 조사와 마지막 조사에서 해조가 바위를 덮은 비율`);
  const [lg, lh] = legendRow([{ k: "line", c: brown, w: 3, t: "늘어난 지점" }, { k: "line", c: ink3, w: 2, t: "줄어든 지점" }], 40 * u, 16 * u, W - 40 * u, u);
  s += lg;
  const ks = all ? SEAS : [sea], cols = all ? (W < 620 ? 2 : 4) : 1, ymax = Math.max(...RP.pair.flatMap(r => [r[4], r[6]])) * 1.05;
  const grid = cells(ks.length, cols, 40 * u, lh + 12 * u, W - 40 * u, H - lh - 12 * u, 22 * u, 20 * u);
  ks.forEach((k, i) => {
    const g = grid[i], p = P(k), top = g.y + 64 * u, bottom = g.y + g.h - 40 * u, yv = scale(0, ymax, bottom, top);
    const pad = Math.min(g.w * .18, 60 * u), xa = g.x + pad, xb = g.x + g.w - pad;
    const up = p.filter(r => r[7] > 0).length, dn = p.filter(r => r[7] < 0).length, med = median(p.map(r => r[7]));
    const sub = `늘어남 ${up} · 줄어듦 ${dn} · 중앙값 ${s0(med)}%p`, two = textW(sub, u) * .86 > g.w;
    s += `<text x="${g.x}" y="${g.y + 14 * u}" class="t-strong">${k} <tspan class="t-axis" font-weight="400">${p.length}곳</tspan></text>` + (two
      ? `<text x="${g.x}" y="${g.y + 34 * u}" class="t-axis fs-s">늘어남 ${up} · 줄어듦 ${dn}</text><text x="${g.x}" y="${g.y + 52 * u}" class="t-axis fs-s">중앙값 ${s0(med)}%p</text>`
      : `<text x="${g.x}" y="${g.y + 34 * u}" class="t-axis fs-s">${sub}</text>`);
    for (const v of [0, 50, 100]) s += hline(v ? "grid-line" : "zero-line", g.x, g.x + g.w, yv(v)) + (g.first ? `<text x="${g.x - 6 * u}" y="${yv(v) + 5 * u}" text-anchor="end" class="t-axis">${v}%</text>` : "");
    s += `<g class="fade">` + [...p].sort((a, b) => (a[7] > 0) - (b[7] > 0)).map(r => { const c = r[7] > 0 ? brown : ink3, w = r[7] > 0 ? 2.6 : 2; return `<line x1="${xa}" x2="${xb}" y1="${yv(r[4]).toFixed(1)}" y2="${yv(r[6]).toFixed(1)}" stroke="${c}" stroke-width="${w}" opacity=".8"/><circle cx="${xa}" cy="${yv(r[4]).toFixed(1)}" r="${3.5 * u}" fill="${c}"/><circle cx="${xb}" cy="${yv(r[6]).toFixed(1)}" r="${3.5 * u}" fill="${c}"/>`; }).join("") + `</g>`;
    const yr = (a, b) => a === b ? `${a}` : `${String(a).slice(2)}–${String(b).slice(2)}`;
    const ya = p.map(r => r[3]), yb = p.map(r => r[5]);
    s += `<text x="${xa}" y="${bottom + 18 * u}" text-anchor="middle" class="t-axis">첫 조사</text><text x="${xa}" y="${bottom + 35 * u}" text-anchor="middle" class="t-axis fs-s">${yr(Math.min(...ya), Math.max(...ya))}</text>`;
    s += `<text x="${xb}" y="${bottom + 18 * u}" text-anchor="middle" class="t-axis">마지막</text><text x="${xb}" y="${bottom + 35 * u}" text-anchor="middle" class="t-axis fs-s">${yr(Math.min(...yb), Math.max(...yb))}</text>`;
  });
  el.innerHTML = s + `</svg>`;
  const jejuNote = "제주는 2018→2020년에 지점 6곳이 함께 30%p 안팎 높아져 조사 방법이 바뀌었을 수 있다";
  const how = "첫 조사와 마지막 조사가 4년 이상 떨어진 지점만, 지점마다 조사한 해가 가장 많은 계절끼리 비교했다" + (RP.pair.some(r => r[4] > 100 || r[6] > 100) ? " · 100%를 넘는 값은 해조가 여러 층으로 자란 조사다" : "");
  if (all) {
    const meds = SEAS.map(k => median(P(k).map(r => r[7]))), up = RP.pair.filter(r => r[7] > 0).length, dn = RP.pair.filter(r => r[7] < 0).length;
    $("#pair-n").innerHTML = `<b>n</b> 조사 지점 ${RP.pair.length}곳`;
    say("pair", `${s0(Math.min(...meds))}~${s0(Math.max(...meds))}<small>%p</small>`, "같은 지점끼리 보면 해조가 늘어난 곳과 줄어든 곳이 섞여 있었다",
      `큰 숫자는 해역별 지점 변화의 중앙값이다(${SEAS.map((k, i) => `${k} ${s0(meds[i])}`).join(", ")}) · 늘어난 지점 ${up}곳, 줄어든 지점 ${dn}곳이고 남해만 줄어든 지점이 더 많았다 · ${jejuNote} · ${how}`);
    $("#r2-h").textContent = `늘어난 지점 ${up}곳, 줄어든 지점 ${dn}곳`;
    return;
  }
  const p = P(sea), up = p.filter(r => r[7] > 0).length, dn = p.length - up, med = median(p.map(r => r[7]));
  $("#pair-n").innerHTML = `<b>n</b> ${sea} 조사 지점 ${p.length}곳`;
  say("pair", `${s0(med)}<small>%p</small>`,
    up === p.length ? `${sea} 조사 지점 ${p.length}곳 모두 해조가 늘었다` : Math.abs(med) < 5 ? `${sea}는 해조가 늘어난 지점과 줄어든 지점이 섞여 한 방향이 아니었다` : up > dn ? `${sea}는 해조가 늘어난 지점이 더 많았다` : `${sea}는 해조가 줄어든 지점이 더 많았다`,
    `큰 숫자는 지점별 변화(해조가 바위를 덮은 비율, %p)의 중앙값이다 · 늘어난 지점 ${up}곳, 줄어든 지점 ${dn}곳` + (sea === "제주" ? ` · ${jejuNote}` : "") + ` · ${how}`);
  $("#r2-h").textContent = `늘어난 지점 ${up}곳, 줄어든 지점 ${dn}곳`;
}

// the index's 해조 and 성게 rows open figures 8 and 11: their big numbers come from those plates, the 성게 claim is figure 11's
function paintStrands() {
  const ks = sea === ALL ? SEAS : [sea], warm = ks.every(k => recent(k) > 0), murky = ks.every(k => DATA.clarity_trend[k][0] < 0);
  if (warm && murky) $("#r1-h").textContent = `${sea === ALL ? "네 해역 모두 " : ""}따뜻해지고 탁해졌다`;
  const from = { 1: "p1", 2: "pair", 3: "ubox", 4: "benthos" };
  for (const [i, key] of Object.entries(from)) { const r = $(`#r${i}-big`); r.innerHTML = $(`#${key}-big`).innerHTML; r.querySelectorAll(".tag").forEach(x => x.remove()); }
  if (BLANK_BC) {
    $("#r2-big").innerHTML = `<span class="bc-tag">B 담당</span>`; $("#r3-big").innerHTML = `<span class="bc-tag">C 담당</span>`;
    $("#r2-h").textContent = "해조 피도표가 확정되면 채움"; $("#r3-h").textContent = "성게 밀도표가 확정되면 채움";
    $("#r4-big").innerHTML = `<span class="bc-tag">B·C 담당</span>`; $("#r4-h").textContent = "두 표가 확정되면 채움";
    return;
  }
  $("#r3-h").textContent = "성게가 1㎡에 2마리를 넘는 조사에서 해조가 적었다";
  $("#r4-h").textContent = "해조가 적은 조사에서 소라·전복·해삼이 덜 나왔다";
}

