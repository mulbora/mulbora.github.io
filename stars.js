// The clock in daylight.js controls visibility. Only rebuild on layout changes.
(() => {
  const sky = document.querySelector('.star-field');
  const scene = sky.closest('.scene');
  const panorama = scene.querySelector('.town-lights');

  function findPath(width, mobile, rightSky, topSky) {
    // The meteor follows a single uninterrupted line behind the title lettering.
    const rect = scene.getBoundingClientRect();
    const heading = scene.querySelector('.title h1');
    const box = heading.getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(heading);
    const bounds = text.getBoundingClientRect();
    const variant = pass % 3;
    const centerX = bounds.left - rect.left + bounds.width * [.51, .43, .60][variant];
    const centerY = box.top - rect.top + box.height * [.50, .37, .63][variant];
    const x = Math.round(Math.min(width-10, topSky > centerY*.6 ? width-10 : rightSky - 9)
                        - [0,.045,.015][variant] * width);
    const y = Math.round(Math.min(centerY * [.16,.32,.12][variant], 54));
    const slope = Math.min(.65, (centerY-y)/Math.max(1,x-centerX));
    const len = x + Math.round(Math.max(14, x*.035));
    return {x,y,len,slope,mobile};
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let choosePath, frame, timer, pass = 0;

  function isMeteorTime(now) {
    const fixedHour = document.documentElement.dataset.weatherHour;
    if (fixedHour) return fixedHour === '23';
    return now.getHours() >= 21 || now.getHours() < 4;
  }

  function schedule() {
    clearTimeout(timer);
    if (document.hidden || reduced.matches) return;
    const now = new Date();
    if (!isMeteorTime(now)) {
      if (document.documentElement.dataset.weatherHour) return;
      const evening = new Date(now);
      evening.setHours(21, 0, 0, 0);
      timer = setTimeout(schedule, evening - now);
      return;
    }
    // Measure each interval from the start of the previous pass.
    timer = setTimeout(shoot, 30000 + Math.random() * 30000);
  }

  function restart() {
    cancelAnimationFrame(frame);
    scene.querySelector('.meteor')?.remove();
    schedule();
  }

  function shoot() {
    schedule();
    if (document.hidden || reduced.matches || !isMeteorTime(new Date())) return;
    const path = choosePath?.();
    if (!path) return;
    pass++;
    const {x,y,len,slope,mobile} = path;
    const margin=18, speed=mobile?1650:1920;
    const canvas=document.createElement('canvas');
    canvas.className='meteor';
    canvas.setAttribute('aria-hidden','true');
    canvas.width=Math.ceil(len+2*margin);
    canvas.height=Math.ceil(len*slope+2*margin);
    canvas.style.cssText='position:absolute;z-index:0;pointer-events:none;left:'+(x-len-margin)+'px;top:'+(y-margin)+'px;image-rendering:pixelated';
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    sky.after(canvas);
    const unit=mobile?1.5:2;
    const clamp=t=>Math.min(1,Math.max(0,t));
    const smooth=t=>clamp(t)**2*(3-2*clamp(t));
    const dot=(x,y,w,color,alpha)=>{
      if(alpha<=0)return;
      ctx.globalAlpha=clamp(alpha);ctx.fillStyle=color;
      ctx.fillRect(Math.round(x-w/2),Math.round(y-w/2),w,w);
    };
    const sparks=[[.14,-2],[.25,3],[.30,0],[.39,-3],[.46,2],[.57,-2],[.62,4],[.73,0],[.8,-2]];
    let born;
    function draw(now){
      if(born===undefined)born=now;
      const age=(now-born)/speed;
      if (age >= 1.28 || !isMeteorTime(new Date())) {
        canvas.remove();
        return;
      }
      ctx.clearRect(0,0,canvas.width,canvas.height);
      const t=clamp(age), d=len*t;
      const hx=margin+len-d,hy=margin+d*slope;
      const light=smooth(t/.12)*smooth((1-t)/.085);
      const tail=Math.min(len*.27,mobile?84:148);
      const end=Math.min(len,age*len);
      const begin=Math.max(0, Math.ceil((age*len-tail)/unit)*unit);
      for(let s=begin;s<end;s+=unit){
        const k=1-(age*len-s)/tail;
        const power=k*k*smooth(s/(len*.11))*smooth((len-s)/(len*.08));
        const tx=margin+len-s,ty=margin+s*slope;
        dot(tx,ty,unit<2?3:4,'#65aaff',power*.32);
        dot(tx,ty,k>.65?2:1,k>.79?'#fff3bf':'#bbdcff',power*.97);
      }
      for(const [when,dy] of sparks){
        const lag=(age-when)/.34;
        if(lag>0 && lag<1){
          const dist=len*when;
          dot(margin+len-dist,margin+dist*slope+dy,dy===0?2:1,'#d3eaff',.7*Math.sin(lag*Math.PI)*(1-lag));
        }
      }
      if(light>0){
        const halo=ctx.createRadialGradient(hx,hy,0,hx,hy,12);
        halo.addColorStop(0,'#fdedc3');halo.addColorStop(.28,'#abcfff');halo.addColorStop(1,'rgba(92,152,255,0)');
        ctx.globalAlpha=.48*light;ctx.fillStyle=halo;ctx.fillRect(hx-12,hy-12,24,24);
        for(const [dx,dy] of [[0,2],[0,-2],[-2,0],[2,0]])dot(hx+dx,hy+dy,2,'#fff1bf',light*.92);
        dot(hx,hy,3,'#ffffff',light);
      }
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
  }

  document.addEventListener('visibilitychange', restart);
  window.addEventListener('scenetime', restart);
  reduced.addEventListener('change', restart);
  schedule();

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
    choosePath = () => findPath(width, mobile, left + 957 * scale, extension);
  }

  document.fonts.ready.then(() => {
    const observer = new ResizeObserver(layout);
    observer.observe(sky);
    observer.observe(scene.querySelector('.title'));
    observer.observe(panorama);
  });
})();
