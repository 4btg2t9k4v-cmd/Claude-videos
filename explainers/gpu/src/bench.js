{
  // Peak published figures. flops: FP32 per second. mem, bus: bytes per second. lag: one dependent memory read. launch: starting a job.
  const CARDS = {
    r4060: { name: "RTX 4060", flops: 15.1e12, mem: 272e9, size: 8e9, bus: 16e9, lag: 300e-9, launch: 10e-6 },
    r5090: { name: "RTX 5090", flops: 104.8e12, mem: 1792e9, size: 32e9, bus: 64e9, lag: 300e-9, launch: 10e-6 },
    h100: { name: "H100 SXM", flops: 67e12, mem: 3350e9, size: 80e9, bus: 64e9, lag: 300e-9, launch: 10e-6 },
    cpu: { name: "16-core CPU", flops: 4.4e12, mem: 90e9, size: 128e9, bus: Infinity, lag: 80e-9, launch: 0 },
  };
  // work: operations. read: bytes read from memory. need: bytes that must fit. send: bytes over the bus. chain: reads that each depend on the last.
  const JOBS = {
    matrix: { name: "Big matrix multiply", work: 2 * 16384 ** 3, read: 13e9, need: 3.2e9, send: 0, chain: 0, note: "Two 16,384-wide grids of numbers. Lots of maths for each byte read, so raw compute decides." },
    small: { name: "AI chat, 8B model", work: 16e9, read: 8e9, need: 9e9, send: 0, chain: 0, note: "At one byte per value the model is 8 GB, and every new word piece reads all of it. The maths is light, so memory bandwidth decides." },
    large: { name: "AI chat, 70B model", work: 140e9, read: 40e9, need: 44e9, send: 0, chain: 0, note: "Squeezed to about half a byte per value, the model is 40 GB, plus working space. Whatever doesn’t fit on the card is fetched over PCIe for every word piece." },
    tiny: { name: "Add 1,000 numbers", work: 1e3, read: 8e3, need: 8e3, send: 8e3, chain: 0, note: "The sum takes nanoseconds. Starting the job takes about 10 microseconds, so the CPU is done first." },
    chain: { name: "Follow a linked list", work: 1e6, read: 64e6, need: 1e9, send: 0, chain: 1e6, note: "A million steps, each needing the answer to the last. Nothing can run side by side, so the thousands of lanes don’t help." },
  };
  const run = (c, j) => {
    const over = Math.max(0, Math.min(1, (j.need - c.size) / j.need)) * j.read;
    const t = { maths: j.work / c.flops, memory: (j.read - over) / c.mem, bus: (over + j.send) / c.bus, wait: j.chain * c.lag + c.launch };
    if (j.chain) t.memory = 0;                              // those reads are already counted one by one under waiting
    return { ...t, over, total: Math.max(t.maths, t.memory) + t.bus + t.wait };
  };
  const time = (s) => { const [v, u] = s >= 1 ? [s, "s"] : s >= 1e-3 ? [s * 1e3, "ms"] : s >= 1e-6 ? [s * 1e6, "µs"] : [s * 1e9, "ns"]; return s === 0 ? "0" : `${v >= 100 ? Math.round(v).toLocaleString("en") : v >= 10 ? v.toFixed(0) : v < 0.1 ? "<0.1" : v.toFixed(1)} ${u}`; };

  const W = 820, H = 500, KEYS = ["maths", "memory", "bus", "wait"], NAMES = ["Maths", "Memory", "PCIe", "Waiting"];
  const PLATE = box(-180, -46, 360, 100, 8), TOP = 118;
  const P = fitProjection([...boxCorners(PLATE, -16, 0), ...boxCorners(box(-160, -34, 320, 6), 0, TOP + 16)], W, H, { pad: 14, azimuth: 55, elevation: 30 });
  const X = (i) => -126 + i * 84;
  const col = (i, v) => slabOf(box(X(i) - 18, -14, 36, 32, 2), 8, 1 + (TOP - 1) * v, P, 4, 0.9);
  let far = basePlate(PLATE, 10, 6, P), cols = "";
  for (let i = 0; i < 4; i++) {
    const b = box(X(i) - 31, -36, 62, 5, 1), face = b.y + b.d, z1 = TOP + 14;
    let minor = "", major = "";
    // The scale is a strip of its own on the board, and each mark crosses the whole strip.
    for (let k = 0; k <= 20; k++) { const z = 9 + ((TOP - 1) * k) / 20; if (k % 5) minor += segment([b.x + 3, face, z], [b.x + 8, face, z], P); else major += segment([b.x + 1, face, z], [b.x + b.w - 1, face, z], P); }
    cols += `<g data-col="${KEYS[i]}">` + S(slabOf(b, 0, z1, P, 3, 0.4), { tone: "mid", inner: L(minor, { tone: "lo", free: true }) + L(major, { tone: "faint", free: true }) })
      + S(slabOf(box(X(i) - 27, -22, 54, 48, 3), 0, 8, P, 4, 0.8), { tone: "mid" }) + screws([[X(i) - 22, 21], [X(i) + 22, 21], [X(i) + 22, -17]], 8, P, 1.6)
      + `<g class="bar">${S(col(i, 0.5), { tone: "hi" })}</g>`
      + S(slabOf(box(X(i) - 27, 32, 54, 14, 1.4), 0, 1.6, P, 3), { tone: "mid", crease: "none" }) + faceTextSvg(topMatrix([X(i), 42], 1.6, P), NAMES[i], { size: 10, tone: "hi", anchor: "middle" }) + "</g>";
  }
  const stage = $("#bench .stage");
  stage.innerHTML = figureSvg({
    width: W, height: H,
    label: "A bench with four columns standing in front of scales: maths, memory, PCIe and waiting. Each column is as tall as the time that part of the job takes. The tallest is lit: it is the bottleneck.",
    body: far + cols,
  });
  const svg = $("svg", stage), bars = $$(".bar", svg), groups = $$("[data-col]", svg);
  const cards = $("#bench .cards"), jobs = $("#bench .jobs"), read = $("#bench .read"), out = $("#bench .result"), race = $("#bench .race");
  const chips = (o) => Object.entries(o).map(([k, v]) => `<button type="button" data-key="${k}">${v.name}</button>`).join("");
  cards.innerHTML = chips(CARDS); jobs.innerHTML = chips(JOBS);
  let card = "r5090", job = "small", now = [0, 0, 0, 0], goal = [0, 0, 0, 0];
  const WHY = { maths: "Limited by maths: more lanes or a higher clock would help.", memory: "Limited by memory bandwidth: extra cores would sit idle.", bus: "Limited by PCIe: the job spills off the card.", wait: "Limited by waiting: extra lanes can’t help." };
  const kick = loop(stage, (dt) => {
    now = now.map((v, i) => ease(v, goal[i], dt, 0.16));
    bars.forEach((g, i) => repaint(g, col(i, now[i])));
    return now.some((v, i) => v !== goal[i]);
  });
  const update = () => {
    const r = run(CARDS[card], JOBS[job]), vals = KEYS.map((k) => r[k]), max = Math.max(...vals), top = KEYS[vals.indexOf(max)];
    goal = vals.map((v) => v / max);
    groups.forEach((g) => g.toggleAttribute("data-top", g.dataset.col === top));
    $$("button", cards).forEach((b) => b.setAttribute("aria-pressed", b.dataset.key === card));
    $$("button", jobs).forEach((b) => b.setAttribute("aria-pressed", b.dataset.key === job));
    set(read, KEYS.map((k, i) => `${NAMES[i]} ${time(vals[i])}`).join(" · "));
    out.innerHTML = `<b>${WHY[top]}</b> ${JOBS[job].note}`;
    const all = Object.entries(CARDS).map(([k, c]) => [k, c.name, run(c, JOBS[job]).total]), worst = Math.max(...all.map((a) => a[2])), best = Math.min(...all.map((a) => a[2]));
    race.innerHTML = all.map(([k, name, t]) => `<li${t === best ? ' class="best"' : ""}><span>${name}</span><i style="--v:${Math.max(0.6, (t / worst) * 100)}%"></i><b>${time(t)}</b></li>`).join("");
    kick();
  };
  cards.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { card = b.dataset.key; update(); } });
  jobs.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { job = b.dataset.key; update(); } });
  update();
}
