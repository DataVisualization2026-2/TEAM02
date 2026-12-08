/* ---------- Sea control + map ---------- */
function buildControls() {
  $("#seg").innerHTML = VIEWS.map(s => `<button type="button" role="radio" data-sea="${s}">${s}</button>`).join("");
  $("#seg").addEventListener("click", e => { const b = e.target.closest("button"); if (b) choose(b.dataset.sea, true, true); });
  $("#seg").addEventListener("keydown", e => {
    const i = VIEWS.indexOf(sea), k = VIEWS.length; let n = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = VIEWS[(i + 1) % k];
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = VIEWS[(i + k - 1) % k];
    if (n) { e.preventDefault(); choose(n, true); $(`#seg [data-sea="${n}"]`).focus(); }
  });
  buildMap();
  if (BLANK_BC) {
    document.body.classList.add("blank-bc");
    $(".status").innerHTML = "해조(B)·성게(C) 자리는 비움<br>자료 받은 날 2026-11-10·17";
    const keys = document.querySelectorAll(".tank-legend .key");
    keys[0].innerHTML = `<i class="bc-swatch"></i>해조·석회조류 자리(B)`; keys[1].remove(); keys[2].innerHTML = `<i class="bc-swatch" style="border-radius:50%"></i>성게 자리(C)`;
    $(".tank-plate").innerHTML = `<span><b>자료</b> KODC 수온·투명도</span><span><b>기간</b> 1962–2025</span><span>해조·성게는 B·C 표가 확정되면 넣음</span>`;
    $("#dlg-n").previousElementSibling.textContent = "자료는 2026년 11월 10일(수온·투명도, 해조류, 성게)과 17일(조사 지점, 수질)에 받았습니다. 이 판은 해조(B 담당)와 성게(C 담당) 자리를 비워 두었습니다. 두 사람의 표가 확정되면 그 값으로 채웁니다. 물기둥의 빛 깊이는 먼바다 정선 관측의 투명도 중앙값이라 연안 암반의 실제 빛과 다를 수 있습니다.";
  }
  // the first card's tanks: how many stations and surveys stand behind them (2017–23)
  if (!BLANK_BC) $("#dlg-n").textContent = `첫 화면 수조는 2017–23년 조사 ${sum(SEAS.map(k => DATA.tank[k].surveys))}회(조사 지점 ${sum(SEAS.map(k => DATA.tank[k].stations))}곳)의 평균입니다: ` + SEAS.map(k => `${k} ${DATA.tank[k].stations}곳·${DATA.tank[k].surveys}회(${YEARS_SHORT[k]})`).join(", ") + ".";
  $("#map").addEventListener("click", e => { const b = e.target.closest(".map-btn"); if (b) choose(b.dataset.sea, true, true); });
  const refreshMap = () => { showTip(-1); buildMap(); paintControls(); fitChartTags(); };
  new ResizeObserver(() => { const was = VY + "," + VH; setView(); if (was !== VY + "," + VH) refreshMap(); else { paintControls(); fitChartTags(); } }).observe($("#map"));
  NARROW.addEventListener("change", refreshMap); WIDE.addEventListener("change", refreshMap);
  $("#map").insertAdjacentHTML("afterend", `<p class="map-caption"><span class="mk-line"><i></i><span class="map-key-n"></span></span><span class="mk-sub"></span><span class="mk-legend"></span></p>`);
  buildSiteTips();
  buildYears();
}
function buildMap() {
  setView();
  $("#map").style.aspectRatio = `${VW} / ${VH}`;
  $("#map").innerHTML = chartSvg()
    + `<div class="map-corner"><button type="button" class="map-btn" data-sea="${ALL}" aria-label="네 해역 종합 고르기">네 해역 종합</button><span class="map-key"><span class="mk-line"><i></i><span class="map-key-n"></span></span><span class="mk-sub"></span><span class="mk-legend"></span></span></div>`
    + DEPTH_TAGS.map(([d, x, y]) => `<span class="depth-tag" style="${pct(x, y)}">${d} m</span>`).join("")
    + chartTags()
    + SEAS.map(s => `<button type="button" class="map-btn" data-sea="${s}" aria-label="${s} 고르기" style="${pct(...MAP_POS[s])}">${s}</button>`).join("");
}
function chartSvg() {
  const tint = { 200: css("--map-deep-1"), 1000: css("--map-deep-2"), 2000: css("--map-deep-3") }, B = 4, X1 = VX + VW, Y1 = VY + VH;
  let s = `<svg viewBox="${VX} ${VY} ${VW} ${VH}" aria-hidden="true"><rect class="sea-bg" x="${VX}" y="${VY}" width="${VW}" height="${VH}"/>`;
  // deeper water a step darker: Natural Earth zones below 200, 1000 and 2000 m
  s += [200, 1000, 2000].map(d => `<path d="${DEPTH.fill[d]}" fill="${tint[d]}" fill-rule="evenodd"/>`).join("");
  s += `<g class="grat">`;
  for (let lon = Math.ceil(xLon(VX)); lon <= xLon(X1); lon++) s += `<line x1="${lonX(lon).toFixed(1)}" x2="${lonX(lon).toFixed(1)}" y1="${VY}" y2="${Y1}"/>`;
  for (let lat = Math.ceil(yLat(Y1)); lat <= yLat(VY); lat++) s += `<line x1="${VX}" x2="${X1}" y1="${latY(lat).toFixed(1)}" y2="${latY(lat).toFixed(1)}"/>`;
  s += `</g><g class="depth">${Object.entries(DEPTH.line).map(([d, ps]) => ps.map(p => `<path class="d${d}" d="${p}"/>`).join("")).join("")}</g>`;
  s += `<g id="ripples"></g>`;
  s += `<path class="other" fill-rule="evenodd" d="${NEIGHBORS.PRK}${NEIGHBORS.JPN}${NEIGHBORS.CHN}"/>`;
  s += LAND.map(d => `<path class="land" fill-rule="evenodd" d="${d}"/>`).join("");
  // compass: north needle dark, the rest in the depth-line tone
  const [cx, cy] = COMPASS, ink = css("--ink-3"), line = css("--map-depth");
  s += `<g id="compass" transform="translate(${cx} ${cy})"><circle r="15" class="neat"/><circle r="11" class="neat" stroke-dasharray="1.5 2.5"/><path d="M0-23 4.5 0H0Z" fill="${ink}"/><path d="M0-23-4.5 0H0Z" fill="${line}"/><path d="M0 23 4.5 0H0Z" fill="${line}"/><path d="M0 23-4.5 0H0Z" fill="${ink}"/><path d="M20 0 0 3.5V-3.5Z" fill="${css("--map-deep-3")}"/><path d="M-20 0 0 3.5V-3.5Z" fill="${css("--map-deep-3")}"/><circle r="1.8" fill="#FFFFFF"/></g>`;
  // scale bar: 100 km at 35.5°N, in two halves
  const L = 100 / (111.32 * Math.cos(35.5 * Math.PI / 180)) * PX_DEG, [sx, sy] = SCALE;
  s += `<rect x="${sx}" y="${sy - 2}" width="${L / 2}" height="4" fill="${ink}"/><rect x="${sx + L / 2}" y="${sy - 2}" width="${L / 2}" height="4" fill="#FFFFFF"/><rect x="${sx}" y="${sy - 2}" width="${L}" height="4" class="neat"/>`;
  // ladder border: half-degree steps along all four edges, as on a sea chart
  const steps = (a, b, f, g) => { const out = [a]; for (let v = Math.ceil(Math.min(f(a), f(b)) * 2) / 2; v <= Math.max(f(a), f(b)); v += .5) out.push(g(v)); out.push(b); return [...new Set(out.map(v => +v.toFixed(2)))].sort((p, q) => p - q); };
  const xs = steps(VX, X1, xLon, lonX), ys = steps(VY, Y1, yLat, latY);
  const shade = v => Math.floor(v * 2) % 2 ? ink : "#FFFFFF";
  for (let i = 0; i < xs.length - 1; i++) { const f = shade(xLon((xs[i] + xs[i + 1]) / 2)); s += `<rect x="${xs[i]}" y="${VY}" width="${xs[i + 1] - xs[i]}" height="${B}" fill="${f}"/><rect x="${xs[i]}" y="${Y1 - B}" width="${xs[i + 1] - xs[i]}" height="${B}" fill="${f}"/>`; }
  for (let i = 0; i < ys.length - 1; i++) { const f = shade(yLat((ys[i] + ys[i + 1]) / 2)); s += `<rect x="${VX}" y="${ys[i]}" width="${B}" height="${ys[i + 1] - ys[i]}" fill="${f}"/><rect x="${X1 - B}" y="${ys[i]}" width="${B}" height="${ys[i + 1] - ys[i]}" fill="${f}"/>`; }
  s += `<rect class="neat" x="${VX}" y="${VY}" width="${VW}" height="${VH}"/><rect class="neat" x="${VX + B}" y="${VY + B}" width="${VW - 2 * B}" height="${VH - 2 * B}"/>`;
  s += `<g id="dots">${DATA.stations.map((p, i) => `<circle data-i="${i}" data-sea="${p[2]}" cx="${p[3]}" cy="${p[4]}" r="4"/>`).join("")}</g><circle id="dot-ring" r="8" fill="none" stroke="${css("--ink")}" stroke-width="2" style="display:none"/></svg>`;
  return s;
}
function chartTags() {
  const L = 100 / (111.32 * Math.cos(35.5 * Math.PI / 180)) * PX_DEG;
  let s = `<span class="chart-tag north" style="${pct(COMPASS[0], COMPASS[1] - 31)}">N</span><span class="chart-tag${NARROW.matches ? "" : " scale"}" style="${NARROW.matches ? pct(SCALE[0] + L / 2, SCALE[1] + 16) : pct(SCALE[0] + L + 5, SCALE[1])}">100 km</span>`;
  for (let lon = Math.ceil(xLon(VX)); lon <= xLon(VX + VW); lon++) if (lon % 2 === 0) s += `<span class="chart-tag lon grat-tag" style="${pct(lonX(lon), VY + VH - 7)}">${lon}°E</span>`;
  for (let lat = Math.ceil(yLat(VY + VH)); lat <= yLat(VY); lat++) if (lat % 2 === 0) s += `<span class="chart-tag lat grat-tag" style="${pct(VX + VW - 8, latY(lat))}">${lat}°N</span>`;
  return s;
}
// degree labels give way to anything that matters (chips, key, depth names, station dots) and to each other
function fitChartTags() {
  const tags = [...document.querySelectorAll(".grat-tag")]; tags.forEach(el => el.classList.remove("off"));
  const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const busy = [...document.querySelectorAll("#map .map-btn, #map .map-key, #map .depth-tag, #map .chart-tag:not(.grat-tag), #dots circle, #compass")].map(el => el.getBoundingClientRect());
  const kept = [], m = $("#map").getBoundingClientRect(), out = r => r.left < m.left + 6 || r.right > m.right - 6 || r.top < m.top || r.bottom > m.bottom;
  tags.forEach(el => { const r = el.getBoundingClientRect(); if (out(r) || busy.some(b => hit(r, b)) || kept.some(b => hit(r, b))) el.classList.add("off"); else kept.push(r); });
}

/* ---------- Station tips: what was found at each of the 40 sites (2017–23, same rows as the tank) ---------- */
const SITES = DATA.stations.map(p => ({ code: p[0], name: p[1], sea: p[2], x: p[3], y: p[4] }));
let tipAt = -1;
const fmtDepth = d => d % 1 ? d.toFixed(1) : d.toFixed(0);
function siteFacts(i) {
  const s = SITES[i], depths = DATA.site[s.code][4], rows = YR.site[s.code].filter(r => r[0] !== "all"), all = siteRow(s.code, null);
  const y0 = rows[0][0], y1 = rows[rows.length - 1][0];
  return { s, n: all[1], alg: all[3], cca: all[4], urc: all[5], yrs: y0 === y1 ? `${y0}년` : `${y0}–${String(y1).slice(2)}년`, ny: rows.length,
    years: rows.map((r, k) => k ? String(r[0]).slice(2) : r[0]).join("·"), depths: depths[0] === depths[depths.length - 1] ? fmtDepth(depths[0]) : `${fmtDepth(depths[0])}–${fmtDepth(depths[depths.length - 1])}` };
}
function showTip(i, say) {
  const tip = $("#site-tip"), ring = $("#dot-ring");
  tipAt = i;
  if (i < 0) { tip.classList.remove("on"); ring.style.display = "none"; return; }
  const f = siteFacts(i);
  if (yearSel != null) tip.innerHTML = yearTip(f);
  else if (BLANK_BC) {
    tip.innerHTML = `<h3>${f.s.name}<span>${f.s.sea}</span></h3><dl><dt>해조가 바위를 덮은 비율</dt><dd class="bc">B 담당</dd><dt>성게 1m²에</dt><dd class="bc">C 담당</dd><dt>수온, 평년보다</dt><dd>${sgn(sstOf(f.s.code, null), 1)} ℃</dd></dl><p class="note">조사 ${f.n}회(${f.yrs}) · 수심 ${f.depths} m<br>${SST_NOTE_ALL}</p>`;
  } else tip.innerHTML = `<h3>${f.s.name}<span>${f.s.sea}</span></h3>`
    + `<dl><dt>해조가 바위를 덮은 비율</dt><dd>${f.alg.toFixed(0)}%</dd>`
    + (f.cca >= 1 ? `<dt>석회조류(갯녹음이면 늘어남)</dt><dd>${f.cca.toFixed(1)}%</dd>` : "")
    + `<dt>성게 1m²에</dt><dd>${f.urc.toFixed(1)}마리</dd>`
    + `<dt>수온, 평년보다</dt><dd>${sgn(sstOf(f.s.code, null), 1)} ℃</dd></dl>`
    + `<p class="note">조사 ${f.n}회(${f.yrs}) · 수심 ${f.depths} m${f.n <= 3 ? `<br>조사가 ${f.n}번뿐이라 값이 흔들릴 수 있다` : ""}<br>${SST_NOTE_ALL}</p>`;
  ring.setAttribute("cx", f.s.x); ring.setAttribute("cy", f.s.y); ring.style.display = "";
  // in the viewport, beside the dot (right, else left), else above or below it; never over the dot
  const d = ring.getBoundingClientRect(), cx = d.left + d.width / 2, cy = d.top + d.height / 2;
  const VW = document.documentElement.clientWidth, VH = innerHeight, w = tip.offsetWidth, h = tip.offsetHeight, off = 14, pad = 8;
  let left = cx + off, top = Math.max(pad, Math.min(VH - pad - h, cy - h / 2));
  if (left + w > VW - pad) left = cx - off - w;
  if (left < pad) { left = Math.max(pad, Math.min(VW - pad - w, cx - w / 2)); top = cy - off - h < pad ? cy + off : cy - off - h; }
  tip.style.left = `${left}px`; tip.style.top = `${top}px`;
  tip.classList.add("on");
  if (say && yearSel != null) $("#site-live").textContent = yearSay(f);
  else if (say) $("#site-live").textContent = BLANK_BC ? `${f.s.name}, ${f.s.sea}. 조사 ${f.n}회, ${f.yrs}. 해조와 성게 값은 비워 둔 판.` : `${f.s.name}, ${f.s.sea}. 조사 ${f.n}회, ${f.yrs}. 해조가 바위를 덮은 비율 ${f.alg.toFixed(0)}%, 성게 1제곱미터에 ${f.urc.toFixed(1)}마리. 조사한 날들의 평균.`;
}
function nearestSite(e, reach) {
  const r = $("#map svg").getBoundingClientRect(), k = r.width / VW;
  const x = (e.clientX - r.left) / k + VX, y = (e.clientY - r.top) / k + VY;
  let best = -1, bd = Infinity;
  SITES.forEach((s, i) => { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = i; } });
  return bd * k <= reach ? best : -1;
}
function buildSiteTips() {
  const m = $("#map");
  // inside <main> (a landmark); <main> has no transform or containment, so position: fixed stays on the viewport
  $("#main").insertAdjacentHTML("beforeend", `<div class="site-tip" id="site-tip" role="tooltip"></div>`);
  m.tabIndex = 0; m.setAttribute("role", "group");
  m.setAttribute("aria-label", "조사 지점 지도. 화살표 키로 조사 지점을 하나씩 고르면 그 지점의 해조와 성게가 나온다.");
  m.addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    const i = e.target.closest(".map-btn") ? -1 : nearestSite(e, 14);
    if (i !== tipAt) showTip(i);
  });
  m.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") showTip(-1); });
  m.addEventListener("pointerdown", e => { if (e.pointerType === "touch" && !e.target.closest(".map-btn")) showTip(nearestSite(e, 22)); });
  m.addEventListener("keydown", e => {
    if (e.target !== m) return;
    if (e.key === "Escape") { showTip(-1); return; }
    const ord = SITES.map((s, i) => i).filter(i => sea === ALL || SITES[i].sea === sea), k = ord.indexOf(tipAt);
    let n = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = ord[(k + 1) % ord.length];
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = ord[k < 0 ? ord.length - 1 : (k - 1 + ord.length) % ord.length];
    if (n != null) { e.preventDefault(); showTip(n, true); }
  });
  m.addEventListener("focusout", e => { if (e.target === m) showTip(-1); });
  addEventListener("resize", () => showTip(-1));
  addEventListener("scroll", () => { if (tipAt >= 0) showTip(-1); }, { passive: true });
}

