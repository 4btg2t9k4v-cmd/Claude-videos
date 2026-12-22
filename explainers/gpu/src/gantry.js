{
  // The model: each group computes for 1 beat, then waits 5 beats for memory. One processor serves them all.
  const WAIT = 5, SLOTS = 8, BEAT = 0.75;
  const W = 820, H = 450;
  const PLATE = box(-196, -52, 392, 108, 8);
  const P = fitProjection([...boxCorners(PLATE, -16, 0), ...boxCorners(box(-190, -44, 380, 14), 0, 104)], W, H, { pad: 14, azimuth: 56, elevation: 32 });
  const X = (i) => -157.5 + i * 45;
  const TUBE = 40;
  const level = (i, v) => cylinder(X(i), -8, 6, 6, 0.6 + (TUBE - 0.6) * v, P, 28);
  let s = basePlate(PLATE, 10, 6, P);
  // rail on two posts
  s += S(slabOf(box(-190, -44, 12, 14, 2), 0, 84, P, 3, 0.6), { tone: "mid" });
  const near = S(slabOf(box(178, -44, 12, 14, 2), 0, 84, P, 3, 0.6), { tone: "mid" });
  const RAIL = box(-192, -43, 384, 12, 1.5);
  const t0 = topTicks(X(0) - 18, X(7) + 18, 9, 5, RAIL.y, 92, [1.6, 2.9], P);
  const rail = S(slabOf(RAIL, 84, 8, P, 3, 0.7), { tone: "mid", inner: L(sideSeam(RAIL, 88, P, 3), { tone: "faint" }) }) + L(t0.minor) + L(t0.major, { tone: "mid" }) + screws([[-186, -37], [186, -37]], 92, P, 2);
  // memory tubes (behind) and trays (in front), far to near
  const tube = (i) => S(cylinder(X(i), -8, 9, 0, 6, P, 28, 0.6), { tone: "mid" }) + `<g data-level="${i}">${S(level(i, 1), { tone: "hi", crease: "none" })}</g>`
    + `<path class="glass" d="${cylinder(X(i), -8, 8, 6, TUBE + 2, P, 28).fill}"/>` + L(sideArc(X(i), -8, 8, 6 + TUBE / 2, P, 20), { tone: "faint" }) + S(cylinder(X(i), -8, 9, 48, 3, P, 28, 0.6), { tone: "mid" });
  const tray = (i) => {
    let c = "";
    for (let a = 0; a < 8; a++) for (let b = 0; b < 4; b++) c += planOutline(box(X(i) - 15 + a * 3.8, 19 + b * 5, 2.8, 3.6, 0.4), 6, P, 1);
    return S(slabOf(box(X(i) - 18, 14, 36, 28, 2), 0, 6, P, 3, 0.8), { tone: "hi", inner: "" }) + L(c, { tone: "mid", className: "lanes" });
  };
  const HX = 0;
  const arm = S(slabOf(box(HX - 11, -48, 22, 22, 2), 82, 16, P, 3, 0.8), { tone: "hi", lit: true }) + S(cylinder(HX, -37, 6.5, 98, 5, P, 32, 0.7), { tone: "mid" }) + L(knurl(HX, -37, 6.5, 98, 103, 30, P, 0)) + screws([[HX - 7.5, -44.5], [HX + 7.5, -44.5], [HX - 7.5, -29.5], [HX + 7.5, -29.5]], 98, P, 1.5)
    + S(slabOf(box(HX - 5, -26, 10, 60, 1.5), 86, 7, P, 3, 0.6), { tone: "hi", lit: true }) + L([-18, -8, 2, 12].map((y) => planOutline(box(HX - 2, y, 4, 6, 1.6), 93, P, 4)).join(""), { tone: "mid" })
    + S(cylinder(HX, 28, 4.2, 93, 4, P, 28, 0.6), { tone: "mid" }) + D([iso([HX, 28, 97], P)], { size: 0.8 });
  const tool = S(slabOf(box(HX - 16, 16, 32, 24, 2), 24, 6, P, 3, 0.7), { tone: "hi", lit: true }) + L(planOutline(box(HX - 13, 19, 26, 18, 1.4), 30, P, 3), { tone: "mid" }) + screws([[HX - 10, 22], [HX + 10, 22], [HX - 10, 34], [HX + 10, 34]], 30, P, 1.2)
    + S(cylinder(HX, 28, 6, 30, 4, P, 28, 0.6), { tone: "mid" }) + S(slabOf(box(HX - 3, 25, 6, 6, 1), 34, 53, P, 3), { tone: "hi", lit: true, crease: "none" });
  let trays = "";
  for (let i = 0; i < SLOTS; i++) trays += `<g data-slot="${i}">${tray(i)}</g>`;
  let tubes = "";
  for (let i = 0; i < SLOTS; i++) tubes += `<g data-tube="${i}">${tube(i)}</g>`;
  const stage = $("#gantry .stage");
  stage.innerHTML = figureSvg({
    width: W, height: H,
    label: "One working head on a rail above eight trays. Each tray holds a group of 32 threads. Behind each tray a glass tube fills while that group waits for data from memory. The head moves to whichever tray has a full tube and works on it, so with enough trays it is never idle.",
    body: s + rail + tubes + near + trays + `<g class="head"><g class="tool">${tool}</g>${arm}</g>`,
  });
  const svg = $("svg", stage), head = $(".head", svg), tool_ = $(".tool", svg);
  const levels = $$("[data-level]", svg), slots = $$("[data-slot]", svg), tubesEl = $$("[data-tube]", svg);
  const slider = $("#groups"), read = $("#gantry .read"), out = $("#gantry .result"), bar = $("#gantry .meter"), play = $("#gantry .play");
  let n = 3, ready = Array(SLOTS).fill(WAIT), job = -1, left = 0, x = X(0), y = 0, playing = !still.matches, since = [];
  const fair = () => Math.min(1, n / (WAIT + 1));
  const summary = () => {
    const pct = Math.round(fair() * 100);
    const ms = n < WAIT + 1 ? `The head stands still for ${WAIT + 1 - n} of every ${WAIT + 1} beats, waiting on memory.` : n === WAIT + 1 ? "Just enough. By the time the head has been round, the first tube is full again." : "Full already. More groups only queue, so memory speed or core count is now the limit.";
    out.innerHTML = `<b>${n} ${n === 1 ? "group" : "groups"}, ${pct}% busy</b> ${ms}`;
    bar.style.setProperty("--v", pct + "%");
    slider.setAttribute("aria-valuetext", `${n} groups loaded, processor ${pct}% busy`);
  };
  const next = () => {
    // The group that has been ready longest goes first.
    let best = -1;
    for (let i = 0; i < n; i++) if (ready[i] >= WAIT - 1e-6 && (best < 0 || ready[i] > ready[best])) best = i;
    job = best; left = best < 0 ? 0 : 1;
  };
  const draw = () => {
    head.setAttribute("transform", translateAlong(P, [x - HX, 0, 0]));
    tool_.setAttribute("transform", translateAlong(P, [0, 0, -16 * y]));
    levels.forEach((g, i) => repaint(g, level(i, i === job ? left : i < n ? Math.min(1, ready[i] / WAIT) : 0)));
    slots.forEach((g, i) => { g.toggleAttribute("data-live", i === job); g.toggleAttribute("data-empty", i >= n); tubesEl[i].toggleAttribute("data-empty", i >= n); });
    svg.toggleAttribute("data-idle", job < 0);
    set(read, job < 0 ? "Head idle · every group is waiting for memory" : `Head working on group ${job + 1}`);
  };
  const kick = loop(stage, (dt) => {
    if (!playing) return false;
    let b = dt / BEAT;
    for (let i = 0; i < n; i++) if (i !== job) ready[i] += b;
    if (job >= 0) { left -= b; if (left <= 0) { ready[job] = -left; next(); } } else next();
    if (job >= 0) x = ease(x, X(job), dt, 0.05);
    y = ease(y, job >= 0 && Math.abs(x - X(job)) < 4 && left > 0.12 ? 1 : 0, dt, 0.05);
    draw();
    return true;
  });
  const choose = (v) => { n = v; ready = ready.map((r, i) => (i < n ? Math.min(r, WAIT) : WAIT)); if (job >= n) job = -1; summary(); if (!playing) { next(); if (job >= 0) x = X(job); y = 1; } draw(); kick(); };
  slider.addEventListener("input", () => choose(+slider.value));
  const dress = () => set(play, playing ? "Pause" : "Play");
  play.addEventListener("click", () => { playing = !playing; dress(); kick(); });
  dress(); choose(3);
}
