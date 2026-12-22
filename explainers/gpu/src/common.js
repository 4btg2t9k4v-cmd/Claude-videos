const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)");
const S = solidSvg, L = lineSvg, D = dotsSvg;
const G = (part, html, extra = "") => `<g data-part="${part}" ${extra}>${html}</g>`;
const box = (x, y, w, d, r = 1) => ({ x, y, w, d, r });
const ease = (x, to, dt, tau) => (still.matches || Math.abs(to - x) < 1e-3 ? to : x + (to - x) * (1 - Math.exp(-dt / tau)));
const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };

// A heavy base plate on feet, with groove, corner screws and a soft halo.
function basePlate(plan, h, foot, P) {
  const far = (a, b) => depthOf([...a, 0], P) - depthOf([...b, 0], P);
  let s = `<path class="iso-halo" d="${haloOf(plan, -h - foot, h, P)}"/>`;
  for (const [x, y] of corners(plan, 14).sort(far))
    s += S(cylinder(x, y, 7, -h - foot, 1.6, P, 28), { tone: "lo" }) + S(cylinder(x, y, 5.4, -h - foot + 1.6, foot - 1.6, P, 28), { tone: "mid" });
  s += S(slabOf(plan, -h, h, P, 8, 1.4), { tone: "mid" }) + L(planOutline(insetPlan(plan, 4), 0, P));
  const sc = corners(plan, 9);
  return s + L(sc.map(([x, y]) => ring(x, y, 2.2, 0, P, 16)).join("")) + D(sc.map(([x, y]) => iso([x, y, 0], P)), { size: 0.55 });
}
const screws = (pts, z, P, r = 1.8) => L(pts.map(([x, y]) => ring(x, y, r, z, P, 14)).join("")) + D(pts.map(([x, y]) => iso([x, y, z], P)), { size: 0.5 });

// Rewrites the paths of an existing solid in place, so moving parts keep their nodes.
function repaint(node, paths) {
  const put = (sel, d) => { const el = node.querySelector(sel); if (el) el.setAttribute("d", d || ""); };
  put(".iso-fill", paths.fill); put(".iso-top", paths.top); put(".iso-edge", paths.outline); put(".iso-crease", paths.crease); put(".iso-bevel", paths.bevel);
  for (const el of node.querySelectorAll(".iso-shade")) el.setAttribute("d", paths.shades[+el.dataset.shade] || "");
}

// One frame loop per figure: runs only on screen, and only while tick() says there is more to do.
function loop(stage, tick) {
  let frame = 0, last = 0, seen = false;
  const go = (now) => {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    frame = tick(dt) && seen ? requestAnimationFrame(go) : 0;
  };
  const kick = () => { if (!frame && seen) { last = 0; frame = requestAnimationFrame(go); } };
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; kick(); }, { rootMargin: "120px 0px" }).observe(stage);
  still.addEventListener("change", kick);
  return kick;
}

// The kit themes on .iso[data-theme]; the viewer sets the theme on the root, or leaves it to the system.
{
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const sync = () => { document.body.dataset.theme = document.documentElement.dataset.theme || (dark.matches ? "dark" : "light"); };
  sync();
  dark.addEventListener("change", sync);
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}
