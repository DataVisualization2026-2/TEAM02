function render() {
  paintControls(); paintLede(); if (sea === ALL) drawTanks(); else drawTank(); drawSST(); drawWater(); drawReport();
  // the index repeats the plates' big numbers without their tags; 해조 and 성게 come from figures 8 and 11
  paintStrands();
  endClaims();
}
// one ripple pair from the picked sea's chip; 종합 sends one ring from each sea, 70 ms apart like the tanks' bars
function paintRipples() {
  const g = document.getElementById("ripples"); if (!g) return;
  const ks = sea === ALL ? SEAS : [sea];
  g.innerHTML = ks.map((k, i) => (sea === ALL ? [i * 70] : [0, 160]).map(d => `<circle class="ripple" cx="${MAP_POS[k][0]}" cy="${MAP_POS[k][1]}" r="64" style="animation-delay:${d}ms"/>`).join("")).join("");
}
// redraw with the refill playing (deco: with the ripple and the sway); the classes go after 1.2 s
function refill(deco) {
  document.body.classList.remove("anim", "deco");
  void document.body.offsetWidth; document.body.classList.add("anim");
  if (deco) { document.body.classList.add("deco"); paintRipples(); }
  render();
  clearTimeout(choose.t); choose.t = setTimeout(() => document.body.classList.remove("anim", "deco"), 1200);
}
function choose(s, user, deco) {
  if (s === sea && user) return;
  sea = s;
  if (user) { refill(deco); history.replaceState(null, "", "#" + encodeURIComponent(sea)); }
  else { document.body.classList.remove("anim", "deco"); render(); }
}

buildControls();
// the sticky bar's height sets the first screen and where a strand lands when scrolled to
const setBar = () => document.documentElement.style.setProperty("--bar-h", $(".topbar").offsetHeight + "px");
setBar(); new ResizeObserver(setBar).observe($(".topbar"));
render();
// the strand index: scroll to that strand's chart and hand it focus; the address keeps the sea
document.querySelectorAll(".strand").forEach(a => a.addEventListener("click", e => {
  e.preventDefault();
  const target = document.getElementById(a.dataset.go);
  target.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  target.focus({ preventScroll: true });
}));
const ro = new ResizeObserver(() => { const a = document.body.classList.contains("anim"); document.body.classList.remove("anim"); render(); if (a) document.body.classList.add("anim"); });
document.querySelectorAll(".chart, #tank").forEach(el => ro.observe(el));
if (document.fonts) document.fonts.ready.then(render);
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove("booting")));
// the first view fills once, as if its sea had just been picked: after the fonts and the first frames have settled (they redraw),
// and only if the tank is on screen (a reload that lands lower down stays still)
Promise.all([document.fonts ? document.fonts.ready : 0, new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))]).then(() => requestAnimationFrame(() => {
  const r = $("#tank").getBoundingClientRect();
  if (r.bottom > 0 && r.top < innerHeight) refill(true);
}));
// reaching the seabed: the weed sways once per visit
if ("IntersectionObserver" in window) {
  const bed = $(".seabed"), io = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect(); bed.classList.add("sway"); setTimeout(() => bed.classList.remove("sway"), 1200);
  }, { threshold: .5 });
  io.observe(bed);
}
addEventListener("hashchange", () => { const h = decodeURIComponent(location.hash.slice(1)); if (VIEWS.includes(h)) choose(h, true); });
// overview tanks open their sea; the wordmark returns to the top
$("#tank").addEventListener("click", e => { const g = e.target.closest(".tank-pick"); if (g) choose(g.dataset.sea, true, true); });
$("#home").addEventListener("click", e => { e.preventDefault(); scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });
const dlg = $("#sources");
$("#open-sources").addEventListener("click", () => dlg.showModal());
$("#close-sources").addEventListener("click", () => dlg.close());
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
