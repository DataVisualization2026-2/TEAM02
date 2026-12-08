/* ---------- Reef rock: the stepped wall drawn as stone, in the rock's three greys only ----------
   The skeleton is the data's, as before: from the tank's left edge the rock slopes down to a face at each surveyed depth,
   where that depth's bars start, then out to its foot on the floor. simplex-noise roughens the edge between the faces
   (never where a bar meets it); blobs makes the stones set in the wall and the boulders at its foot.
   Seeded by the sea's name, so a sea keeps the same rock on every redraw. */
function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return () => { h = (h + 0x6D2B79F5) | 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
// the same options give the same rock, so a pick that returns to a size already drawn reuses it
function reefRock(o) {
  const key = JSON.stringify(o), memo = reefRock.memo || (reefRock.memo = new Map());
  if (!memo.has(key)) { if (memo.size > 40) memo.clear(); memo.set(key, drawRock(o)); }
  return memo.get(key);
}
function drawRock(o) {
  const { id, seed, x0, top, faces, foot, floor, u, stone, clear } = o;
  const f = v => v.toFixed(1), P = q => f(q[0]) + "," + f(q[1]), LIT = css("--rock-lit"), ROCK = css("--rock"), DEEP = css("--rock-deep");
  const noise = SimplexNoise.createNoise2D(seeded(seed)), amp = o.amp * u;
  const blob = (key, size, extraPoints, randomness) => blobs2.svgPath({ seed: seed + ":" + key, extraPoints, randomness, size }).replace(/-?\d+\.\d+/g, m => (+m).toFixed(1));   // blobs gives 15 decimals; a tenth of a pixel is plenty
  // the outline, walked down from the top in ~3-unit steps; noise pushes it sideways, fading out over 5 units next to a bar
  // (each face is at least as tall as its bar and sits 1 unit under the bar's start, so bar and rock always meet) and over the first 8 units from the tank's edge
  const sk = [[x0, top]]; faces.forEach(q => sk.push([q.x + u, Math.min(q.y0, q.b0)], [q.x + u, Math.max(q.y1, q.b1)])); sk.push([foot, floor]);
  const free = y => { let m = 1; for (const q of faces) m = Math.min(m, (y < q.b0 ? q.b0 - y : y > q.b1 ? y - q.b1 : 0) / (5 * u)); return m * m * (3 - 2 * m); };
  const pts = []; let run = 0;
  for (let i = 0; i < sk.length - 1; i++) {
    const [ax, ay] = sk[i], [bx, by] = sk[i + 1], len = Math.hypot(bx - ax, by - ay); if (len < .5) continue;
    const n = Math.max(1, Math.round(len / (3 * u))), up = Math.max(0, bx - ax) / len;   // up: how far this stretch faces the light from above
    for (let k = pts.length ? 1 : 0; k <= n; k++) {
      const r = k / n, px = ax + (bx - ax) * r, py = ay + (by - ay) * r, a = (run + len * r) / u;
      const d = amp * (.75 * noise(a / 20, 0) + .25 * noise(a / 6, 7)) * free(py) * Math.min(1, a / 8);
      pts.push([Math.max(x0, px + d), py, up]);
    }
    run += len;
  }
  const body = "M" + pts.map(P).join("L") + ` L${f(x0)},${f(floor)} Z`;
  const edgeAt = y => { for (const q of pts) if (q[1] >= y) return q[0]; return foot; };   // the outline only ever goes down
  // facets: a lit band under each stretch that faces up (the ledges), a shaded band inside each stretch that faces the water;
  // band widths wander with the noise so they read as broken stone, not a stroke
  let lit = "", dark = "";
  const band = (run, up) => {
    const back = run.map((q, i) => { const th = o.band * u * (up ? 1 : 1.2) * (1 + .45 * noise(i / 3, up ? 31 : 53)); return up ? [q[0] - th * .35, q[1] + th] : [q[0] - th, q[1] + th * .15]; });
    const d = "M" + run.map(P).join("L") + "L" + back.reverse().map(P).join("L") + "Z";
    if (up) lit += d; else dark += d;
  };
  const faceUp = i => pts[i][2] > .45;   // the stretch that ends at point i
  for (let i = 2, start = 0; i <= pts.length; i++) if (i === pts.length || faceUp(i) !== faceUp(start + 1)) { band(pts.slice(start, i), faceUp(start + 1)); start = i - 1; }
  // mottling: broad blobs a shade lighter or darker than the rock, in rows, every other row shifted
  let stones = "";
  for (let row = 0, yy = top - stone * .4; yy < floor; row++, yy += stone * .6) {
    const right = edgeAt(Math.min(floor, yy + stone * .5));
    for (let col = 0, xx = x0 - stone * .5 + (row % 2) * stone * .5; xx < right - stone * .2; col++, xx += stone * .95) {
      const r = seeded(`${seed}:${row}:${col}`), sz = stone * (.75 + r() * .45), dx = (r() - .5) * stone * .2, dy = (r() - .5) * stone * .15;
      stones += `<path transform="translate(${f(xx + dx)},${f(yy + dy)})" d="${blob(row + "." + col, sz, 3 + Math.floor(r() * 3), 8)}" fill="${r() < .5 ? LIT : DEEP}" fill-opacity="${(.12 + r() * .14).toFixed(2)}"/>`;
    }
  }
  // grain: a speck in about four of every ten 10-unit cells
  let grain = ""; const g = 10 * u;
  for (let j = 0; top + j * g < floor; j++) for (let i = 0; x0 + i * g < edgeAt(top + j * g); i++) {
    const r = seeded(`${seed}~${i}:${j}`); if (r() > .4) continue;
    grain += `<circle cx="${f(x0 + (i + r()) * g)}" cy="${f(top + (j + r()) * g)}" r="${f((.5 + r() * .5) * u)}" fill="${r() < .5 ? LIT : DEEP}" fill-opacity=".55"/>`;
  }
  // boulders at the foot, half sunk in the sand (drawn over them later), never up into the deepest bar; the big one in front
  let rocks = ""; const B = Math.min(stone * o.boulder, (floor - clear) / .8);
  [[.85, .48], [.25, .68], [-.6, 1]].forEach(([dx, k], i) => {
    const sz = B * k; if (sz < 6 * u) return;
    rocks += `<path transform="translate(${f(foot + dx * B)},${f(floor - sz * .8)})" d="${blob("foot" + i, sz, 4, 5)}" fill="url(#${id}-b)" stroke="${DEEP}" stroke-opacity=".45" stroke-width="${f(.8 * u)}"/>`;
  });
  return `<defs><linearGradient id="${id}-g" gradientUnits="userSpaceOnUse" x1="0" y1="${f(top)}" x2="0" y2="${f(floor)}"><stop offset="0" stop-color="${ROCK}"/><stop offset="1" stop-color="${DEEP}"/></linearGradient>`
    + `<radialGradient id="${id}-b" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="${LIT}"/><stop offset=".5" stop-color="${ROCK}"/><stop offset="1" stop-color="${DEEP}"/></radialGradient>`
    + `<clipPath id="${id}-c"><path d="${body}"/></clipPath></defs>`
    + `<g class="rock"><path d="${body}" fill="url(#${id}-g)"/><g clip-path="url(#${id}-c)">${stones}${grain}`
    + `<path d="${dark}" fill="${DEEP}" fill-opacity=".5"/><path d="${lit}" fill="${LIT}" fill-opacity=".8"/></g>${rocks}</g>`;
}

/* ---------- Tank: the selected sea as one water column ---------- */
function drawTank() {
  const el = $("#tank"); const [W, H] = size(el); const u = unit();
  const t = DATA.tank[sea]; const trend = DATA.sst_trend[sea];
  const [lOld, lNew] = t.light; const deepest = t.strata[t.strata.length - 1].d;
  const maxD = Math.max(10, Math.ceil((Math.max(deepest, lOld) + 2) / 5) * 5);
  const narrow = W < 520;
  const top = 40 * u, floor = H - 50 * u;
  const y = scale(0, maxD, top + 8 * u, floor - 8 * u);
  const left = 56 * u, wallW = Math.min(64 * u, W * .12);
  const barMax = (W - left - wallW) * (narrow ? .3 : W > 680 ? .44 : .36);
  const bx = scale(0, 100, 0, barMax);
  const labelX = left + wallW + barMax + 22 * u;
  const fl = Math.max(18, 16.8 * u), fsm = Math.max(15, 13.76 * u), lh = fl * 1.25, lh2 = fsm * 1.3;
  let s = svgOpen(W, H, `${sea} 물기둥 단면: 수면 수온 최근 10년이 평년보다 ${sgn(recent(sea), 1)}℃, 빛 깊이 ${lOld}m에서 ${lNew}m, ` + (BLANK_BC ? "해조와 성게 자리는 비워 둠" : `성게 1㎡에 평균 ${t.urchin_mean}마리`));
  s += `<defs><linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${css("--water-top")}"/><stop offset=".45" stop-color="${css("--water-mid")}"/><stop offset="1" stop-color="${css("--water-deep")}"/></linearGradient></defs>`;
  s += `<rect x="${left}" y="${top}" width="${W - left}" height="${floor - top}" fill="url(#water)"/>`;
  // light through the surface: a faint caustic net that fades with depth (decoration, inside the water only)
  const causH = (floor - top) * .5, cw2 = 120 * u, ch2 = 64 * u;
  s += `<defs><pattern id="caus" width="${cw2}" height="${ch2}" patternUnits="userSpaceOnUse" patternTransform="scale(${u})"><path d="M0 18 Q18 8 36 17 T72 13 T120 18 M0 50 Q22 40 42 49 T84 45 T120 50 M36 17 Q28 33 42 49 M72 13 Q90 28 84 45 M120 18 Q112 34 120 50 M0 18 Q8 34 0 50 M42 49 Q50 58 46 64 M84 45 Q76 56 80 64 M46 0 Q40 8 36 17 M80 0 Q74 6 72 13" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"/></pattern>`
    + `<linearGradient id="caus-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".38"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>`
    + `<mask id="caus-mask"><rect x="${left}" y="${top}" width="${W - left}" height="${causH}" fill="url(#caus-fade)"/></mask></defs>`;
  s += `<g mask="url(#caus-mask)"><g class="caustic"><rect x="${left - 40 * u}" y="${top}" width="${W - left + 80 * u}" height="${causH}" fill="url(#caus)"/></g></g>`;
  for (let d = 0; d <= maxD; d += 5) {
    s += `<line x1="${left}" x2="${W}" y1="${y(d)}" y2="${y(d)}" stroke="#FFFFFF" stroke-opacity=".14"/>`;
    s += `<text x="${left - 8 * u}" y="${y(d) + 5 * u}" text-anchor="end" class="t-axis">${d} m</text>`;
  }
  // surface: warming band
  s += `<rect x="${left}" y="${top}" width="${W - left}" height="${10 * u}" fill="${css("--warm")}"/>`;
  s += `<text x="${left}" y="${top - 10 * u}" class="t-strong fs-l">수면 수온 ${narrow ? "" : "최근 10년 "}평년보다 <tspan fill="${css("--warm-ink")}" font-weight="800">${sgn(recent(sea), 1)} ℃</tspan></text>`;
  // light: how deep light reaches (Secchi), 1966–75 dashed, recent solid
  const yo = y(lOld), yn = y(lNew);
  s += `<line x1="${left}" x2="${labelX - 10 * u}" y1="${yo}" y2="${yo}" stroke="#FFF6C9" stroke-width="2" stroke-dasharray="7 6" opacity=".8"/>`;
  s += `<g class="glide" style="--from:${(yo - yn).toFixed(1)}px"><line x1="${left}" x2="${labelX - 10 * u}" y1="${yn}" y2="${yn}" stroke="#FFF6C9" stroke-width="3.5"/></g>`;
  // reef wall stepping down to each surveyed depth, drawn as stone; each depth's bars start on its face
  const wx = i => left + wallW * (0.5 + i * 0.25);
  let gap = Infinity; for (let i = 1; i < t.strata.length; i++) gap = Math.min(gap, y(t.strata[i].d) - y(t.strata[i - 1].d));
  const bh = Math.min((W > 680 ? 22 : 16) * u, gap * .6), last = t.strata[t.strata.length - 1].d;
  s += reefRock({ id: "rk", seed: sea, x0: left, top: y(t.strata[0].d) - 26 * u, faces: t.strata.map((st, i) => ({ x: wx(i), y0: y(st.d) - 4 * u, y1: y(st.d) + 16 * u, b0: y(st.d) - bh / 2, b1: y(st.d) + bh / 2 })),
    foot: left + wallW * 1.1, floor, u, amp: 6, band: 6, stone: wallW * .55, boulder: 1.3, clear: y(last) + bh / 2 + 6 * u });
  // bubbles: rise once from the foot of the reef when a sea is picked with the pointer (behind the bars)
  const rise = -(floor - top - 24 * u);
  [[1.25, 3.2, 0], [1.6, 2.4, 60], [1.4, 4, 110], [1.85, 2.8, 160], [1.15, 2.2, 200]].forEach(([fx, r, delay]) => {
    s += `<circle class="bubble" cx="${(left + wallW * fx).toFixed(1)}" cy="${(floor - 8 * u).toFixed(1)}" r="${(r * u).toFixed(1)}" fill="#FFFFFF" fill-opacity=".25" stroke="#FFFFFF" stroke-width="${(1.2 * u).toFixed(1)}" style="--rise:${rise.toFixed(1)}px;animation-delay:${delay}ms"/>`;
  });
  // seaweed at surveyed depths: stacked cover bars (bh is set with the rock)
  const labs = [];
  t.strata.forEach((st, i) => {
    const x0 = wx(i), by = y(st.d) - bh / 2;
    let x = x0, g = `<g class="grow" style="animation-delay:${i * 70}ms">`;
    if (BLANK_BC) {
      x = x0 + barMax * .5;
      s += `<rect x="${x0.toFixed(1)}" y="${by.toFixed(1)}" width="${(barMax * .5).toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="none" stroke="#FFFFFF" stroke-opacity=".75" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      labs.push({ want: y(st.d), from: x + 4 * u, l1: `${st.d} m · 해조: B 담당`, l2: "" });
      return;
    }
    for (const [k, c] of [["brown", "--brown"], ["red", "--red"], ["green", "--green"], ["cca", "--cca"]]) {
      const w = bx(st[k]); if (w > 0.5) { g += `<rect x="${x.toFixed(1)}" y="${by.toFixed(1)}" width="${w.toFixed(1)}" height="${bh.toFixed(1)}" fill="${css(c)}"/>`; x += w; }
    }
    s += g + `</g>`;
    const tot = st.brown + st.red + st.green;
    labs.push({ want: y(st.d), from: x + 4 * u, l1: `${st.d} m · 해조 ${tot.toFixed(0)}%`, l2: st.cca >= 1 ? `석회조류 ${st.cca.toFixed(1)}%` : "" });
  });
  labs.push({ want: yn, light: true, l1: `${narrow ? "빛 깊이" : "빛이 닿는 깊이"} ${lNew.toFixed(1)} m`, l2: `1966–75년 ${lOld.toFixed(1)} m` });
  // one label column beside the bars: keep the depth order, push apart so nothing overlaps, then pull back inside the water
  labs.forEach(l => { l.h = l.l2 ? lh + lh2 : lh; l.top = l.want - fl * .62; });
  labs.sort((a, b) => a.want - b.want);
  const minTop = top + 14 * u, maxBottom = floor - 4 * u;
  if (labs.reduce((a, l) => a + l.h + 2 * u, 0) > maxBottom - minTop) labs.forEach(l => { if (!l.light) { l.l2 = ""; l.h = lh; } });
  labs.forEach((l, i) => { l.top = Math.max(l.top, minTop, i ? labs[i - 1].top + labs[i - 1].h + 2 * u : -Infinity); });
  for (let i = labs.length - 1; i >= 0; i--) { const lim = i === labs.length - 1 ? maxBottom : labs[i + 1].top - 2 * u; if (labs[i].top + labs[i].h > lim) labs[i].top = lim - labs[i].h; }
  labs.forEach(l => {
    const b1 = l.top + fl * .9, mid = l.top + fl * .62;
    if (!l.light) s += `<path d="M${l.from.toFixed(1)},${l.want.toFixed(1)} L${(labelX - 12 * u).toFixed(1)},${l.want.toFixed(1)} L${(labelX - 4 * u).toFixed(1)},${mid.toFixed(1)}" fill="none" stroke="#FFFFFF" stroke-opacity=".7" stroke-width="1.5"/>`;
    else if (Math.abs(mid - l.want) > 6 * u) s += `<path d="M${(labelX - 14 * u).toFixed(1)},${l.want.toFixed(1)} L${(labelX - 4 * u).toFixed(1)},${mid.toFixed(1)}" fill="none" stroke="#FFF6C9" stroke-width="1.5"/>`;
    s += `<text x="${labelX}" y="${b1.toFixed(1)}" class="t-water-strong halo fs-l">${l.l1}</text>`;
    if (l.l2) s += `<text x="${labelX}" y="${(b1 + lh2).toFixed(1)}" class="t-water halo fs-s">${l.l2}</text>`;
  });
  // floor with a 1 m² quadrat of urchins
  s += `<rect x="${left}" y="${floor}" width="${W - left}" height="${H - floor}" fill="#CFC7B4"/>`;
  const qw = Math.min(140 * u, W * .3), qh = 32 * u, qx = W - qw - 12 * u, qy = floor + (H - floor - qh) / 2;
  s += `<rect x="${qx}" y="${qy}" width="${qw}" height="${qh}" fill="none" stroke="${css("--ink")}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
  if (BLANK_BC) {
    s += `<text x="${qx + qw / 2}" y="${qy + qh / 2 + 5 * u}" text-anchor="middle" class="t-sand fs-s">C 담당</text>`;
    s += `<text x="${left + 8 * u}" y="${floor + 22 * u}" class="t-strong fs-l">${narrow ? "" : "바닥 "}1㎡에 성게: C 담당</text>`;
    el.innerHTML = s + `</svg>`; return;
  }
  const n = Math.round(t.urchin_mean);
  for (let i = 0; i < Math.min(n, 5); i++) s += `<circle class="settle" style="animation-delay:${120 + i * 60}ms" cx="${qx + qw * (0.14 + i * 0.18)}" cy="${qy + qh / 2}" r="${8.5 * u}" fill="${css("--urchin")}"/>`;
  if (n === 0) s += `<text x="${qx + qw / 2}" y="${qy + qh / 2 + 5 * u}" text-anchor="middle" class="t-sand fs-s">거의 없음</text>`;
  s += `<text x="${left + 8 * u}" y="${floor + 22 * u}" class="t-strong fs-l">${narrow ? "" : "바닥 "}1㎡에 성게 ${t.urchin_mean}마리</text>`;
  s += `<text x="${left + 8 * u}" y="${floor + 42 * u}" class="t-sand fs-s">조사의 ${Math.round(t.urchin_zero * 100)}%는 0마리</text>`;
  el.innerHTML = s + `</svg>`;
}

/* ---------- The answer, read off the four strands ---------- */
function paintLede() {
  const all = sea === ALL, ks = all ? SEAS : [sea];
  const warm = ks.filter(k => DATA.sst_trend[k][1] > 0).length, murky = ks.filter(k => DATA.clarity_trend[k][2] < 0).length, n = ks.length;
  const who = c => c === n ? (all ? "네 해역 모두 바다가" : `${sea} 바다는`) : "일부 해역에서 바다가";
  const s1 = warm && murky && warm === murky ? `${who(warm)} 따뜻해지고 탁해졌다.` : [warm ? `${who(warm)} 따뜻해졌다.` : "", murky ? `${who(murky)} 탁해졌다.` : ""].join(" ").trim() || "수온과 물 맑기는 뚜렷하게 바뀌지 않았다.";
  $("#tank-title").textContent = s1; // the urchin sentence was dropped (2026-12-08 user)
}

/* ---------- Overview: the four tanks in a row, one depth scale ---------- */
function drawTanks() {
  const el = $("#tank"); const [W, H] = size(el); const u = unit();
  const cols = W < 560 && H > W * .9 ? 2 : 4, rows = 4 / cols;
  const maxD = Math.max(10, Math.ceil((Math.max(...SEAS.map(k => { const t = DATA.tank[k]; return Math.max(t.strata[t.strata.length - 1].d, t.light[0]); })) + 2) / 5) * 5);
  const left = 44 * u, gapX = 14 * u, gapY = 22 * u;
  const tw = (W - left - gapX * (cols - 1)) / cols, cellH = (H - gapY * (rows - 1)) / rows;
  let s = svgOpen(W, H, `네 해역 물기둥 비교: ${SEAS.map(k => `${k} 수온 최근 10년이 평년보다 ${sgn(recent(k), 1)}℃, 빛 깊이 ${DATA.tank[k].light[1]}m` + (BLANK_BC ? "" : `, 성게 1㎡에 ${DATA.tank[k].urchin_mean}마리`)).join("; ")}` + (BLANK_BC ? ". 해조와 성게 자리는 비워 둠" : ""));
  s += `<defs><linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${css("--water-top")}"/><stop offset=".45" stop-color="${css("--water-mid")}"/><stop offset="1" stop-color="${css("--water-deep")}"/></linearGradient></defs>`;
  SEAS.forEach((k, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x0 = left + col * (tw + gapX), cy0 = row * (cellH + gapY);
    const top = cy0 + 34 * u, floor = cy0 + cellH - 40 * u;
    const y = scale(0, maxD, top + 10 * u, floor - 8 * u);
    const t = DATA.tank[k]; const [lOld, lNew] = t.light;
    if (col === 0) for (let d = 0; d <= maxD; d += 5) s += `<text x="${left - 6 * u}" y="${y(d) + 5 * u}" text-anchor="end" class="t-axis">${d} m</text>`;
    s += `<g class="tank-pick" data-sea="${k}"><title>${k} 자세히 보기</title>`;
    s += `<rect x="${x0}" y="${top}" width="${tw}" height="${floor - top}" fill="url(#water)"/>`;
    for (let d = 5; d <= maxD; d += 5) s += `<line x1="${x0}" x2="${x0 + tw}" y1="${y(d)}" y2="${y(d)}" stroke="#FFFFFF" stroke-opacity=".14"/>`;
    s += `<rect x="${x0}" y="${top}" width="${tw}" height="${8 * u}" fill="${css("--warm")}"/>`;
    s += `<text x="${x0}" y="${top - 10 * u}" class="t-strong fs-l">${k} <tspan fill="${css("--warm-ink")}" font-weight="800">${sgn(recent(k), 1)} ℃</tspan></text>`;
    const yo = y(lOld), yn = y(lNew);
    s += `<line x1="${x0}" x2="${x0 + tw}" y1="${yo}" y2="${yo}" stroke="#FFF6C9" stroke-width="2" stroke-dasharray="7 6" opacity=".8"/>`;
    s += `<g class="glide" style="--from:${(yo - yn).toFixed(1)}px"><line x1="${x0}" x2="${x0 + tw}" y1="${yn}" y2="${yn}" stroke="#FFF6C9" stroke-width="3.5"/></g>`;
    const wallW = Math.min(32 * u, tw * .21), wx = j => x0 + wallW * (0.5 + j * 0.25);   // wider than the old 24 / 16%, so the stone reads as rock
    let gap = Infinity; for (let j = 1; j < t.strata.length; j++) gap = Math.min(gap, y(t.strata[j].d) - y(t.strata[j - 1].d));
    const bh = Math.min(14 * u, gap * .55), bx = scale(0, 100, 0, (tw - wallW) * .58);
    s += reefRock({ id: "rk" + i, seed: k, x0, top: y(t.strata[0].d) - 22 * u, faces: t.strata.map((st, j) => ({ x: wx(j), y0: y(st.d) - 4 * u, y1: y(st.d) + 12 * u, b0: y(st.d) - bh / 2, b1: y(st.d) + bh / 2 })),
      foot: x0 + wallW * 1.1, floor, u, amp: 4, band: 3.5, stone: Math.max(10 * u, wallW * .75), boulder: 1.25, clear: y(t.strata[t.strata.length - 1].d) + bh / 2 + 5 * u });
    if (BLANK_BC) {
      const ya = y(t.strata[0].d) - bh / 2 - 4, yb = y(t.strata[t.strata.length - 1].d) + bh / 2 + 4;
      s += `<rect x="${wx(0).toFixed(1)}" y="${ya.toFixed(1)}" width="${((tw - wallW) * .3).toFixed(1)}" height="${(yb - ya).toFixed(1)}" rx="4" fill="none" stroke="#FFFFFF" stroke-opacity=".75" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    } else t.strata.forEach((st, j) => {
      let x = wx(j), g = `<g class="grow" style="animation-delay:${j * 70}ms">`;
      for (const [key, c] of [["brown", "--brown"], ["red", "--red"], ["green", "--green"], ["cca", "--cca"]]) { const w = bx(st[key]); if (w > 0.5) { g += `<rect x="${x.toFixed(1)}" y="${(y(st.d) - bh / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${bh.toFixed(1)}" fill="${css(c)}"/>`; x += w; } }
      // overview: bars only. A per-tank seaweed number would either fall outside the 해조 strand's range (2017–23 means) or mix periods with the bars (2015–23 means); the per-depth numbers are in each sea's tank
      s += g + `</g>`;
    });
    // the light label sits above its line, or below it when a seaweed label is closer above
    const barYs = t.strata.map(st => y(st.d) + 5 * u), above = yn - 7 * u, below = yn + 19 * u;
    const clear = yy => Math.min(...barYs.map(b => Math.abs(b - yy)));
    const first = clear(above) >= 16 * u || clear(above) >= clear(below);
    s += `<text x="${x0 + tw - 2 * u}" y="${(first ? above : below).toFixed(1)}" data-alt="${(first ? below : above).toFixed(1)}" data-on="${(yn + 5 * u).toFixed(1)}" data-top="${top.toFixed(1)}" data-floor="${floor.toFixed(1)}" data-x0="${x0.toFixed(1)}" data-x1="${(x0 + tw).toFixed(1)}" text-anchor="end" class="t-water-strong halo fs-s light-tag">빛 ${lNew.toFixed(1)} m</text>`;
    s += `<rect x="${x0}" y="${floor}" width="${tw}" height="${cy0 + cellH - floor}" fill="#CFC7B4"/>`;
    const n = BLANK_BC ? 0 : Math.min(5, Math.round(t.urchin_mean));
    for (let j = 0; j < n; j++) s += `<circle class="settle" style="animation-delay:${120 + j * 60}ms" cx="${x0 + tw - 10 * u - j * 14 * u}" cy="${floor + 13 * u}" r="${5 * u}" fill="${css("--urchin")}"/>`;
    s += `<text x="${x0 + 6 * u}" y="${floor + 32 * u}" data-w="${(tw - 10 * u).toFixed(1)}" data-short="${BLANK_BC ? "C 담당" : `성게 ${t.urchin_mean}/㎡`}" class="t-strong fs-s urchin-tag">${BLANK_BC ? "성게: C 담당" : `성게 ${t.urchin_mean}마리/㎡`}</text>`;
    s += `<rect class="pick-frame" x="${x0 - 1.5}" y="${top - 1.5}" width="${tw + 3}" height="${cy0 + cellH - top + 3}"/></g>`;
  });
  el.innerHTML = s + `</svg>`;
  // narrow or short tanks, measured after drawing, so no two labels touch:
  // a seaweed number that would touch an earlier one stays a bar only (the first, "해조 N%", always stays);
  // the light label tries above, below and on its line, first as "빛 12.3 m", then "12.3 m"; failing both, the numbers it covers give way
  // a text box carries ~4px of descent and leading, so vertical overlaps that small are allowed; side by side needs a 3px gap
  const clash = (a, b) => Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > -3 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 4;
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), stops = [[0, hex(css("--water-top"))], [.45, hex(css("--water-mid"))], [1, hex(css("--water-deep"))]];
  const waterAt = f => { const k = f <= .45 ? 0 : 1, [f0, c0] = stops[k], [f1, c1] = stops[k + 1], r = Math.max(0, Math.min(1, (f - f0) / (f1 - f0))); return `rgb(${c0.map((v, i) => Math.round(v + (c1[i] - v) * r)).join(",")})`; };
  el.querySelectorAll(".tank-pick").forEach(g => {
    const kept = [];
    g.querySelectorAll(".weed-tag").forEach(w => { const b = w.getBBox(); if (kept.some(k => clash(b, k.b))) w.remove(); else kept.push({ w, b }); });
    const lt = g.querySelector(".light-tag"), tries = [lt.getAttribute("y"), lt.dataset.alt, lt.dataset.on];
    const fit = list => tries.some(yy => { lt.setAttribute("y", yy); const a = lt.getBBox(); return !list.some(k => clash(a, k.b)); });
    if (!fit(kept)) { lt.textContent = lt.textContent.replace("빛 ", ""); if (!fit(kept)) { lt.textContent = "빛 " + lt.textContent; if (!fit(kept.slice(0, 1))) lt.setAttribute("y", tries[0]); const a = lt.getBBox(); kept.slice(1).forEach(k => { if (clash(a, k.b)) k.w.remove(); }); } }
    // a patch of the water's own colour under the light label: its own line (when it sits on it) or the 1966–75 line never runs through the text
    { const a = lt.getBBox(), x = Math.max(+lt.dataset.x0, a.x - 3), w = Math.min(+lt.dataset.x1, a.x + a.width + 3) - x;
      lt.insertAdjacentHTML("beforebegin", `<rect x="${x.toFixed(1)}" y="${(a.y + 2).toFixed(1)}" width="${w.toFixed(1)}" height="${(a.height - 4).toFixed(1)}" rx="3" fill="${waterAt(((a.y + a.height / 2) - +lt.dataset.top) / (+lt.dataset.floor - +lt.dataset.top))}"/>`); }
    const ut = g.querySelector(".urchin-tag"); if (ut.getComputedTextLength() > +ut.dataset.w) ut.textContent = ut.dataset.short;
  });
}

