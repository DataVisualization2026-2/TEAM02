/* ---------- Panel 1: SST ---------- */
function drawSST() {
  const el = $("#c-sst"); const [W, H] = size(el); const u = unit(); const all = sea === ALL;
  const ser = all ? meanSeries(SEAS.map(k => DATA.sst[k])) : DATA.sst[sea]; const ma = ma10(ser); const tr = DATA.sst_trend;
  const rightW = Math.min(180 * u, W * .34), x0 = 42 * u, cw = W - rightW - x0 - 8 * u;
  const x = scale(1962, 2025, x0, x0 + cw), yv = scale(-2.5, 2.5, H - 26 * u, 26 * u);
  let s = svgOpen(W, H, `${all ? "네 해역 평균" : sea} 해마다 바다 표면 수온과 평년의 차이 1962–2025와 네 해역 10년당 상승률`);
  s += `<text x="${x0}" y="${16 * u}" class="t-axis">${fitText([`${all ? "네 해역 평균 " : ""}수온, 평년과의 차이 ℃`, "평년과의 차이 ℃"], cw, u)}</text>`;
  for (const v of [-2, 0, 2]) s += `<line class="${v ? "grid-line" : "zero-line"}" x1="${x0}" x2="${x0 + cw}" y1="${yv(v)}" y2="${yv(v)}"/><text x="${x0 - 6 * u}" y="${yv(v) + 5 * u}" text-anchor="end" class="t-axis">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}</text>`;
  const bw = Math.max(1.5, cw / 64 - 1.2);
  s += `<g class="fade">` + ser.map(([yr, v]) => { const c = Math.max(-2.5, Math.min(2.5, v)); return `<rect x="${(x(yr) - bw / 2).toFixed(1)}" y="${Math.min(yv(0), yv(c)).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.abs(yv(c) - yv(0)).toFixed(1)}" fill="${v > 0 ? css("--warm") : css("--cool")}" opacity="${v > 0 ? .85 : 1}"/>`; }).join("") + `</g>`;
  s += `<path class="fade" d="${ma.map(([yr, v], i) => `${i ? "L" : "M"}${x(yr).toFixed(1)},${yv(v).toFixed(1)}`).join("")}" fill="none" stroke="${css("--ink")}" stroke-width="3"/>`;
  const last = ma[ma.length - 1];
  s += `<text x="${x(last[0]) - 4 * u}" y="${yv(last[1]) - 12 * u}" text-anchor="end" class="t-strong halo-light">최근 10년 평균 ${sgn(last[1], 1)} ℃</text>`;
  for (const yr of [1962, 1990, 2025]) s += `<text x="${x(yr)}" y="${H - 4 * u}" text-anchor="middle" class="t-axis">${yr}</text>`;
  const rx = W - rightW + 10 * u, ts = scale(0, 0.45, rx + 48 * u, W - 8 * u);
  s += `<text x="${rx}" y="${16 * u}" class="t-axis">10년당 ℃</text>`;
  const step = (H - 40 * u - 44 * u) / 3;
  SEAS.forEach((k, i) => {
    const [m] = tr[k]; const yy = 40 * u + i * step; const on = all || k === sea; const c = on ? css("--warm") : css("--dim");
    s += `<text x="${rx}" y="${yy + 5 * u}" class="${on ? "t-strong" : "t-axis"}">${k}</text><circle cx="${ts(m)}" cy="${yy}" r="${on ? 7 : 5}" fill="${c}"/>`;
  });
  s += `<line x1="${ts(0)}" x2="${ts(0)}" y1="${26 * u}" y2="${40 * u + 3 * step + 12 * u}" class="zero-line"/>`;
  el.innerHTML = s + `</svg>`;
  const rec = SEAS.map(recent);
  if (all) {
    const lo = Math.min(...rec), hi = Math.max(...rec), ms = SEAS.map(k => tr[k][0]), fast = SEAS.reduce((a, k) => tr[k][0] > tr[a][0] ? k : a);
    const allWarm = rec.every(v => v > 0);
    $("#p1-big").innerHTML = `${sgn(lo, 1)}~${hi.toFixed(1)}<small>℃</small>`;
    $("#p1-h").innerHTML = `${allWarm ? "네 해역 모두 " : ""}최근 10년 바다 표면 수온이 평년보다 <span class="nw">${lo.toFixed(1)}~${hi.toFixed(1)} ℃</span> 높았다`;
    $("#r1-h").textContent = `${allWarm ? "네 해역 모두 " : ""}평년보다 따뜻했다`;
    $("#p1-p").textContent = `평년은 1962–2025년 평균이다 · 10년마다 ${Math.min(...ms).toFixed(2)}~${Math.max(...ms).toFixed(2)} ℃씩 올랐다 · 가장 빠른 곳은 ${fast}다 · 막대는 해마다 네 해역 평균과 평년의 차이다`;
    return;
  }
  const [m] = tr[sea], v = recent(sea);
  $("#p1-big").innerHTML = `${sgn(v, 1)}<small>℃</small>`;
  $("#p1-h").innerHTML = `${sea} 바다 표면 수온은 최근 10년이 평년보다 <span class="nw">${Math.abs(v).toFixed(1)} ℃</span> ${v >= 0 ? "높았다" : "낮았다"}`;
  $("#r1-h").textContent = `최근 10년이 평년보다 ${v >= 0 ? "따뜻했다" : "차가웠다"}`;
  $("#p1-p").textContent = `평년은 1962–2025년 평균이다 · 10년마다 ${m.toFixed(2)} ℃씩 ${m >= 0 ? "올랐다" : "내렸다"} · 막대는 해마다 평년과의 차이, 굵은 선은 10년 이동평균이다`;
}

/* ---------- Panel 4: water clarity + coastal water quality ---------- */
function drawWater() {
  const el = $("#c-water"); const [W, H] = size(el); const u = unit(); const all = sea === ALL;
  const ser = all ? meanSeries(SEAS.map(k => DATA.clarity[k])) : DATA.clarity[sea]; const ma = ma10(ser);
  const rows = [["질소", DATA.din_trend, "μg/L"], ["인", DATA.dip_trend, "μg/L"], ["부유물질", DATA.ss_trend, "mg/L"]];
  const narrow = W < (all ? 620 : 360), showRows = !narrow || H >= 260;
  const rowsH = narrow && showRows ? (all ? 230 : 72) * u : 0;
  const rightW = narrow ? 0 : all ? Math.min(300 * u, W * .42) : Math.min(200 * u, W * .38);
  const x0 = 42 * u, cw = narrow ? W - x0 - 14 * u : W - rightW - x0 - 8 * u;
  const x = scale(1962, 2025, x0, x0 + cw), yv = scale(-5, 5, H - 26 * u - rowsH, 26 * u);
  let s = svgOpen(W, H, `${all ? "네 해역 평균" : sea} 해마다 투명도와 평년의 차이, 연안 수질 10년당 변화`);
  for (const v of [-4, 0, 4]) s += `<line class="${v ? "grid-line" : "zero-line"}" x1="${x0}" x2="${x0 + cw}" y1="${yv(v)}" y2="${yv(v)}"/><text x="${x0 - 6 * u}" y="${yv(v) + 5 * u}" text-anchor="end" class="t-axis">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}</text>`;
  const bw = Math.max(1.5, cw / 64 - 1.2);
  s += `<g class="fade">` + ser.map(([yr, v]) => { const c = Math.max(-5, Math.min(5, v)); return `<rect x="${(x(yr) - bw / 2).toFixed(1)}" y="${Math.min(yv(0), yv(c)).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.abs(yv(c) - yv(0)).toFixed(1)}" fill="${css("--water-mid")}" opacity=".65"/>`; }).join("") + `</g>`;
  s += `<path class="fade" d="${ma.map(([yr, v], i) => `${i ? "L" : "M"}${x(yr).toFixed(1)},${yv(v).toFixed(1)}`).join("")}" fill="none" stroke="${css("--ink")}" stroke-width="3"/>`;
  for (const yr of [1962, 1990, 2025]) s += `<text x="${x(yr)}" y="${H - 4 * u - rowsH}" text-anchor="middle" class="t-axis">${yr}</text>`;
  s += `<text x="${x0}" y="${16 * u}" class="t-axis">${fitText([`${all ? "네 해역 평균 " : ""}투명도, 평년과의 차이 m · 위가 맑음`, "투명도, 평년과의 차이 m · 위가 맑음", "평년과의 차이 m · 위가 맑음"], cw, u)}</text>`;
  const val = m => (Math.abs(m) < 1 ? sgn(m, 2) : sgn(m, 1));
  const bar = (tr, cx, half, yb, hb) => {
    const [m] = tr[sea], clear = true; const mx = Math.max(...SEAS.map(k => Math.abs(tr[k][0]))) * 1.05;
    const w = Math.max(2, Math.abs(m) / mx * half), xs = m < 0 ? cx - w : cx;
    return `<rect x="${xs.toFixed(1)}" y="${yb}" width="${w.toFixed(1)}" height="${hb}" fill="${clear ? css("--water-mid") : "url(#hatch)"}" stroke="${clear ? "none" : css("--ink-3")}"/><line x1="${cx}" x2="${cx}" y1="${yb - 4 * u}" y2="${yb + hb + 4 * u}" class="zero-line"/>`;
  };
  // overview: a small table, nutrient by sea (one fill: the report gives no intervals, 2026-12-08)
  const table = (tx, ty, tw) => {
    const nameW = 80 * u, cwid = (tw - nameW) / 4, rh = 58 * u, ch = 32 * u;
    let o = `<text x="${tx}" y="${ty + 12 * u}" class="t-axis">연안 10년당 변화</text>`;
    SEAS.forEach((k, j) => { o += `<text x="${(tx + nameW + cwid * (j + .5)).toFixed(1)}" y="${ty + 36 * u}" text-anchor="middle" class="t-axis fs-s">${k}</text>`; });
    rows.forEach(([name, tr, unitTxt], i) => {
      const yy = ty + 48 * u + i * rh;
      o += `<text x="${tx}" y="${yy + 13 * u}" class="t-strong">${name}</text><text x="${tx}" y="${yy + 31 * u}" class="t-axis fs-s">${unitTxt}</text>`;
      SEAS.forEach((k, j) => {
        const [m] = tr[k], clear = true; const cx = tx + nameW + cwid * j + 2 * u, cwd = cwid - 4 * u;
        o += `<rect x="${cx.toFixed(1)}" y="${yy}" width="${cwd.toFixed(1)}" height="${ch}" rx="3" fill="${clear ? css("--water-mid") : "url(#hatch)"}" stroke="${clear ? "none" : css("--ink-3")}"/>`;
        o += `<text x="${(cx + cwd / 2).toFixed(1)}" y="${(yy + ch / 2 + 5 * u).toFixed(1)}" text-anchor="middle" class="${clear ? "t-cell" : "t-strong halo-light"} fs-s">${val(m)}</text>`;
      });
    });
    return o;
  };
  if (all) {
    if (!narrow) s += table(W - rightW + 14 * u, 0, rightW - 14 * u);
    else if (showRows) s += table(4, H - rowsH + 6 * u, W - 8);
  } else if (narrow && !showRows) {
    // panel too short for the coastal rows: the clarity chart keeps its full height
  } else if (narrow) {
    const colW = (W - 8) / 3, y0 = H - rowsH + 14 * u;
    rows.forEach(([name, tr, unitTxt], i) => {
      const cx0 = 4 + i * colW, cx = cx0 + colW / 2;
      s += `<text x="${cx0 + 6}" y="${y0 + 12 * u}" class="t-strong">${name}</text><text x="${cx0 + 6}" y="${y0 + 32 * u}" class="t-axis fs-s">${val(tr[sea][0])} ${unitTxt}</text>`;
      s += bar(tr, cx, colW / 2 - 10, y0 + 42 * u, 10 * u);
    });
  } else {
    const rx = W - rightW + 14 * u, rowH = Math.min(60 * u, (H - 24 * u) / 3), barH = Math.max(6 * u, Math.min(12 * u, rowH - 27 * u));
    s += `<text x="${rx}" y="${16 * u}" class="t-axis">연안 10년당 변화</text>`;
    rows.forEach(([name, tr, unitTxt], i) => {
      const yy = 24 * u + i * rowH, half = (rightW - 28 * u) / 2;
      s += `<text x="${rx}" y="${yy + 16 * u}" class="t-strong">${name} <tspan class="t-axis" font-weight="400">${val(tr[sea][0])} ${unitTxt}</tspan></text>`;
      s += bar(tr, rx + half, half, yy + 22 * u, barH);
    });
  }
  el.innerHTML = s + `</svg>`;
  const clarNote = "투명도는 바닷물에 내린 흰 원판이 안 보이게 되는 깊이다";
  const whyLight = "물이 탁해지면 햇빛이 바닥까지 덜 내려가 해조가 자라기 어렵다";
  if (all) {
    const ct = DATA.clarity_trend, ms = SEAS.map(k => Math.abs(ct[k][0])), allDown = SEAS.every(k => ct[k][0] < 0);
    const a = Math.min(...ms).toFixed(2), b = Math.max(...ms).toFixed(2), each = SEAS.map(k => `${k} ${sgn(ct[k][0], 2)}`).join(", ");
    $("#p4-big").innerHTML = allDown ? `${a}~${b}<small>m</small>` : `${sgn(Math.min(...SEAS.map(k => ct[k][0])), 2)}~${sgn(Math.max(...SEAS.map(k => ct[k][0])), 2)}<small>m</small>`;
    $("#p4-h").innerHTML = allDown ? `네 해역 모두 물이 탁해져 투명도가 10년마다 <span class="nw">${a}~${b} m씩</span> 줄었다` : "투명도의 변화는 해역마다 달랐다";
    $("#p4-p").textContent = `${allDown ? "큰 숫자는 투명도가 10년마다 줄어든 깊이다" : "큰 숫자는 투명도의 10년당 변화다"}(${each} m) · ${clarNote} · ${whyLight} · 막대는 해마다 네 해역 평균과 평년의 차이다`;
    return;
  }
  const [m] = DATA.clarity_trend[sea], down = m < 0;
  $("#p4-big").innerHTML = down ? `${Math.abs(m).toFixed(2)}<small>m</small>` : `${sgn(m, 2)}<small>m</small>`;
  $("#p4-h").innerHTML = down ? `${sea} 바다는 물이 탁해져 투명도가 10년마다 <span class="nw">${Math.abs(m).toFixed(2)} m씩</span> 줄었다` : `${sea} 바다는 투명도가 10년마다 ${m.toFixed(2)} m씩 늘었다`;
  $("#p4-p").textContent = `${down ? "큰 숫자는 투명도가 10년마다 줄어든 깊이다" : "큰 숫자는 투명도의 10년당 변화다"} · ${clarNote} · ${whyLight}`;
}

