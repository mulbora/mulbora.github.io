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

  // Window apertures on the original 1774 x 887 panorama. Unlit panes stay dark.
  const castle = [
    [992,388,3,6,1],[1004,389,3,6,.68],
    [959,422,3,6,.80],[968,422,3,6,.97],[977,422,3,6,.76],
    [993,419,3,7,.96],[1005,423,2,5,.52],
    [929,433,3,6,.91],[941,434,2,3,.49],
    [1028,411,3,6,.86],[1037,411,3,6,.64],[1027,419,2,4,.55],
    [1017,432,3,6,.67],[1024,432,3,6,.52],[1058,441,3,9,.56],
    [1080,448,3,4,.87],[1089,449,2,5,.5],[871,465,2,3,.42]
  ];
  const village = [
    [176,609,3,5,.73],[184,609,3,5,.48],[227,604,3,5,.56],
    [259,609,3,5,.72],[266,609,3,6,.87],[274,609,3,5,.54],
    [300,597,2,4,.5],[314,597,3,4,.46],[322,597,3,4,.59],
    [335,612,3,4,.75],[339,611,2,4,.64],[365,612,2,4,.46],
    [400,592,3,5,.57],[407,592,4,5,.62],
    [439,566,3,7,.89],[449,567,2,6,.58],
    [438,632,3,5,.65],[464,621,3,6,.69],[471,621,4,7,.94],[479,621,4,7,.76],
    [495,623,3,6,.48],[510,631,3,6,.68],[519,631,4,6,.78],[549,628,3,4,.46],
    [737,578,3,3,.48],[743,578,2,3,.43],[774,576,3,4,.51],
    [828,660,3,4,.52],[859,653,3,4,.67],[865,653,2,4,.53],
    [895,657,4,7,.8],[904,657,4,7,.65],[913,657,4,7,.84],
    [934,654,3,6,.52],[946,655,3,5,.59],
    [913,581,2,5,.50],[946,578,3,3,.55],[953,578,2,3,.48],[987,579,2,3,.39]
  ];

  // Scatter the switch-on order across the landscape, consistently on every visit.
  const panes = [...castle, ...village];
  const order = panes.map((_, i) => i).sort((a, b) => (a * .618034 % 1) - (b * .618034 % 1));
  const duration = 2 * 3600;
  const fade = 8 * 60;
  const starts = [];
  order.forEach((index, rank) => {
    starts[index] = (duration - fade) * rank / (panes.length - 1);
  });
  let previousTime;
  function drawLights(seconds) {
    // 19:00–21:00 local time, played backwards at 04:00–06:00.
    const elapsed = seconds >= 19 * 3600 ? seconds - 19 * 3600 : 6 * 3600 - seconds;
    const time = Math.min(duration, Math.max(0, elapsed));
    const changing = elapsed >= 0 && elapsed <= duration;
    // Stars share the two-hour dusk/dawn clock, with a smooth overall fade.
    const progress = time / duration;
    document.documentElement.classList.toggle('starry', time > 0);
    style.setProperty('--starlight', progress * progress * (3 - 2 * progress));

    const layer = document.querySelector('.town-lights');
    if (!layer || time === previousTime) return changing;
    if (!time && previousTime == null) {
      previousTime = time;
      return changing;
    }
    const ctx = layer.getContext('2d');
    if (!ctx) return false;
    previousTime = time;
    ctx.clearRect(0, 0, layer.width, layer.height);
    if (!time) return changing;

    const levels = panes.map((pane, i) => {
      const p = Math.min(1, Math.max(0, (time - starts[i]) / fade));
      return pane[4] * p * p * (3 - 2 * p);
    });
    // Draw halos before their bright centers, preserving the original window colors.
    panes.forEach(([x,y,w,h], i) => {
      if (!levels[i]) return;
      const radius = 5 + h * 1.18;
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.scale(radius, radius * 1.1);
      const light = ctx.createRadialGradient(0,0,0,0,0,1);
      light.addColorStop(0, '#ffb232');
      light.addColorStop(.29, 'rgba(255,145,27,.52)');
      light.addColorStop(.64, 'rgba(255,119,20,.16)');
      light.addColorStop(1, 'rgba(245,102,24,0)');
      ctx.fillStyle = light;
      ctx.globalAlpha = levels[i] * .72;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    });
    ctx.save();
    panes.forEach(([x,y,w,h,peak], i) => {
      if (!levels[i]) return;
      ctx.globalAlpha = levels[i];
      ctx.fillStyle = peak > .8 ? '#ffcf3d' : '#ff9c1d';
      ctx.fillRect(x,y,w,h);
      ctx.fillStyle = '#ffed72';
      ctx.fillRect(x + (w >= 3 ? 1 : 0), y+1, Math.max(1,w-2), Math.max(1,h-2));
      ctx.globalAlpha = .54 * levels[i];
      ctx.fillStyle = '#ffb231';
      ctx.fillRect(x-1,y+h,w+2,1);
    });
    ctx.restore();
    return changing;
  }

  function sync() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = new Date();
    const fixedHour = document.documentElement.dataset.weatherHour;
    const seconds = fixedHour ? Number(fixedHour) * 3600 :
      now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const changing = drawLights(seconds);
    let current = night;
    let interval = changing ? 5 : 60;
    for (const next of changes) {
      const delta = seconds - next.hour * 3600;
      if (delta < -halfFade) break;
      if (delta < halfFade) {
        const t = (delta + halfFade) / (2 * halfFade);
        show(current, next, t * t * (3 - 2 * t));
        current = null;
        interval = Math.min(interval, 10);
        break;
      }
      current = next;
    }
    if (current) show(current, current, 0);
    if (!fixedHour) timer = setTimeout(sync, (interval - seconds % interval) * 1000 - now.getMilliseconds());
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelector('.town-lights')?.addEventListener('contextrestored', () => {
      previousTime = undefined;
      sync();
    });
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('scenetime', sync);
  window.addEventListener('pageshow', sync);
  sync();
})();
