// The visitor's local clock drives the panorama, including the mobile sky.
(() => {
  // Filter order matches the four previews. Night uses contrast after brightness.
  const evening = { filter: [.51, 0, 15, 1, .94, 1.03], tint: [30, 56, 108, .145] };
  const night = { filter: [.61, 0, 25, 1.14, .72, 1], tint: [0, 0, 0, 0], depth: 1 };
  const changes = [
    { hour: 6, filter: [.63, .12, 0, .94, 1.025, 1], tint: [225, 225, 197, .035] },
    { hour: 12, filter: [1, 0, 0, 1, 1, 1], tint: [0, 0, 0, 0] },
    { hour: 17, filter: [.74, .36, -12, .93, 1.01, 1], tint: [255, 175, 107, .085] },
    { hour: 19, ...evening },
    { hour: 21, ...night }
  ];
  const halfFade = 15 * 60;
  const style = document.documentElement.style;
  let timer;

  function show(from, to, t) {
    const mix = (a, b) => a + (b - a) * t;
    const [sat, sepia, hue, contrast, light, finalContrast] =
      from.filter.map((value, i) => mix(value, to.filter[i]));
    const depth = mix(from.depth || 0, to.depth || 0);
    style.setProperty('--midnight', depth);
    document.documentElement.classList.toggle('night-ink', depth >= .35);
    const a = from.tint, b = to.tint;
    const alpha = mix(a[3], b[3]);
    // Interpolate premultiplied colors so the untinted afternoon stays clear.
    const rgb = [0, 1, 2].map(i => alpha ? mix(a[i] * a[3], b[i] * b[3]) / alpha : 0);
    style.setProperty('--sky-filter', alpha || depth ?
      `saturate(${sat}) sepia(${sepia}) hue-rotate(${hue}deg) contrast(${contrast}) brightness(${light}) contrast(${finalContrast})` : 'none');
    style.setProperty('--sky-tint', `rgba(${rgb.join(',')},${alpha})`);
  }

  function sync() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = new Date();
    const seconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    let current = night;
    for (const next of changes) {
      const delta = seconds - next.hour * 3600;
      if (delta < -halfFade) break;
      if (delta < halfFade) {
        const t = (delta + halfFade) / (2 * halfFade);
        show(current, next, t * t * (3 - 2 * t));
        timer = setTimeout(sync, 10000 - now.getMilliseconds());
        return;
      }
      current = next;
    }
    show(current, current, 0);
    timer = setTimeout(sync, (60 - now.getSeconds()) * 1000 - now.getMilliseconds());
  }

  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pageshow', sync);
  sync();
})();
