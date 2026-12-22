{
  const LIFT = { cooler: 92, fans: 176 };
  const PCB = box(-146, -56, 292, 112, 3), Z = 3;
  const SHROUD = box(-148, -58, 296, 116, 7);
  const COOL = 16, SH = 44, SHH = 13;                       // assembled heights of heatsink and shroud
  const W = 820, H = 640;
  const P = fitProjection([...boxCorners(box(-154, -62, 306, 130), -14, 0), ...boxCorners(SHROUD, SH + LIFT.fans, SH + SHH + LIFT.fans)], W, H, { pad: 16, azimuth: 57 });
  const slab = (x, y, w, d, z, h, o = {}, r = 1, bevel = 0) => S(slabOf(box(x, y, w, d, r), z, h, P, 3, bevel), o);

  const PINS = [[-129, -48], [139, -48], [-129, 48], [139, 48]];

  // ---- board
  const chips = [[-36, -45], [-4, -45], [-78, -30], [-78, 0], [-78, 30], [42, -30], [42, 0], [42, 30]];
  const DIE = box(-34, -12, 32, 26, 0.8), PKG = box(-46, -27, 56, 54, 1.5);
  const board = () => {
    let s = `<path class="iso-halo" d="${haloOf(PCB, -12, 10, P)}"/>`;
    // back plate with vents
    s += slab(-146, -56, 292, 112, -12, 3, { tone: "lo" }, 3);
    s += PINS.map(([x, y]) => S(cylinder(x, y, 2.6, -9, 9, P, 16), { tone: "lo" })).join("");
    // bracket with ports
    s += G("pcie", slab(-153, -60, 3, 122, -14, 46, { tone: "mid" }, 0.6) + screws([[-151.5, -52], [-151.5, 52]], 32, P, 1));
    // PCB
    s += S(slabOf(PCB, 0, Z, P, 6, 1), { tone: "mid" });
    // edge connector
    const tab = box(-92, 55, 118, 11, 0.6);
    let fingers = "";
    for (let x = tab.x + 3; x < tab.x + tab.w - 3; x += 3.6) if (Math.abs(x + 62) > 3) fingers += planOutline(box(x, 57.5, 2, 7.6, 0.3), 2.4, P, 1);
    s += G("pcie", S(slabOf(tab, 0.4, 2, P, 2), { tone: "hi" }) + L(fingers, { tone: "mid", className: "gold" }));
    // traces, chip edge to package edge
    const tr = { vram: "", pcie: "", vrm: "" };
    for (const [x, y] of chips) for (let i = -2; i <= 2; i++) {
      const o = i * 2.2;
      if (y === -45) tr.vram += lineOnTop([x + o, y + 8], [x + o, PKG.y], Z, P);
      else {
        const left = x < 0, a = left ? x + 11 : x - 11, b = left ? PKG.x : PKG.x + PKG.w, m = (a + b) / 2, yb = y * 0.62 + o;
        tr.vram += onTop([[a, y + o], [m + (left ? -4 : 4), y + o], [m + (left ? 4 : -4), yb], [b, yb]], Z, P);
      }
    }
    for (let i = 0; i < 9; i++) { const x = -44 + i * 3.4; tr.pcie += lineOnTop([x, PKG.y + PKG.d], [x, 55.4], Z, P); }
    s += Object.entries(tr).map(([k, d]) => d ? G(k, L(d, { tone: "lo", className: "trace", flow: true })) : "").join("");
    // display and slot connectors by the bracket
    s += G("pcie", [-46, -22, 2, 26].map((y) => slab(-149, y, 15, 17, Z, 8, { tone: "mid" }, 0.8) + L(planOutline(box(-146, y + 2.5, 9, 12, 0.8), Z + 8, P, 2), { tone: "faint" })).join(""));
    // left power phases
    const choke = (x, y) => slab(x, y, 12, 12, Z, 8, { tone: "mid" }, 1.4, 0.7) + L(ring(x + 6, y + 6, 3.4, Z + 8, P, 20), { tone: "lo" });
    const mos = (x, y) => slab(x, y, 7, 9, Z, 2, { tone: "lo" }, 0.4) + D([iso([x + 1.6, y + 1.6, Z + 2], P)], { size: 0.4 });
    s += G("vrm", [-46, -28, -10, 8, 26].map((y) => choke(-118, y) + mos(-102, y + 1.5)).join(""));
    // memory
    const chip = ([x, y]) => slab(x - 11, y - 8, 22, 16, Z, 3, { tone: "hi" }, 0.7, 0.8) + L([-3, 0].map((o, i) => lineOnTop([x - 7, y + o], [x + (i ? 1 : 5), y + o], Z + 3, P)).join(""), { tone: "faint", free: true }) + D([iso([x + 8, y + 5, Z + 3], P)], { size: 0.5 });
    s += G("vram", chips.slice(0, 5).map(chip).join(""));
    // package, small capacitors, die with its grid of core clusters
    let caps = "";
    for (let i = 0; i < 9; i++) caps += slab(-42 + i * 5.6, -23.5, 2.6, 2.6, Z + 2, 1.2, { tone: "lo" }, 0.2);
    for (let i = 0; i < 7; i++) caps += slab(-42.5, -16 + i * 5.4, 2.6, 2.6, Z + 2, 1.2, { tone: "lo" }, 0.2);
    let caps2 = "";
    for (let i = 0; i < 7; i++) caps2 += slab(3.4, -16 + i * 5.4, 2.6, 2.6, Z + 2, 1.2, { tone: "lo" }, 0.2);
    for (let i = 0; i < 9; i++) caps2 += slab(-42 + i * 5.6, 20.5, 2.6, 2.6, Z + 2, 1.2, { tone: "lo" }, 0.2);
    let cells = "";
    for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) cells += planOutline(box(DIE.x + 1.6 + c * 7.3, DIE.y + 1.6 + r * 14, 6.4, 8.8, 0.3), Z + 5, P, 1)
      + [2.2, 4.4, 6.6].map((o) => lineOnTop([DIE.x + 1.6 + c * 7.3, DIE.y + 1.6 + r * 14 + o], [DIE.x + 8 + c * 7.3, DIE.y + 1.6 + r * 14 + o], Z + 5, P)).join("");
    cells += planOutline(box(DIE.x + 1.6, DIE.y + 11.6, 28.3, 2.8, 0.3), Z + 5, P, 1);
    s += G("die", slab(PKG.x, PKG.y, PKG.w, PKG.d, Z, 2, { tone: "mid" }, 1.5, 0.8) + caps + S(slabOf(DIE, Z + 2, 3, P, 2), { tone: "hi", lit: true }) + L(cells, { tone: "lo", className: "cells" }) + caps2);
    s += G("vram", chips.slice(5).map(chip).join(""));
    // right power phases: far row to near row
    let vrm = "";
    for (const x of [66, 84]) for (const y of [-46, -28, -10, 8, 26]) vrm += choke(x, y);
    for (const y of [-46, -28, -10, 8, 26]) vrm += mos(101, y + 1.5);
    for (const y of [-14, 2, 18, 34]) vrm += S(cylinder(120, y, 5, Z, 11, P, 24, 0.7), { tone: "mid" }) + L(lineOnTop([116.5, y], [123.5, y], Z + 11, P), { tone: "faint", free: true });
    // 12-pin socket
    vrm += slab(108, -52, 26, 14, Z, 13, { tone: "hi" }, 1, 0.6);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) vrm += L(planOutline(box(109.4 + i * 4, -49.6 + j * 5.2, 2.9, 3.6, 0.5), Z + 13, P, 2), { tone: "mid" });
    s += G("vrm", vrm);
    // loose small parts and mounting holes
    s += [[-126, 44], [-60, 47], [40, 48], [56, 47], [112, 48], [134, 8]].map(([x, y]) => slab(x, y, 5, 3, Z, 1.6, { tone: "lo" }, 0.3)).join("");
    return s + screws([...PINS, [-54, -36], [18, -36], [-54, 40], [18, 40]], Z, P, 2.2);
  };

  // ---- heatsink: three fin blocks on five heat pipes
  const cooler = () => {
    const z = COOL, h = 26, y0 = -52, y1 = 52, pipes = [-34, -17, 0, 17, 34];
    const pipe = (a, b) => pipes.map((y) => S(slabOf(box(a, y - 3.4, b - a, 6.8, 2), z + 9, 6.8, P, 3), { tone: "hi", crease: "none", className: "copper" })).join("");
    const block = (a, b) => {
      let top = "", side = "";
      for (let x = a + 4; x < b - 1; x += 4) { top += lineOnTop([x, y0], [x, y1], z + h, P); side += segment([x, y1, z], [x, y1, z + h], P); }
      return S(slabOf(box(a, y0, b - a, y1 - y0, 0), z, h, P, 1), { tone: "hi", inner: L(top, { tone: "lo" }) + L(side, { tone: "lo" }) });
    };
    let s = block(-140, -50) + pipe(-52, -38) + block(-40, 40) + pipe(38, 52) + block(50, 136) + pipe(134, 147);
    return s + L(pipes.map((y) => sideRing([147, y, z + 12.4], 1.9, "x", P, 14)).join(""), { tone: "mid" });
  };

  // ---- shroud with three fans
  const FANS = [-96, 0, 96], R = 44, HUB = 12, top = SH + SHH;
  const blades = (cx, a0) => {
    let d = "";
    for (let b = 0; b < 9; b++) {
      const a = a0 + (b * 2 * Math.PI) / 9, lead = [], trail = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6, r = HUB - 1 + (R - 2.5 - HUB) * t, w = a + 0.62 * t * t;
        lead.push([cx + r * Math.cos(w), r * Math.sin(w)]);
        trail.unshift([cx + r * Math.cos(w + 0.5 - 0.08 * t), r * Math.sin(w + 0.5 - 0.08 * t)]);
      }
      d += onTop([...lead, ...trail], top - 4, P, true);
    }
    return d;
  };
  const shroud = () => {
    let s = S(slabOf(SHROUD, SH, SHH, P, 8, 1.4), { tone: "hi", inner: L(sideSeam(SHROUD, SH + 4, P, 8), { tone: "lo" }) });
    s += L(planOutline(insetPlan(SHROUD, 4), top, P, 8), { tone: "faint" });
    for (const x of FANS) {
      const hole = ring(x, 0, R, top, P, 72), id = `fan${x + 200}`;
      s += `<clipPath id="${id}"><path d="${hole}"/></clipPath><path class="well" d="${hole}"/><g clip-path="url(#${id})"><path class="void" d="${ring(x, 0, R, SH, P, 72)}"/><path class="blades" data-x="${x}" d="${blades(x, x)}"/></g>`;
      s += S(cylinder(x, 0, HUB, top - 6, 5, P, 36, 1), { tone: "mid" }) + L(ring(x, 0, 6, top - 1, P, 24), { tone: "faint" }) + D([iso([x, 0, top - 1], P)], { size: 0.8 });
      s += L(hole, { tone: "mid" }) + L(ring(x, 0, R + 2.4, top, P, 72), { tone: "faint" });
    }
    s += screws([...corners(SHROUD, 8), [-48, -50], [48, -50], [-48, 50], [48, 50]], top, P, 2);
    return s;
  };

  const stage = $("#card .stage");
  stage.innerHTML = figureSvg({
    width: W, height: H,
    label: "A graphics card lying flat and taken apart into three layers. At the bottom the circuit board, with the lit GPU chip in the middle, eight memory chips around it, power parts at both ends and the PCIe connector along the front edge. Above it a finned heatsink with heat pipes. On top a shroud with three fans.",
    body: board() + `<path class="iso-line pins" data-tone="lo" data-free="both"/>` + G("cooler", cooler(), 'data-lift="cooler"') + `<path class="iso-line pins" data-tone="lo" data-free="both"/>` + G("fans", shroud(), 'data-lift="fans"'),
  });

  const INFO = {
    pcie: ["PCIe connector", "The way in and out", "The CPU sends work and data through this edge connector. It is the slowest road on the card: about 64 GB/s each way on PCIe 5.0 x16, against 1,792 GB/s to the card’s own memory. Good programs send data once and keep it here."],
    vram: ["Memory (VRAM)", "Where the job lives", "Textures, meshes and AI models sit in these chips. Each has its own bundle of wires to the GPU, and all bundles carry data at once. Total width times speed per wire gives the bandwidth. Total size decides which jobs fit at all."],
    die: ["The GPU chip", "Where the work happens", "The lit square is the chip itself. The boxes on it stand for clusters of small processors, and the strip between them for the shared L2 cache. An RTX 5090 has 170 of these processors, called streaming multiprocessors, or SMs. The next drawings look inside one."],
    vrm: ["Power stages", "12 volts in, about 1 volt out", "The chip runs at roughly 1 volt, so hundreds of watts means hundreds of amps. Many identical stages take turns to supply it smoothly. An RTX 5090 is rated at 575 W for the whole card."],
    cooler: ["Heatsink", "Heat sets the speed limit", "Nearly every watt that goes in comes out as heat. Heat pipes carry it from the chip out to thin metal fins with a large surface. If it can’t leave fast enough, the chip lowers its own clock and everything slows down."],
    fans: ["Fans", "Air through the fins", "The fans push cool air through the fins. A bigger cooler doesn’t make the chip smarter, but it lets it hold its top clock for longer, and with less noise."],
  };
  const list = $("#card .parts"), out = $("#card .info"), slider = $("#apart");
  list.innerHTML = Object.entries(INFO).map(([k, v]) => `<button type="button" data-pick="${k}">${v[0]}</button>`).join("");
  const svg = $("svg", stage), lifts = $$("[data-lift]", svg), pins = $$(".pins", svg), fans = $$(".blades", svg), say = $("#card .read");
  let picked = "die", open = 0, target = still.matches ? 1 : 0, spin = 0, intro = still.matches ? -1 : 0.7;
  const pick = (k) => {
    picked = k;
    svg.dataset.focus = k;
    for (const g of $$("[data-part]", svg)) g.toggleAttribute("data-on", g.dataset.part === k);
    for (const b of $$("button", list)) b.setAttribute("aria-pressed", b.dataset.pick === k);
    const [name, head, text] = INFO[k];
    out.innerHTML = `<h3>${head}</h3><p>${text}</p>`;
    set(say, name);
    kick();
  };
  const place = () => {
    for (const g of lifts) g.setAttribute("transform", translateAlong(P, [0, 0, LIFT[g.dataset.lift] * open]));
    const c = COOL + LIFT.cooler * open, f = SH + LIFT.fans * open;
    // The threads run from the board to the heatsink, and from the heatsink to the shroud.
    pins[0].setAttribute("d", open > 0.02 ? PINS.map((p) => rise(p, Z, c + 1, P)).join("") : "");
    pins[1].setAttribute("d", open > 0.02 ? PINS.map(([x, y]) => rise([x > 0 ? 132 : x, y], c + 26, f + 1, P)).join("") : "");
  };
  const kick = loop(stage, (dt) => {
    if (intro > 0 && (intro -= dt) <= 0) { target = 1; slider.value = 100; }
    open = ease(open, target, dt, 0.32);
    place();
    if (still.matches) return false;
    spin += dt * 2.4;
    fans.forEach((el) => el.setAttribute("d", blades(+el.dataset.x, spin + +el.dataset.x)));
    return true;
  });
  list.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { pick(b.dataset.pick); target = 1; slider.value = 100; intro = -1; } });
  svg.addEventListener("pointerover", (e) => { const g = e.target.closest("[data-part]"); if (g && e.pointerType === "mouse" && g.dataset.part !== picked) pick(g.dataset.part); });
  svg.addEventListener("click", (e) => { const g = e.target.closest("[data-part]"); if (g) pick(g.dataset.part); });
  slider.addEventListener("input", () => { intro = -1; target = slider.value / 100; kick(); });
  slider.value = target * 100;
  open = target;
  place();
  pick("die");
}
