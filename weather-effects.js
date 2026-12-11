// Use the same native panorama coordinates as the cat, laptop and window lights.
window.attachWeather = function (world, actor, redraw) {
  const W = 1774,
    H = 887,
    clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const fx = [];
  const mk = (w = W, h = H) => {
    let v = document.createElement('canvas');
    v.width = w;
    v.height = h;
    return v;
  };
  let seed = 345622;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  let lut;
  function noise(x, y) {
    let i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j;
    a *= a * (3 - 2 * a);
    b *= b * (3 - 2 * b);
    const v = (x, y) => lut[(x & 255) + ((y & 255) << 8)];
    return (
      (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b
    );
  }
  function field(x, y) {
    return (
      0.48 * noise(x, y) +
      0.25 * noise(2 * x, 2 * y) +
      0.15 * noise(4 * x, 4 * y) +
      0.08 * noise(8 * x, 8 * y) +
      0.04 * noise(16 * x, 16 * y)
    );
  }
  const band = (x, points) => {
    for (let i = 2; i < points.length; i += 2)
      if (x <= points[i])
        return (
          points[i - 1] +
          ((points[i + 1] - points[i - 1]) * (x - points[i - 2])) / (points[i] - points[i - 2])
        );
    return points.at(-1);
  };
  const grass = [
    0, 890, 306, 890, 487, 803, 621, 784, 816, 764, 958, 693, 1110, 637, 1174, 589, 1260, 644, 1510, 663,
    1774, 589,
  ];
  const shelter = [
    0, -100, 965, -90, 1050, 55, 1200, 100, 1330, 172, 1490, 207, 1605, 221, 1700, 333, 1774, 375,
  ];
  const moving = mk(444, 222),
    veil = mk(444, 222);
  function softEdge() {
    const c = veil.getContext('2d'),
      p = c.createImageData(444, 222);
    for (let y = 0; y < 222; y++)
      for (let x = 0; x < 444; x++) {
        let f =
          clamp((1290 - 4 * x) / 240) *
          clamp((band(4 * x, grass) - 4 * y + 18) / 102) *
          clamp((4 * y - band(4 * x, shelter) + 80) / 92);
        p.data[(y * 444 + x) * 4 + 3] = Math.round(255 * f * f * (3 - 2 * f));
      }
    c.putImageData(p, 0, 0);
  }
  function vapor(kind, night) {
    lut ??= Float32Array.from({ length: 65536 }, rnd);
    const cloud = mk(620, 205),
      c = cloud.getContext('2d'),
      p = c.createImageData(620, 205);
    const color = night
      ? kind === 3
        ? [157, 189, 216]
        : [123, 155, 198]
      : kind === 3
        ? [247, 249, 237]
        : [236, 245, 252];
    for (let x = 0; x < 620; x++)
      for (let y = 0; y < 205; y++) {
        const n = field(x / 70 + 13, y / (kind === 3 ? 10 : 28) + 7),
          i = (y * 620 + x) * 4;
        let alpha =
          kind === 3
            ? clamp((n - 0.33) * 1.85) *
              (0.72 * Math.exp(-(((y - 115) / 22) ** 2)) +
                0.62 * Math.exp(-(((y - 150) / 15) ** 2)) +
                0.41 * Math.exp(-(((y - 175) / 11) ** 2)))
            : clamp((n - 0.39) * 2) * clamp((123 - y) / 42);
        p.data[i] = color[0];
        p.data[i + 1] = color[1];
        p.data[i + 2] = color[2];
        p.data[i + 3] = Math.round(alpha * 255);
      }
    c.putImageData(p, 0, 0);
    return cloud;
  }

  const { sin, cos, floor, abs, exp, pow } = Math,
    TAU = Math.PI * 2;
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  function wash(c, color, alpha) {
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  function glow(c, x, y, w, h, col, opacity) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    c.globalAlpha *= opacity;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, col);
    g.addColorStop(1, col + '00');
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  // The leaves are small, hand-pixelled sprites. Only their paths and bank angles vary.
  const leaves = Array.from({ length: 68 }, (_, i) => ({
    a: rnd(),
    b: rnd(),
    d: rnd(),
    e: rnd(),
    r: rnd(),
    f: rnd(),
    id: i,
  }));
  const palettes = [
    ['#214e45', '#528d39', '#a3cc4a', '#def276'],
    ['#435135', '#939928', '#d6cd38', '#fff085'],
    ['#134744', '#34894b', '#67bd51', '#b5eb6b'],
    ['#644621', '#b37a2a', '#eaaa38', '#ffe076'],
  ];
  const leafShape = [
    '       11',
    '    11331',
    '  1134431',
    ' 1334331 ',
    '13243221 ',
    '1242221  ',
    '142211   ',
    '111      ',
  ];
  const sprites = palettes.map((colors) => {
    const sprite = mk(10, 9),
      c = sprite.getContext('2d');
    leafShape.forEach((row, y) =>
      [...row].forEach((v, x) => {
        if (+v) {
          c.fillStyle = colors[+v - 1];
          c.fillRect(x, y, 1, 1);
        }
      }),
    );
    c.fillStyle = colors[0];
    c.fillRect(0, 7, 1, 2);
    return sprite;
  });
  function leaf(c, x, y, scale, angle, flip, index, opacity) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.rotate(Math.round(angle * 9) / 9);
    c.scale(scale, scale * flip);
    c.globalAlpha = opacity;
    c.imageSmoothingEnabled = false;
    c.drawImage(sprites[index], -5, -4);
    c.restore();
  }
  function breeze(c, t, p, n) {
    const phase = (t + 6) % 6,
      gust = Math.exp(-(((phase - 2.48) / 1.15) ** 2));
    c.save();
    c.lineCap = 'round';
    // Short, tapering ribbons describe the direction of each gust.
    for (let k = 0; k < 5; k++) {
      let f = (phase - 0.08 - k * 0.28) / (3.1 + 0.12 * k);
      if (f < 0 || f > 1) continue;
      const x0 = 1560 - 1980 * f,
        y0 = [124, 202, 362, 288, 491][k],
        span = 225 + 84 * (k % 3);
      const alpha = sin(Math.PI * f) ** 2 * (n ? 0.24 : 0.45) * p;
      for (let j = 0; j < 2; j++) {
        const length = j ? span * 0.59 : span;
        for (let m = 0; m < 45; m++) {
          const u = m / 45,
            x = x0 + length * u + 64 * j,
            y = y0 + 40 * sin(x * 0.006 + phase * 0.68 + k * 3) + j * 10 + 32 * f;
          c.globalAlpha = alpha * (j ? 0.54 : 1) * sin(u * Math.PI);
          c.fillStyle = n ? '#9acded' : '#f4ffff';
          c.fillRect(floor(x), floor(y / 2) * 2, Math.ceil(length / 45) + 1, j ? 1.5 : 2.5);
        }
      }
    }
    for (const l of leaves) {
      if (l.id > 23 + 24 * p) continue;
      const near = l.id % 5 === 0,
        origin = l.id % 3 !== 1;
      const dur = 4.2 + l.d * 2.8,
        dt = ((t + l.a * dur + dur) % dur) / dur;
      const progress = dt - 0.065 * sin(TAU * dt);
      let x = (origin ? 1110 + l.e * 620 : 1830) - (origin ? 1220 + l.e * 620 : 1940) * progress;
      let y = origin
        ? 30 + l.r * 126 + progress * (170 + l.b * 560)
        : 96 + l.r * 720 - progress * (40 + l.b * 90);
      const wobble = dt * TAU * (1 + l.b) + l.f * 6;
      y += sin(wobble) * 55 + sin(2.7 * wobble) * 19 - 80 * gust * (0.12 + l.d);
      x += cos(wobble) * 42 - 130 * gust * l.b;
      const shade =
        1 -
        smooth((x - 1110) / 105) *
          smooth((1650 - x) / 95) *
          smooth((y - 174) / 90) *
          smooth((724 - y) / 90);
      let scale = (near ? 2.85 : l.id % 3 === 0 ? 1.05 : 1.95) * (0.7 + l.e * 0.6);
      const flip = cos(t * (3 + l.b * 2) + l.e * 31);
      const a = shade * smooth(dt * 10) * smooth((1 - dt) * 14) * (n ? 0.71 : 0.95);
      leaf(
        c,
        x,
        y,
        scale,
        -0.65 + sin(wobble) * 0.86 + dt * (l.b < 0.47 ? 5.9 : 1.3),
        Math.sign(flip || 1) * (0.29 + 0.71 * abs(flip)),
        l.id % 7 === 0 ? 3 : l.id % 3,
        a,
      );
    }
    // A handful of leaves move together in the leading edge of a gust.
    for (let i = 0; i < 12 * p; i++) {
      const l = leaves[67 - i],
        u = (phase - 0.44 - l.a * 0.67) / 3.3;
      if (u < 0 || u > 1) continue;
      const x = 1495 - 1740 * u + l.d * 120,
        y = 143 + u * 349 + sin(u * 7 + l.b * 4) * 92 + l.r * 58;
      const fade = 1 - smooth((x - 1140) / 95) * smooth((y - 172) / 90);
      leaf(
        c,
        x,
        y,
        1.55 + l.f * 1.5,
        0.3 + u * 6 + l.a * 4,
        0.4 + 0.58 * abs(cos(phase * 4 + l.d * 8)),
        i % 3,
        fade * sin(u * Math.PI) * (n ? 0.74 : 1),
      );
    }
    c.restore();
  }
  function fracture(a, b, spread) {
    if (b[1] - a[1] < 7) return [a, b];
    let m = [(a[0] + b[0]) / 2 + (rnd() - 0.5) * spread, (a[1] + b[1]) / 2];
    return fracture(a, m, spread * 0.57)
      .slice(0, -1)
      .concat(fracture(m, b, spread * 0.57));
  }
  function bolt(nodes) {
    return nodes
      .slice(1)
      .flatMap((v, i) => fracture(nodes[i], v, (v[1] - nodes[i][1]) * 0.59).slice(0, -1))
      .concat([nodes.at(-1)]);
  }
  const arcs = [
    [
      [
        [925, -10],
        [860, 84],
        [873, 111],
        [800, 181],
        [829, 188],
        [761, 267],
        [782, 271],
        [703, 355],
        [723, 358],
        [676, 445],
      ],
      [
        [860, 84],
        [796, 110],
        [754, 164],
        [689, 196],
        [661, 232],
      ],
      [
        [761, 267],
        [695, 272],
        [649, 314],
        [575, 344],
      ],
      [
        [800, 181],
        [848, 196],
        [886, 255],
        [937, 273],
      ],
      [
        [703, 355],
        [631, 382],
        [600, 418],
      ],
    ],
    [
      [
        [630, -12],
        [683, 77],
        [655, 89],
        [748, 164],
        [714, 180],
        [793, 244],
        [766, 257],
        [816, 334],
        [792, 342],
        [856, 403],
      ],
      [
        [683, 77],
        [752, 103],
        [766, 134],
        [813, 159],
      ],
      [
        [748, 164],
        [674, 192],
        [636, 245],
        [569, 275],
      ],
      [
        [793, 244],
        [855, 271],
        [868, 316],
        [936, 340],
      ],
      [
        [816, 334],
        [743, 358],
        [710, 405],
      ],
    ],
  ].map((a) => a.map(bolt));

  // Times are monotonic seconds. Measure the next interval from the onset
  // of the bolt, independent of frame rate, image resizing and fade duration.
  let nextBolt = Infinity,
    lastBolt = -Infinity,
    variant = 0;
  function scheduleBolt(now) {
    nextBolt = now + 30 + Math.random() * 30;
  }
  function resetLightning() {
    lastBolt = -Infinity;
    nextBolt = Infinity;
    if (storm && !document.hidden && !reduced.matches) scheduleBolt(performance.now() / 1000);
  }
  function lightning(c, t) {
    if (reduced.matches || !Number.isFinite(nextBolt)) return;
    if (t >= nextBolt) {
      lastBolt = t;
      variant = 1 - variant;
      scheduleBolt(t);
    }
    const p = 1;
    const approaching = t >= nextBolt - 0.52;
    const q = approaching ? t - nextBolt : t - lastBolt;
    if (q > 1.64) return;
    const a = arcs[approaching ? 1 - variant : variant];
    const pulse = q < 0 ? exp(q * 6) : exp(-q * 2.65);
    const bright = clamp(pulse * p);
    const x = a[0][0][0];
    c.save();
    c.translate(boltOffset, 0);
    c.globalCompositeOperation = 'screen';
    glow(c, x - 35, 70, 545, 420, '#b2bdff', 0.55 * bright);
    glow(c, 789, 281, 255, 284, '#859aff', 0.47 * bright);
    glow(c, 741, 454, 467, 155, '#a3beff', 0.2 * bright);
    glow(c, 658, 702, 158, 76, '#a8cdff', 0.26 * bright);
    if (q >= 0 && q < 0.92) {
      const fade = clamp((1 - q / 0.92) ** 2 * p * 1.18);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      for (let i = 0; i < a.length; i++) {
        const path = a[i];
        c.beginPath();
        for (const [x, y] of path)
          if (y < q * 5200 + 65) c.lineTo(Math.round(x / 2) * 2, Math.round(y / 2) * 2);
        for (const [w, col, o] of [
          [19, '#718eff', 0.12],
          [8, '#99c9ff', 0.36],
          [3.25, '#effcff', 1],
        ]) {
          c.lineWidth = w * (i ? 0.43 : 1);
          c.strokeStyle = col;
          c.globalAlpha = o * fade * (i ? 0.66 : 1);
          c.stroke();
        }
      }
    }
    c.restore();
  }
  // Allocate the refraction surfaces only on the first hot day.
  let refraction, rg, heatMask, heatLayer, heatContext, heatFade;
  function initHeat() {
    refraction = mk(1190, 440);
    rg = refraction.getContext('2d');
    heatMask = mk(1190, 440);
    makeHeatMask();
    heatLayer = mk();
    heatLayer.className = 'world heat';
    heatLayer.setAttribute('aria-hidden', 'true');
    scene.querySelector('.world.fx').after(heatLayer);
    heatContext = heatLayer.getContext('2d');
    heatFade = heatContext.createLinearGradient(1000, 0, 1195, 0);
    heatFade.addColorStop(0, '#fff');
    heatFade.addColorStop(1, '#fff0');
  }
  function makeHeatMask() {
    const m = heatMask.getContext('2d'),
      data = m.createImageData(1190, 440);
    for (let y = 0; y < 440; y++)
      for (let x = 0; x < 1190; x++) {
        const foot = clamp((1150 - x) / 222),
          upper = smooth((y - 12 + sin(x / 85) * 20) / 95),
          lower = smooth((435 - y - 85 * (1 - foot)) / 86);
        data.data[(y * 1190 + x) * 4 + 3] = Math.round(255 * upper * lower * foot);
      }
    m.putImageData(data, 0, 0);
  }
  function summer(t) {
    const p = 0.6,
      base = world,
      c = heatContext;
    c.clearRect(0, 0, W, H);
    c.drawImage(base, 0, 0);
    c.save();
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#ffdb8d45');
    g.addColorStop(0.5, '#ffe29d6e');
    g.addColorStop(0.82, '#ffc23a35');
    g.addColorStop(1, '#ffad2021');
    c.globalCompositeOperation = 'soft-light';
    c.globalAlpha = Math.min(1, 0.88 * p);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
    // Refract small neighbouring bands of the distant landscape, never the avatar or interface.
    rg.clearRect(0, 0, 1190, 440);
    rg.imageSmoothingEnabled = true;
    const tick = t * 3.7;
    const strip = innerWidth < 760 ? 36 : 22;
    for (let x = 0; x < 1190; x += strip) {
      const off = x * 0.016;
      for (let y = 0; y < 440; y += 3) {
        const xw =
          sin(y * 0.077 + tick + off) +
          0.46 * sin(y * 0.198 + tick * 1.8 - off * 0.64) +
          0.25 * sin(y * 0.352 + tick * 2);
        const yw = sin(y * 0.121 + tick * 1.27 + off * 1.25) + 0.42 * cos(y * 0.241 + tick * 2.3);
        const k = (0.88 + 0.28 * sin(t * 2.6 + off * 2 + y * 0.072)) * p;
        const dx = k * xw * 2.32,
          dy = k * yw * 1.74;
        rg.drawImage(base, Math.max(0, x + dx), 343 + y + dy, strip, 3, x, y, strip, 3);
      }
    }
    rg.globalCompositeOperation = 'destination-in';
    rg.drawImage(heatMask, 0, 0);
    rg.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.9;
    c.drawImage(refraction, 0, 343);
    c.globalAlpha = 1;
    const haze = c.createLinearGradient(0, 298, 0, 771);
    haze.addColorStop(0, '#fff1ac00');
    haze.addColorStop(0.49, '#fff5bb44');
    haze.addColorStop(1, '#fff0ad00');
    c.save();
    c.fillStyle = haze;
    for (let x = 0; x < 1200; x += 5) {
      c.globalAlpha = Math.min(1, p * 0.89) * smooth((1200 - x) / 255);
      c.fillRect(x, 300, 5, 480);
    }
    c.restore();
    c.globalCompositeOperation = 'screen';
    glow(c, 312, 55, 945, 580, '#fff0b1', 0.39 * p);
    glow(c, 631, 499, 720, 137, '#ffda85', 0.24 * p);
    glow(c, 928, 706, 474, 90, '#ffbf45', 0.23 * p);
    // Thin, irregular streaks of heated air rise out of the sunlit fields.
    for (let i = 0; i < 19; i++) {
      const l = leaves[i + 15],
        phase = (t * (0.34 + l.e * 0.2) + l.d) % 1;
      const x0 = 78 + 1040 * l.a,
        y0 = 532 + 205 * l.b - phase * 102;
      const alpha = sin(phase * Math.PI) ** 2 * (0.16 + 0.23 * l.f) * p;
      for (let j = 0; j < 15; j++) {
        const x = x0 + 6 * sin(j * 0.38 + phase * 6 + l.r * 10) + 2 * sin(j * 0.7 + phase * 4);
        c.globalAlpha = alpha * sin((j * Math.PI) / 15);
        c.fillStyle = '#fff1b0';
        c.fillRect(floor(x / 2) * 2, floor(y0 - j * 4), 3.5, 5);
      }
    }
    // Small glints stay on the water.
    for (let i = 0; i < 17; i++) {
      const l = leaves[i],
        x = 21 + l.d * 309,
        y = 787 + l.b * 76;
      const power = pow(clamp(sin(t * 3 + l.a * TAU)), 9);
      c.globalAlpha = clamp(power * p * 0.94);
      c.fillStyle = '#fff9c7';
      c.fillRect(x - 10, y, 20, 2);
      c.fillRect(x - 1, y - 6, 2, 14);
    }
    // Leave the live character, laptop and cat on their own canvas.
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = heatFade;
    c.fillRect(0, 0, W, H);
    c.restore();
  }

  let drops;
  function draw(canvas, id, t) {
    const c = canvas.getContext('2d'),
      w = id >> 1,
      night = id % 2;
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    c.globalAlpha = 1;
    c.imageSmoothingEnabled = true;
    c.clearRect(0, 0, W, H);
    if (w < 0) return;
    if (w === 0 || w === 3) {
      const m = moving.getContext('2d');
      m.clearRect(0, 0, 444, 222);
      m.drawImage(fx[id], -130 + Math.sin(t / 26) * 102, 0);
      m.globalCompositeOperation = 'destination-in';
      m.drawImage(veil, 0, 0);
      m.globalCompositeOperation = 'source-over';
      c.save();
      c.imageSmoothingEnabled = false;
      c.globalAlpha = w === 3 ? (night ? 0.5 : 0.76) : night ? 0.21 : 0.34;
      c.drawImage(moving, 0, 0, W, H);
      c.restore();
      return;
    }
    drops ??= Array.from({ length: 2370 }, () => [rnd() * W, rnd() * H, rnd(), rnd(), rnd()]);
    const rain = w === 1;
    if (storm) {
      wash(c, night ? '#0b1431' : '#203859', 0.12);
      for (let i = 0; i < 7; i++)
        glow(
          c,
          ((((t * -59 + i * 352) % 2450) + 2450) % 2450) - 360,
          445 + 80 * cos(i * 23),
          345,
          480,
          night ? '#8194c5' : '#b7d5e5',
          0.09,
        );
    }
    const slant = storm ? 0.36 + 0.075 * sin(0.9 * t) : 0.235;
    c.fillStyle = rain ? (night ? '#a3cffc' : '#def5ff') : '#fcffff';
    for (let i = 0; i < (storm ? 2370 : rain ? 960 : 580); i++) {
      let [x, y, a, b, d] = drops[i],
        v = storm ? 805 + 790 * a : rain ? 520 + 570 * a : 30 + 78 * a;
      const slope = storm ? slant + 0.04 * b : slant;
      y = ((y + t * v) % (H + 44)) - 22;
      x = rain
        ? (x + W - y * slope) % W
        : (x + W + Math.sin(t * 1.54 + b * 30) * (11 + 15 * a) - ((t * (14 + 20 * d)) % W)) % W;
      const cover = clamp(
        (x - (storm ? 1050 : 1030) + y * (storm ? 0.145 : 0.135)) / (storm ? 242 : 255),
      );
      const front = d > 0.955;
      const visibility = 1 - cover * (front ? (storm ? 0.71 : 0.63) : 1);
      if (visibility <= 0) continue;
      x = Math.floor(x);
      y = Math.floor(y);
      if (rain) {
        c.globalAlpha = (storm ? (0.13 + a * 0.43) * 0.95 : 0.23 + a * 0.45) * visibility;
        const len = 2 + Math.floor((storm ? 7 : 5) * a),
          width = a > 0.78 ? 2 : 1.35;
        for (let q = 0; q < len; q++) c.fillRect(x - Math.round(q * 4 * slope), y + q * 4, width, 4);
      } else {
        const size = 1 + Math.floor(a * 5);
        c.globalAlpha = (0.46 + a * 0.5) * visibility * (0.88 + 0.12 * Math.cos(t * 2 + d * 61));
        if (size >= 4) {
          c.fillRect(x - 2, y + 1, size + 3, size - 2);
          c.fillRect(x, y - 1, size - 1, size + 2);
        } else c.fillRect(x, y, size, size);
      }
    }
    if (rain) {
      for (let i = 0; i < (storm ? 94 : 46); i++) {
        const [a, b, s, u, v] = drops[i],
          x = 5 + 425 * u,
          y = 785 + v * 101;
        if (x > 315 + (887 - y) * 1.2) continue;
        const p = (t * (0.98 + s) + a) % 1,
          r = Math.round(3 + p * 18);
        c.globalAlpha = (1 - p) * 0.85;
        c.fillRect(x - r * 0.52, y - r * 0.23, r, 1.7);
        c.fillRect(x - r * 0.52, y + r * 0.23, r, 1.7);
        for (const sign of [-1, 1]) {
          c.fillRect(x + sign * r * 0.76 - r * 0.23, y, r * 0.46, 2);
          if (storm && p < 0.28) c.fillRect(x + sign * p * 12, y - 3 - p * 12, 2, 3);
        }
      }
    }
    c.globalAlpha = 1;
  }
  const chip = document.getElementById('weather-place');
  const effects = mk();
  effects.hidden = true;
  effects.className = 'world precip';
  effects.setAttribute('aria-hidden', 'true');
  document.querySelector('.town-lights').after(effects);
  // On portrait screens the title sits in extra sky above the panorama.
  // Sample rain and snow from the open sky, fading out where the two layers meet.
  const sky = mk(1, 1);
  sky.className = 'sky-drops';
  sky.hidden = true;
  sky.setAttribute('aria-hidden', 'true');
  effects.after(sky);
  const scene = effects.parentElement;
  function sizeSky() {
    const area = scene.getBoundingClientRect();
    const image = effects.getBoundingClientRect();
    const gap = image.top - area.top;
    // Shift a distant strike into the visible strip of mountains on a narrow screen.
    const position = parseFloat(getComputedStyle(effects).objectPosition) / 100;
    const left = Math.max(0, W - (image.width * H) / Math.max(1, image.height)) * position;
    boltOffset = Math.min(310, Math.max(0, left - 555));
    sky.hidden = gap < 2 || (current !== 1 && current !== 2);
    if (sky.hidden) return;
    const height = gap + image.height * 0.19;
    sky.style.height = height + 'px';
    const scale = Math.min(1.65, 1024 / area.width, 690 / height);
    sky.width = Math.round(area.width * scale);
    sky.height = Math.round(height * scale);
  }
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const backdrops = ['cloud', 'rain', 'snow', 'fog'];
  let current = -1,
    revision = 0,
    frame,
    nextDraw = 0,
    maskReady = false;

  let windy = false,
    storm = false,
    hot = false,
    boltOffset = 0,
    lastHeat = -Infinity;
  function daylight() {
    const h = Number(document.documentElement.dataset.weatherHour || new Date().getHours());
    return h >= 6 && h < 19;
  }
  function update(now) {
    if (document.hidden || (current < 0 && !windy && !hot)) return;
    const mist = current === 0 || current === 3;
    const t = now / 1000;
    if (now + 1 >= nextDraw) {
      const period = mist && !windy ? 100 : hot && !windy ? 50 : 1000 / 30;
      nextDraw = (nextDraw && now - nextDraw < period ? nextDraw : now) + period;
      const night = document.documentElement.classList.contains('night-ink');
      const index = current * 2 + Number(night);
      if (mist && !fx[index]) {
        if (!maskReady) {
          softEdge();
          maskReady = true;
        }
        fx[index] = vapor(current, index % 2);
      }
      if (!effects.hidden) {
        draw(effects, index, t);
        if (!sky.hidden) {
          const c = sky.getContext('2d');
          c.clearRect(0, 0, sky.width, sky.height);
          c.drawImage(effects, 0, 0);
        }
        // Do not duplicate the flash or the leaves in the mobile sky extension.
        const c = effects.getContext('2d');
        if (storm) lightning(c, t);
        if (windy) breeze(c, t, 1, night);
      }
      if (hot && daylight() && now - lastHeat >= 49) {
        if (!heatLayer) initHeat();
        heatLayer.hidden = false;
        summer(t);
        lastHeat = now;
      } else if (heatLayer && (!hot || !daylight())) heatLayer.hidden = true;
    }
    if (!reduced.matches) frame = requestAnimationFrame(update);
  }
  function restart() {
    cancelAnimationFrame(frame);
    sizeSky();
    nextDraw = 0;
    lastHeat = -Infinity;
    update(performance.now());
    if (reduced.matches) chip.dispatchEvent(new Event('weatherdrawn'));
  }
  let flashRequested = false;
  function flash() {
    if (reduced.matches || chip.dataset.demo !== '폭우') return;
    // A first visit may still be decoding the rain backdrop.
    flashRequested = !storm;
    if (storm) nextBolt = performance.now() / 1000 + 0.48;
  }
  async function change() {
    const request = ++revision;
    if (chip.dataset.demo !== '폭우') flashRequested = false;
    let type = Number(chip.dataset.effect ?? -1);
    const nextStorm = type === 1 && chip.dataset.storm === 'true';
    const nextWind = chip.dataset.windy === 'true';
    const nextHeat = type < 0 && chip.dataset.hot === 'true';
    if (type === current && nextStorm === storm && nextWind === windy && nextHeat === hot) return;
    let base = type === current ? actor.base : world;
    if (type !== current && backdrops[type]) {
      const image = new Image();
      image.src = 'assets/weather/' + backdrops[type] + '.webp';
      try {
        await image.decode();
        base = image;
      } catch {
        type = -1;
      }
      if (request !== revision) return;
    }
    const wasStorm = storm;
    current = type;
    windy = nextWind;
    hot = nextHeat;
    storm = type === 1 && nextStorm;
    if (storm !== wasStorm) resetLightning();
    if (storm && flashRequested) flash();
    if (type < 0) delete document.body.dataset.sky;
    else document.body.dataset.sky = String(type);
    if (heatLayer) heatLayer.hidden = !hot;
    effects.hidden = type < 0 && !windy;
    actor.base = base;
    redraw();
    restart();
  }
  function playbackChanged() {
    resetLightning();
    restart();
  }
  document.addEventListener('visibilitychange', playbackChanged);
  const resize = new ResizeObserver(restart);
  resize.observe(scene);
  resize.observe(effects);
  reduced.addEventListener('change', playbackChanged);
  window.addEventListener('scenetime', restart);
  chip.addEventListener('trybolt', flash);
  chip.addEventListener('weatherchange', change);
  if (reduced.matches) chip.dispatchEvent(new Event('weatherdrawn'));
  change();
};
