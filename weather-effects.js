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
  const lut = Float32Array.from({ length: 65536 }, rnd);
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
        p.data.set([...color, Math.round(alpha * 255)], i);
      }
    c.putImageData(p, 0, 0);
    return cloud;
  }
  const drops = Array.from({ length: 1000 }, () => [rnd() * W, rnd() * H, rnd(), rnd(), rnd()]);
  function draw(canvas, id, t) {
    const c = canvas.getContext('2d'),
      w = id >> 1,
      night = id % 2;
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    c.globalAlpha = 1;
    c.imageSmoothingEnabled = true;
    c.clearRect(0, 0, W, H);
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
    const rain = w === 1;
    c.fillStyle = rain ? (night ? '#a3cffc' : '#def5ff') : '#fcffff';
    for (let i = 0; i < (rain ? 960 : 580); i++) {
      let [x, y, a, b, d] = drops[i],
        v = rain ? 520 + 570 * a : 30 + 78 * a;
      y = ((y + t * v) % (H + 44)) - 22;
      x = rain
        ? (x + W - y * 0.235) % W
        : (x + W + Math.sin(t * 1.54 + b * 30) * (11 + 15 * a) - ((t * (14 + 20 * d)) % W)) % W;
      const cover = clamp((x - 1030 + y * 0.135) / 255);
      const front = d > 0.955;
      const visibility = 1 - cover * (front ? 0.63 : 1);
      if (visibility <= 0) continue;
      x = Math.floor(x);
      y = Math.floor(y);
      if (rain) {
        c.globalAlpha = (0.23 + a * 0.45) * visibility;
        const len = 2 + Math.floor(5 * a),
          width = a > 0.78 ? 2 : 1.35;
        for (let q = 0; q < len; q++) c.fillRect(x - q, y + q * 4, width, 4);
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
      for (let i = 0; i < 46; i++) {
        const [a, b, s, u, v] = drops[i],
          x = 5 + 425 * u,
          y = 785 + v * 101;
        if (x > 315 + (887 - y) * 1.2) continue;
        const p = (t * (0.98 + s) + a) % 1,
          r = Math.round(3 + p * 18);
        c.globalAlpha = (1 - p) * 0.85;
        c.fillRect(x - r * 0.52, y - r * 0.23, r, 1.7);
        c.fillRect(x - r * 0.52, y + r * 0.23, r, 1.7);
        for (const sign of [-1, 1]) c.fillRect(x + sign * r * 0.76 - r * 0.23, y, r * 0.46, 2);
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
    last = 0,
    maskReady = false;

  function update(now) {
    if (document.hidden || current < 0) return;
    const mist = current === 0 || current === 3;
    if (!last || now - last >= (mist ? 100 : 1000 / 30)) {
      const index = current * 2 + (document.documentElement.classList.contains('night-ink') ? 1 : 0);
      if (mist && !fx[index]) {
        if (!maskReady) {
          softEdge();
          maskReady = true;
        }
        fx[index] = vapor(current, index % 2);
      }
      draw(effects, index, now / 1000);
      if (!sky.hidden) {
        const c = sky.getContext('2d');
        c.clearRect(0, 0, sky.width, sky.height);
        c.drawImage(effects, 0, 0);
      }
      last = now;
    }
    if (!reduced.matches) frame = requestAnimationFrame(update);
  }
  function restart() {
    cancelAnimationFrame(frame);
    sizeSky();
    last = 0;
    update(performance.now());
  }
  async function change() {
    const request = ++revision;
    let type = Number(chip.dataset.effect ?? -1);
    if (type === current) return;
    let base = world;
    // Load just one pre-rendered weather variant. Keep the old image until decoding finishes.
    if (backdrops[type]) {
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
    current = type;
    if (type < 0) delete document.body.dataset.sky;
    else document.body.dataset.sky = String(type);
    effects.hidden = type < 0;
    actor.base = base;
    redraw();
    restart();
  }
  document.addEventListener('visibilitychange', restart);
  const resize = new ResizeObserver(restart);
  resize.observe(scene);
  resize.observe(effects);
  reduced.addEventListener('change', restart);
  chip.addEventListener('weatherchange', change);
  change();
};
