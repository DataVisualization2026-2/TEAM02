/* ---------- Year bar: the map's dots for one year (2017–23) or the whole period; what the dots stand for ---------- */
const YR = DATA.yr, YRS = YR.years;
const SST_NOTE = `수온은 위성 연평균, 평년 ${YR.base}`, SST_NOTE_ALL = `수온은 위성 2017–23 평균, 평년 ${YR.base}`;
const LAYERS = BLANK_BC ? [["site", "조사 지점"], ["sst", "수온"]] : [["site", "조사 지점"], ["alg", "해조"], ["urc", "성게"], ["sst", "수온"]];
let yearSel = null, layer = "site";   // null = 전체 (2017–23)
const siteRow = (code, yr) => YR.site[code].find(r => r[0] === (yr == null ? "all" : yr)) || null;
const sstOf = (code, yr) => { const a = YR.sst[code]; return yr == null ? a[a.length - 1] : a[YRS.indexOf(yr)]; };
// dot radius in map units: area grows with the value (100% cover, 10 urchins/m², 2 ℃ ≈ radius 7); 0 urchins is a speck
const RAD = {
  alg: v => Math.max(1.8, 7 * Math.sqrt(v / 100)),
  urc: v => v <= 0 ? 1.4 : Math.max(1.8, Math.min(9.5, 7 * Math.sqrt(v / 10))),
  sst: v => Math.max(1.8, 7 * Math.sqrt(Math.abs(v) / 2)),
};
const LAYER_INK = { alg: "--brown", urc: "--urchin" };
const surveyedSeas = yr => SEAS.map(k => [k, new Set(SITES.filter(s => s.sea === k && siteRow(s.code, yr)).map(s => s.code)).size]);
function buildYears() {
  const r = $("#yr"); r.max = YRS.length;
  $("#yr-ticks").innerHTML = ["전체", ...YRS].map((y, i) => `<span data-i="${i}" style="left:${i / YRS.length * 100}%">${i ? `<span class="y2">${String(y).slice(0, 2)}</span>${String(y).slice(2)}` : y}</span>`).join("");
  $("#layer").innerHTML = LAYERS.map(([k, n]) => `<button type="button" role="radio" data-layer="${k}">${n}</button>`).join("");
  const setYear = i => { yearSel = i ? YRS[i - 1] : null; r.value = i; showTip(-1); paintControls(); fitChartTags(); sayYear(); };
  r.addEventListener("input", () => setYear(+r.value));
  $("#yr-ticks").addEventListener("click", e => { const s = e.target.closest("[data-i]"); if (s) { setYear(+s.dataset.i); r.focus(); } });
  const setLayer = k => { layer = k; showTip(-1); paintControls(); fitChartTags(); sayYear(); };
  $("#layer").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setLayer(b.dataset.layer); });
  $("#layer").addEventListener("keydown", e => {
    const ks = LAYERS.map(l => l[0]), i = ks.indexOf(layer), k = ks.length; let n = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = ks[(i + 1) % k];
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = ks[(i + k - 1) % k];
    if (n) { e.preventDefault(); setLayer(n); $(`#layer [data-layer="${n}"]`).focus(); }
  });
}
function paintDots() {
  const all = sea === ALL, yr = yearSel, dim = css("--dim"), ring = css("--ink-4");
  const dots = [...document.querySelectorAll("#dots circle")];
  dots.forEach(c => {
    const s = SITES[+c.dataset.i], on = all || s.sea === sea, row = siteRow(s.code, yr);
    let r, fill, op = 1, stroke = "none", sw = 0;
    if (yr != null && !row && layer !== "sst") { r = 2.6; fill = "none"; stroke = on ? ring : dim; sw = 1.3; }   // not surveyed that year
    else if (layer === "site") { fill = on ? css("--sel") : dim; r = on ? (all ? 4.2 : 5) : 3.2; op = on ? 1 : .75; }
    else {
      const v = layer === "sst" ? sstOf(s.code, yr) : row[layer === "alg" ? 3 : 5];
      r = RAD[layer](v); fill = layer === "sst" ? css(v >= 0 ? "--warm" : "--cool") : css(LAYER_INK[layer]);
      stroke = "#FFFFFF"; sw = .8; op = layer === "sst" && v >= 0 ? .85 : .9;
      if (!on) { fill = dim; op = .7; }
    }
    c.setAttribute("r", r.toFixed(2)); c.setAttribute("fill", fill); c.setAttribute("opacity", op);
    c.setAttribute("stroke", stroke); c.setAttribute("stroke-width", sw); c.dataset.r = r;
  });
  // big dots first, so a small one is never hidden under a big neighbour; the chosen sea on top
  const g = $("#dots"), lift = c => (all || c.dataset.sea === sea) ? 1 : 0;
  dots.sort((a, b) => lift(a) - lift(b) || b.dataset.r - a.dataset.r).forEach(c => g.appendChild(c));
  document.querySelectorAll("#yr-ticks [data-i]").forEach(s => s.classList.toggle("on", +s.dataset.i === (yearSel == null ? 0 : YRS.indexOf(yearSel) + 1)));
  document.querySelectorAll("#layer button").forEach(b => { const on = b.dataset.layer === layer; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
  $("#yr").setAttribute("aria-valuetext", yearSel == null ? "전체 기간 2017–2023년 평균" : `${yearSel}년`);
}
// the key: line 1 what the dots are, line 2 which seas were surveyed that year, line 3 the size scale at the map's own size
function paintKey(st) {
  const all = sea === ALL, yr = yearSel, ks = all ? SEAS : [sea];
  const cnt = surveyedSeas(yr), n = sum(cnt.filter(([k]) => ks.includes(k)).map(c => c[1]));
  const where = all ? "" : `${sea} `;
  let line, sub = "", legend = "", dot = "";
  if (yr == null) line = `${where}조사 지점 ${st}곳`;
  else if (layer === "sst") line = `${where}${yr}년 바다 표면 수온 · ${all ? 40 : SITES.filter(s => s.sea === sea).length}곳 모두`;
  else if (n) line = `${where}${yr}년 조사 ${n}곳`;
  else { line = `${sea}는 ${yr}년 조사 없음`; dot = "ring"; }
  if (yr != null && layer !== "sst") {
    const miss = cnt.filter(([k, c]) => !c).map(c => c[0]);
    sub = all ? cnt.filter(c => c[1]).map(([k, c]) => `${k} ${c}`).join(" · ") + (miss.length ? ` · ${miss.join("·")} 조사 없음` : "") : "";
  }
  if (layer !== "site") {
    const k = $("#map svg").getBoundingClientRect().width / VW, u = unit();
    const disc = (r, color, op = .9) => { const px = Math.max(1, r * k); return `<svg width="${(2 * px + 2).toFixed(1)}" height="${(2 * px + 2).toFixed(1)}" aria-hidden="true"><circle cx="${px + 1}" cy="${px + 1}" r="${px}" fill="${color}" opacity="${op}"/></svg>`; };
    const lg = (svg, t) => `<span class="lg">${svg}${t}</span>`;
    if (layer === "alg") legend = `<span class="lg-t">해조가 덮은 비율</span>` + [10, 50, 100].map(v => lg(disc(RAD.alg(v), css("--brown")), `${v}%`)).join("");
    if (layer === "urc") legend = `<span class="lg-t">성게 1m²에</span>` + [[0, "0"], [1, "1"], [5, "5"], [15, "15마리"]].map(([v, t]) => lg(disc(RAD.urc(v), css("--urchin")), t)).join("");
    if (layer === "sst") legend = `<span class="lg-t">${YR.base} 평년보다</span>` + lg(disc(RAD.sst(1), css("--warm"), .85), "+1 ℃") + lg(disc(RAD.sst(2), css("--warm"), .85), "+2") + lg(disc(RAD.sst(1), css("--cool")), "−1");
  }
  if (yr != null && layer !== "sst" && dot !== "ring") { const k = $("#map svg").getBoundingClientRect().width / VW; legend += `<span class="lg lg-own"><svg width="${(5.2 * k + 3).toFixed(1)}" height="${(5.2 * k + 3).toFixed(1)}" aria-hidden="true"><circle cx="${2.6 * k + 1.5}" cy="${2.6 * k + 1.5}" r="${2.6 * k}" fill="none" stroke="${css("--ink-4")}" stroke-width="1.5"/></svg>그해 조사 없음</span>`; }
  if (yr == null && layer !== "site") sub = "점은 2017–23 평균";
  document.querySelectorAll(".map-key, .map-caption").forEach(box => {
    box.querySelector(".map-key-n").textContent = line;
    const i = box.querySelector(".mk-line i"); i.className = layer === "site" ? dot : "off";
    box.querySelector(".mk-sub").textContent = sub;
    box.querySelector(".mk-legend").innerHTML = legend;
  });
}
function sayYear() {
  const yr = yearSel, name = LAYERS.find(l => l[0] === layer)[1];
  if (yr == null) { $("#yr-live").textContent = `전체 기간, 점은 ${name}${layer === "site" ? "" : " 2017–2023년 평균"}`; return; }
  if (layer === "sst") { $("#yr-live").textContent = `${yr}년, 점은 수온. 조사 지점 40곳 모두 위성 자료.`; return; }
  const cnt = surveyedSeas(yr);
  $("#yr-live").textContent = `${yr}년, 점은 ${name}. 조사한 곳: ${cnt.filter(c => c[1]).map(([k, c]) => `${k} ${c}곳`).join(", ")}` + (cnt.some(c => !c[1]) ? `. ${cnt.filter(c => !c[1]).map(c => c[0]).join(", ")}는 조사 없음.` : ".");
}
function yearTip(f) {
  const yr = yearSel, row = siteRow(f.s.code, yr), t = sstOf(f.s.code, yr);
  const head = `<h3>${f.s.name}<span>${f.s.sea}</span></h3>`, temp = `<dt>수온, 평년보다</dt><dd>${sgn(t, 1)} ℃</dd>`;
  if (!row) return head + `<p class="meta">${yr}년에는 조사하지 않았다</p><dl>${temp}</dl><p class="note">조사한 해 ${f.years}<br>${SST_NOTE}</p>`;
  const [, n, months, alg, cca, urc] = row;
  if (BLANK_BC) return head + `<p class="meta">${yr}년 ${months}월 · 조사 ${n}회</p><dl><dt>해조가 바위를 덮은 비율</dt><dd class="bc">B 담당</dd><dt>성게 1m²에</dt><dd class="bc">C 담당</dd>${temp}</dl><p class="note">${SST_NOTE}</p>`;
  return head + `<p class="meta">${yr}년 ${months}월 · 조사 ${n}회</p>`
    + `<dl><dt>해조가 바위를 덮은 비율</dt><dd>${alg.toFixed(0)}%</dd>`
    + (cca >= 1 ? `<dt>석회조류(갯녹음이면 늘어남)</dt><dd>${cca.toFixed(1)}%</dd>` : "")
    + `<dt>성게 1m²에</dt><dd>${urc.toFixed(1)}마리</dd>${temp}</dl>`
    + `<p class="note">${alg > 100 ? "해조가 겹쳐 자라 100%를 넘음<br>" : ""}${SST_NOTE}</p>`;
}
function yearSay(f) {
  const yr = yearSel, row = siteRow(f.s.code, yr), t = sstOf(f.s.code, yr);
  const temp = `수온 평년보다 ${t >= 0 ? "높음" : "낮음"} ${Math.abs(t).toFixed(1)}도`;
  if (!row) return `${f.s.name}, ${f.s.sea}. ${yr}년에는 조사하지 않았다. ${temp}.`;
  if (BLANK_BC) return `${f.s.name}, ${f.s.sea}. ${yr}년 조사 ${row[1]}회. ${temp}. 해조와 성게 값은 비워 둔 판.`;
  return `${f.s.name}, ${f.s.sea}. ${yr}년 조사 ${row[1]}회. 해조가 바위를 덮은 비율 ${row[3].toFixed(0)}%, 성게 1제곱미터에 ${row[5].toFixed(1)}마리, ${temp}.`;
}

function paintControls() {
  const all = sea === ALL;
  document.body.classList.toggle("view-all", all);
  document.querySelectorAll("#seg button").forEach(b => { const on = b.dataset.sea === sea; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
  document.querySelectorAll(".map-btn").forEach(b => b.setAttribute("aria-pressed", b.dataset.sea === sea));
  paintDots();
  const T = DATA.tank, st = all ? sum(SEAS.map(k => T[k].stations)) : T[sea].stations, sv = all ? sum(SEAS.map(k => T[k].surveys)) : T[sea].surveys;
  $("#sea-live").textContent = all ? `네 해역 종합: 조사 지점 ${st}곳, 조사 ${sv}회` : `${sea}: 조사 지점 ${st}곳, 조사 ${sv}회(2017–2023), ${YEARS_NOTE[sea]}`;
  paintKey(st);
  const N = DATA.n;
  $("#p1-n").innerHTML = all ? `<b>n</b> 네 해역 관측 지점 ${sum(SEAS.map(k => N.sst[k]))}곳` : `<b>n</b> ${sea} 관측 지점 ${N.sst[sea]}곳`;
  $("#p4-n").innerHTML = all ? `<b>n</b> 정선 ${sum(SEAS.map(k => N.transp[k]))}곳 · 측정망 ${sum(SEAS.map(k => N.nemo[k]))}곳` : `<b>n</b> 정선 ${N.transp[sea]}곳 · 측정망 ${N.nemo[sea]}곳`;
}

