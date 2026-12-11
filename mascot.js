// Keep one registration point for the whole sprite. Only composite the moving part.
(() => {
  const atlas = new Image();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const atlasSize = 128;
  const tail = new Path2D('M98 60 L95 65 89 70 85 75 83 81 84 86 88 91 91 96 94 102 94 113 93 118 100 121 128 121 128 60 Z');

  function drawTail(ctx, frame) {
    if (!frame) return;
    ctx.save();
    ctx.clip(tail);
    ctx.clearRect(0, 0, 128, 128);
    // The original tiles were centred on their full silhouettes, including the tail.
    const left = [0, 4, 5][frame];
    ctx.drawImage(atlas, 128 * frame, 0, 128, 128, left, 0, 128, 128);
    ctx.restore();
  }

  function blink(ctx, frame) {
    if (!frame) return;
    // Both eyelids follow the slight tilt of the original face.
    for (const [x, y, w, h] of [[36, 50, 10, 10], [64, 58, 11, 10]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(.21);
      ctx.beginPath();
      ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#f6eef2';
      ctx.fillRect(-w, -h, 2*w, frame === 1 ? h+2 : 2*h);
      ctx.strokeStyle = '#301d30';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-w+2, 3);
      ctx.quadraticCurveTo(0, frame === 1 ? 0 : -4, w-2, 3);
      ctx.stroke();
      ctx.restore();
    }
  }

  function install(el) {
    const kind = ['projects','publishing','career','education'].find(k => el.closest('.'+k));
    if (!kind) return;
    const cycles = {
      projects: [[0,1550],[1,160],[2,350],[1,170],[0,300],[1,175],[2,250],[1,155]],
      publishing: [[0,2100],[1,65],[2,140],[1,65],[0,3100],[1,65],[2,120],[1,65],[0,150],[1,65],[2,100],[1,65]],
      career: [[0,175],[1,175],[2,175],[3,175]],
      education: [[0,2400],[1,360],[2,460],[3,850],[0,600]]
    };
    const cycle = cycles[kind];
    const pinned = kind === 'projects' || kind === 'publishing';
    let ctx;
    if (pinned) {
      const layer = document.createElement('canvas');
      layer.width = layer.height = atlasSize;
      layer.style.cssText='width:100%;height:100%;display:block;image-rendering:pixelated';
      ctx = layer.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled=false;
      el.style.backgroundImage='none';
      el.append(layer);
    }
    let timer, index = 0, visible = true;
    function tick() {
      clearTimeout(timer);
      if (!visible || document.hidden) return;
      const paused = reduce.matches;
      if (paused) index = 0;
      const [frame, duration] = cycle[index];
      if (pinned) {
        ctx.clearRect(0,0,128,128);
        ctx.drawImage(atlas,0,0,128,128,0,0,128,128);
        if (kind === 'projects') drawTail(ctx,frame);
        else blink(ctx,frame);
      } else el.style.backgroundPositionX = (frame * 100/3)+'%';
      if (paused) return;
      index=(index+1)%cycle.length;
      timer=setTimeout(tick,duration);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (visible === entry.isIntersecting) return;
      visible = entry.isIntersecting;
      el.style.animationPlayState = visible ? 'running' : 'paused';
      tick();
    });
    observer.observe(el.parentElement);
    reduce.addEventListener('change',tick);
    document.addEventListener('visibilitychange',tick);
    tick();
  }
  atlas.onload=()=>document.querySelectorAll('.cat i').forEach(install);
  atlas.src='assets/web/milk-frames.webp';
})();
