// The clock in daylight.js controls visibility. Only rebuild on layout changes.
(() => {
  const sky = document.querySelector('.star-field');
  const scene = sky.closest('.scene');
  const panorama = scene.querySelector('.town-lights');

  function layout() {
    if (!sky.getClientRects().length) return;
    const rect = scene.getBoundingClientRect();
    const bounds = panorama.getBoundingClientRect();
    const style = getComputedStyle(panorama);
    const [px, py] = style.objectPosition.split(' ').map(v => parseFloat(v) / 100);
    const scale = Math.max(bounds.width / panorama.width, bounds.height / panorama.height);
    const left = bounds.left - rect.left + (bounds.width - panorama.width * scale) * px;
    const top = bounds.top - rect.top + (bounds.height - panorama.height * scale) * py;
    // The portrait layout extends the sky above the masked image.
    const extension = style.maskImage !== 'none' ? bounds.top - rect.top + bounds.height * .085 : 0;
    const avoid = [...scene.querySelectorAll('.role, .title h1, .title h2, .buttons .btn')].map(el => {
      const box = el.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(el);
      const right = el.classList.contains('btn') ? box.right : range.getBoundingClientRect().right;
      return {
        left: box.left - rect.left - 14, top: box.top - rect.top - 12,
        right: right - rect.left + 14, bottom: box.bottom - rect.top + 13
      };
    });

    // Trace clear sky in original panorama coordinates, avoiding trees and clouds.
    function clearSky(x, y) {
      if (avoid.some(b => x > b.left && x < b.right && y > b.top && y < b.bottom)) return false;
      if (y < extension - 5) return true;
      const u = (x - left) / scale, v = (y - top) / scale;
      return u <= 967 && v <= 374 && !(u > 735 && v > 310) &&
        !(u > 852 && v > 250) && !(u < 110 && v > 355);
    }

    // Stable positions across visits and independent phases for each star.
    let seed = 73519;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const width = rect.width, limit = Math.max(extension, top + 374 * scale);
    const mobile = width <= 760;
    const count = Math.max(12, Math.min(135, Math.round(width * limit / (mobile ? 4200 : 5900))));
    const glints = Math.max(2, Math.round(count * .085));
    const spacing = mobile ? [0, 14, 22, 62] : [0, 18, 33, 108];
    const colors = ['#fff1cf', '#e2edff', '#c9e4ff', '#e2edff', '#e2efff'];
    const points = [], fragment = document.createDocumentFragment();
    for (let k = 0; k < 1500 && points.length < count; k++) {
      const x = Math.round(10 + random() * (width - 20));
      const y = Math.round(10 + random() * (limit - 20));
      if (!clearSky(x, y)) continue;
      const size = points.length < glints ? 3 : random() < .45 ? 2 : 1;
      if (points.some(p => Math.hypot(x - p.x, y - p.y) < spacing[size])) continue;
      const star = document.createElement('i');
      const speed = 3.8 + random() * 5.4, phase = -random() * speed;
      const color = colors[Math.floor(random() * colors.length)];
      const hi = size === 3 ? .95 : size === 2 ? .48 + random() * .35 : .35 + random() * .32;
      if (size === 3) star.className = 'glint';
      star.style.cssText = `left:${x}px;top:${y}px;color:${color};--dot:${Math.min(2, size)}px;
        --speed:${speed}s;--phase:${phase}s;--hi:${hi};--mid:${hi * .68};--lo:${hi * .33}`;
      points.push({x, y});
      fragment.append(star);
    }
    sky.replaceChildren(fragment);
  }

  document.fonts.ready.then(() => {
    const observer = new ResizeObserver(layout);
    observer.observe(sky);
    observer.observe(scene.querySelector('.title'));
    observer.observe(panorama);
  });
})();
