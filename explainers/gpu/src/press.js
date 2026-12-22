{
  // The model: 32 lanes share one instruction. 4 shared steps, then 4 for the "if" side, 4 for the "else" side.
  const N = 32, PITCH = 11, X0 = -((N - 1) * PITCH) / 2;
  const TAPE = [["load", 0], ["mul", 0], ["add", 0], ["test", 0], ["if", 1], ["if", 1], ["if", 1], ["if", 1], ["else", 2], ["else", 2], ["else", 2], ["else", 2]];
  // Lanes join the "else" side in a scattered order, as neighbouring pixels at an edge would.
  const ORDER = Array.from({ length: N }, (_, i) => (i * 13 + 20) % N);
  const plan = (n) => {
    const side = Array(N).fill(1);
    ORDER.slice(0, n).forEach((i) => { side[i] = 2; });
    const steps = TAPE.map((_, i) => i).filter((i) => !TAPE[i][1] || side.includes(TAPE[i][1]));
    return { side, steps, useful: N * 8, slots: N * steps.length };
  };
  const W = 820, H = 470;
  const PLATE = box(-206, -34, 412, 88, 8), CROWN = box(-200, -15, 400, 30, 3), CZ = 96;
  const P = fitProjection([...boxCorners(PLATE, -16, 0), ...boxCorners(CROWN, 90, CZ + 16)], W, H, { pad: 14, azimuth: 60, elevation: 32 });
  const laneX = (i) => X0 + i * PITCH;
  const REST = 54, DROP = 14, RAM = 12, ROD = 24;
  const stub = (i, ram, held) => slabOf(box(laneX(i) - 2.6, -2.6, 5.2, 5.2, 0.8), ram + RAM, 2.5 + held, P, 2);
  const post = (x, z0, z1) => S(cylinder(x, 0, 5, z0, z1 - z0, P, 28), { tone: "mid", crease: "none" });

  let far = basePlate(PLATE, 10, 6, P);
  // anvil rail, ruler strip and post collars
  far += S(cylinder(-191, 0, 8, 0, 5, P, 28, 0.6), { tone: "mid" }) + post(-191, 5, CZ - 6);
  far += S(slabOf(box(-180, -9, 360, 18, 1.5), 0, 8, P, 3, 0.7), { tone: "mid" }) + screws([[-176.5, 0], [176.5, 0]], 8, P, 1.6);
  far += S(slabOf(box(-180, 18, 360, 16, 1.2), 0, 2, P, 3, 0.6), { tone: "lo" });
  const strip = box(-180, 38, 360, 8, 1);
  const ticks = topTicks(laneX(0), laneX(N - 1), PITCH, 4, strip.y, 0.6, [1.8, 3.2], P);
  far += S(slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }) + L(ticks.minor) + L(ticks.major, { tone: "mid" });
  let blanks = "", rods = "", stubs = "", stacks = "", cells = "";
  for (let i = 0; i < N; i++) {
    const x = laneX(i);
    blanks += `<g data-blank="${i}">${S(slabOf(box(x - 4.2, -5.5, 8.4, 11, 0.8), 8, 8, P, 2), { tone: "hi" })}</g>`;
    rods += `<g data-rod="${i}">${S(slabOf(box(x - 2.6, -2.6, 5.2, 5.2, 0.8), REST - ROD + 3, ROD + 4, P, 2), { tone: "hi", crease: "none" })}${S(slabOf(box(x - 3.8, -4.4, 7.6, 8.8, 0.8), REST - ROD, 3, P, 2), { tone: "hi" })}</g>`;
    stubs += `<g data-stub="${i}">${S(stub(i, REST, 0), { tone: "hi" })}</g>`;
    stacks += `<g data-stack="${i}">${S(slabOf(box(x - 4, 21, 8, 10, 0.6), 2, 0.8, P, 2), { tone: "hi" })}</g>`;
  }
  const ram = S(slabOf(box(-203, -10, 406, 20, 2.5), REST, RAM, P, 4, 0.9), { tone: "hi", inner: L(sideSeam(box(-203, -10, 406, 20, 2.5), REST + 3, P, 4), { tone: "faint" }) });
  const CW = 30, cellX = (i) => -180 + i * CW;
  let crown = post(191, REST + RAM, CZ - 6) + S(slabOf(CROWN, CZ - 6, 12, P, 4, 1), { tone: "mid", inner: L(sideSeam(CROWN, CZ - 3, P, 4), { tone: "faint" }) });
  crown += screws([[-191, 0], [191, 0]], CZ + 6, P, 3);
  TAPE.forEach(([name], i) => {
    cells += `<g data-cell="${i}">${S(slabOf(box(cellX(i) + 1, -10, CW - 2, 20, 1.2), CZ + 6, 1.6, P, 3), { tone: "mid", crease: "none" })}${faceTextSvg(topMatrix([cellX(i) + CW / 2, 3], CZ + 7.6, P), name, { size: 9.5, tone: "hi", anchor: "middle" })}</g>`;
  });
  crown += cells;

  const stage = $("#press .stage");
  stage.innerHTML = figureSvg({
    width: W, height: H,
    label: "A long press with 32 punches in one row, all hanging from one moving beam. A tape of twelve instructions lies on top of the press. Each stroke, the beam comes down and the active punches strike their blanks; punches whose lane is on the other side of an if stay up and poke out of the top of the beam. In front, 32 stacks show the work each lane has finished.",
    body: far + blanks + rods + `<g class="nearpost">${S(cylinder(191, 0, 8, 0, 5, P, 28, 0.6), { tone: "mid" }) + post(191, 5, REST + 2)}</g><g class="ram">${ram}</g><g class="farpost">${post(-191, REST + RAM, CZ - 6)}</g>` + stubs + stacks + crown,
  });
  const svg = $("svg", stage), q = (n) => $$(`[data-${n}]`, svg);
  const el = { rod: q("rod"), stub: q("stub"), stack: q("stack"), cell: q("cell"), blank: q("blank"), ram: $(".ram", svg), post: $(".farpost", svg) };
  const slider = $("#lanes"), read = $("#press .read"), out = $("#press .result"), bar = $("#press .meter");
  let n = 12, model = plan(n), at = 0, t = 0, done = Array(N).fill(0), shown = Array(N).fill(-1), playing = !still.matches;

  const active = (i, step) => !TAPE[step][1] || TAPE[step][1] === model.side[i];
  const label = () => {
    const live = Array.from({ length: N }, (_, i) => i).filter((i) => active(i, model.steps[at])).length;
    set(read, `Step ${at + 1} of ${model.steps.length} · ${live} of 32 lanes working`);
  };
  const restart = () => { at = 0; t = 0; done.fill(0); mark(); label(); };
  const mark = () => {
    const step = model.steps[at];
    el.cell.forEach((c, i) => { c.toggleAttribute("data-now", i === step); c.toggleAttribute("data-skip", !model.steps.includes(i)); });
    for (let i = 0; i < N; i++) {
      const on = active(i, step);
      el.rod[i].toggleAttribute("data-live", on); el.stub[i].toggleAttribute("data-live", on);
      el.blank[i].toggleAttribute("data-else", model.side[i] === 2); el.stack[i].toggleAttribute("data-else", model.side[i] === 2);
    }
  };
  const summary = () => {
    const pct = Math.round((model.useful / model.slots) * 100);
    out.innerHTML = `<b>${model.steps.length} steps, ${pct}% useful</b> ${n === 0 || n === N ? "Every lane agrees, so the other side of the branch is skipped." : n === 1 || n === N - 1 ? "One stray lane makes all 32 sit through both sides." : "The lanes disagree, so the press runs both sides, one after the other."}`;
    bar.style.setProperty("--v", pct + "%");
    slider.setAttribute("aria-valuetext", `${n} of 32 lanes take the else side: ${model.steps.length} steps, ${pct}% useful`);
  };
  const pose = (down) => {
    const step = model.steps[at], z = REST - DROP * down;
    el.ram.setAttribute("transform", translateAlong(P, [0, 0, z - REST]));
    repaint(el.post, cylinder(-191, 0, 5, z + RAM, CZ - 6 - z - RAM, P, 28));
    for (let i = 0; i < N; i++) {
      const on = active(i, step);
      el.rod[i].setAttribute("transform", on ? translateAlong(P, [0, 0, z - REST]) : "");
      repaint(el.stub[i], stub(i, z, on ? 0 : REST - z));
      if (shown[i] !== done[i]) { shown[i] = done[i]; repaint(el.stack[i], slabOf(box(laneX(i) - 4, 21, 8, 10, 0.6), 2, 0.8 + done[i] * 1.75, P, 2)); }
    }
  };
  const strike = () => { for (let i = 0; i < N; i++) if (active(i, model.steps[at])) done[i]++; };
  const STEP = 0.95, HIT = 0.42;
  const curve = (u) => (u < 0.2 ? 0 : u < HIT ? ((u - 0.2) / (HIT - 0.2)) ** 2 : u < 0.55 ? 1 : 1 - smooth01((u - 0.55) / 0.4));
  const smooth01 = (x) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
  let struck = false, hold = 0;
  const finish = () => { at = model.steps.length - 1; for (let i = 0; i < N; i++) done[i] = 8; mark(); label(); pose(1); };
  const kick = loop(stage, (dt) => {
    if (!playing) return false;
    if (hold > 0) { hold -= dt; if (hold <= 0) { restart(); struck = false; } pose(0); return true; }
    t += dt / STEP;
    if (t >= HIT && !struck) { strike(); struck = true; }
    if (t >= 1) {
      if (at + 1 < model.steps.length) { t = 0; at++; struck = false; mark(); label(); }
      else { hold = 1.6; t = 0; set(read, `Finished in ${model.steps.length} steps`); }
    }
    pose(hold > 0 ? 0 : curve(t));
    return true;
  });
  const choose = (v) => {
    n = v; slider.value = v; model = plan(n);
    for (const b of $$("#press [data-n]")) b.setAttribute("aria-pressed", +b.dataset.n === n);
    summary(); restart(); struck = false; hold = 0;
    if (playing) { pose(0); kick(); } else finish();
  };
  slider.addEventListener("input", () => choose(+slider.value));
  $("#press .chips").addEventListener("click", (e) => { const b = e.target.closest("[data-n]"); if (b) choose(+b.dataset.n); });
  const play = $("#press .play");
  const dress = () => set(play, playing ? "Pause" : "Play");
  play.addEventListener("click", () => { playing = !playing; dress(); if (playing) { if (done.every((d) => d === 8)) { restart(); struck = false; hold = 0; } kick(); } });
  dress(); choose(12);
}
