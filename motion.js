const MEOW_SECONDS = 2.2;
// Coordinates in a 432px window of the unscaled 1774 × 887 panorama.
function drawScene(c, art, meow, work) {
  const {base,milk,patch}=art;
  const pi=Math.PI, clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>.5-.5*Math.cos(pi*clamp(x));
  c.save(); c.imageSmoothingEnabled=false;
  c.translate(1160,244);
  c.drawImage(base,1160,244,432,432,0,0,432,432);
  function shape(pts) {
    c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();
  }
  function paint(col,pts){shape(pts); c.fillStyle=col;c.fill()}
  function glow(x,y,r,col,alpha) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,'rgba(12,150,255,0)');
    c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
  }
  // Milk's face stays on the scene even between calls.
  {
    const pulse=(a,b,d,e)=>ease((meow-a)/(b-a))*ease((e-meow)/(e-d));
    const eyes=pulse(.11,.39,1.58,1.92);
    const lift=pulse(.2,.84,1.15,2.04);
    const call=pulse(.52,.83,.99,1.54);
    const jaw=call*(1-.18*ease((meow-.84)/.22));
    const lean=pulse(.28,1.06,1.24,2.15);
    c.save();
    shape([257,314,272,303,275,281,343,280,350,326,345,332,337,335,280,356,278,360,259,348]);
    c.clip();c.drawImage(patch,0,0);c.restore();
    paint('#fffdf7',[283,344,324,329,347,335,349,352,323,368,295,372,283,365]);

    // The transparent sprite is in a 627-unit square. Its gaze and blush
    // follow the head, while the neck, paws and tail remain at rest.
    c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.translate(303-1.8*lean,329-4.4*lift-.9*jaw);
    c.rotate(.049*lean);c.translate(-54,-67);c.scale(108/627,108/627);
    // The ears and outer cheeks keep their outline. At the chest the
    // underside of the chin is defined by a small patch of shaded fur.
    const neck=193+20*lean;
    c.save();
    c.beginPath();c.moveTo(0,0);c.lineTo(627,0);c.lineTo(627,627);
    c.lineTo(509,627);c.lineTo(509,498);
    c.bezierCurveTo(459,532,392,550,325,553);
    c.quadraticCurveTo(263,557,neck,533);
    c.lineTo(neck,627);c.lineTo(0,627);c.closePath();c.clip();
    // Anchor each ear at its base and keep the earlier, shorter tips.
    const sx=milk.width/627, sy=milk.height/627;
    const earScale=.87;
    for(const [x,w,root,bx,by,bounds] of [
      [0,298,165,191,244,[0,0,297,0,297,184,235,207,179,240,132,271,0,271]],
      [378,249,185,468,310,[378,0,627,0,627,364,514,364,481,311,433,274,378,212]]
    ]){
      c.save();c.translate(bx,by);c.scale(earScale,earScale);c.translate(-bx,-by);
      shape(bounds);c.clip();
      const inset=root*.15;
      c.drawImage(milk,x*sx,0,w*sx,root*sy,x,inset,w,root-inset+.6);
      c.drawImage(milk,x*sx,root*sy,w*sx,(627-root)*sy,x,root,w,627-root);
      c.restore();
    }
    // Leave the crown and both cheek tufts at the original face scale.
    shape([0,263,122,263,154,252,186,223,235,201,260,180,296,160,352,155,386,187,411,220,438,254,474,284,502,321,520,350,627,350,627,627,0,627]);
    c.clip();c.drawImage(milk,0,0,627,627);c.restore();
    const shade=c.createLinearGradient(0,523,0,608);
    shade.addColorStop(0,'#eee6e7');shade.addColorStop(1,'#e6dfe6');
    c.fillStyle=shade;c.beginPath();c.moveTo(neck-2,532);
    c.bezierCurveTo(274,559,414,554,509,497);
    c.quadraticCurveTo(476,532,417,551);
    c.quadraticCurveTo(385,559,358,594);
    c.lineTo(365,569);c.quadraticCurveTo(308,584,265,554);
    c.lineTo(239,555);c.lineTo(251,547);
    c.quadraticCurveTo(217,548,neck-2,532);c.fill();
    if(eyes<1){
      const eyelid=(box,cx,cy,tilt)=>{
        c.save();shape(box);c.clip();
        c.fillStyle='#fcf8f6';c.fillRect(0,0,627,627);
        if(eyes>.04){
          c.save();c.translate(cx,cy);c.rotate(tilt);
          c.beginPath();c.ellipse(0,-5,93,eyes*97,0,0,2*pi);c.clip();
          c.rotate(-tilt);c.translate(-cx,-cy);
          c.drawImage(milk,0,0,627,627);c.restore();
        }
        c.translate(cx,cy);c.rotate(tilt);c.globalAlpha=1-ease(eyes/.36);
        paint('#191a35',[-53,12,-53,-4,-43,-4,-43,-14,-31,-14,-31,-23,28,-23,28,-15,41,-15,41,-6,52,-6,52,13,38,13,38,4,26,4,26,-4,-28,-4,-28,4,-39,4,-39,12]);
        c.restore();
      };
      eyelid([118,290,248,290,247,410,214,438,161,435,152,414,117,398],185,375,.12);
      eyelid([304,332,450,331,452,442,411,459,391,470,329,469,304,443],377,407,.09);
    }
    if(jaw>.025){
      c.save();c.translate(263,474);c.rotate(.10);c.scale(.72+.28*jaw,jaw);
      paint('#411e35',[-35,1,-12,1,0,-6,14,1,36,1,36,25,29,25,29,43,17,43,17,51,-17,51,-17,43,-29,43,-29,25,-35,25]);
      paint('#fc869e',[-22,30,-12,30,-12,24,12,24,12,30,22,30,22,39,12,39,12,44,-12,44,-12,39,-22,39]);
      c.restore();
    }
    c.restore();
  }
  let power = 0;
  if (work>=0 && work<5.8) {
    const t=work;
    power=ease(t/.7)*ease((5.8-t)/.92)*(.955+.045*Math.sin(t*4.3));
    c.save();c.globalAlpha=power;
    // Reflected cool light on the surfaces facing the display, with the lid as an occluder.
    const tint=(path,x,y,r,inner,outer,opacity)=>{
      c.save();shape(path);c.clip();let g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,inner);g.addColorStop(.65,outer);g.addColorStop(1,'rgba(36,129,248,0)');
      c.globalAlpha*=opacity;c.fillStyle=g;c.fillRect(0,0,432,432);c.restore()
    };
    const face=[146,115,155,93,175,84,184,105,208,115,242,118,250,140,262,141,271,139,281,150,275,168,251,175,242,189,241,203,227,215,199,215,197,201,180,201,165,195,150,181,147,172];
    const shirt=[157,226,174,209,181,207,197,215,222,216,249,195,267,203,292,222,304,254,308,292,290,299,274,315,246,310,230,302,189,304,180,285,165,251];
    tint(face,171,193,106,'#78ecff','rgba(60,171,255,.58)',.52);
    tint(shirt,163,241,118,'#91faff','rgba(38,154,255,.67)',.75);
    tint([117,103,130,79,149,57,178,29,210,28,185,71,152,97,144,132,130,131],143,132,88,'#7dffff','rgba(22,149,255,.4)',.55);
    tint([182,292,192,278,212,275,229,279,238,291,237,304,199,307,184,302],185,287,53,'#c1ffff','rgba(35,177,255,.65)',.72);
    c.save();c.globalCompositeOperation='screen';
    glow(164,226,89,'#22bfff',.41);glow(174,177,72,'#1283ff',.20);
    glow(217,245,95,'#1062f2',.28);
    c.restore();
    // Screen lip and a narrow tapering spill on the sweater.
    c.save();c.shadowColor='#4dfaff';c.shadowBlur=9;
    paint('#cbffff',[62,225,158,225,166,232,182,306,178,303,161,233,156,228,62,228]);
    paint('#50dfff',[166,234,182,306,184,305,169,236]);c.restore();
    c.save();c.globalCompositeOperation='screen';glow(160,228,32,'#72fbff',.85);c.restore();
    const lenses=[[139,136,144,129,151,126,165,126,174,133,175,151,167,160,151,161,141,154],[195,134,201,126,221,125,232,133,233,151,225,161,204,161,195,153]];
    lenses.forEach((path,k)=>{
      const x=k?196:140,y=126;
      c.save();shape(path);c.clip();c.fillStyle='rgba(4,47,99,.57)';c.fillRect(x-3,y-3,46,44);
      let shade=c.createLinearGradient(x,126,x+6,162);shade.addColorStop(0,'rgba(11,35,93,.22)');shade.addColorStop(1,'rgba(18,187,247,.43)');c.fillStyle=shade;c.fillRect(x-3,y-3,46,44);
      c.fillStyle='#b8feff';c.shadowBlur=2;c.shadowColor='#4ff';
      const bar=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h)};
      for(let j=0;j<8;j++){
        let line=Math.floor(t*3.7)+j+k*3, yy=3+j*5-Math.floor((t*3.7%1)*5);
        if(yy>31||yy<2||j===4)continue;
        let indent=2+(line%3)*3, len=[8,13,6,15,10,5,10][line%7];
        bar(indent,yy,3,2,'#5cffff');bar(indent+5,yy,len,2,line%2?'#d8ffff':'#74dbff');
        if((line%3)===0)bar(indent+len+7,yy,5,2,'#38f4c4');
      }
      const phase=(t*18+k*4)%66-18;
      paint('rgba(169,246,255,.28)',[x+phase-16,162,x+phase,125,x+phase+5,125,x+phase-11,162]);
      if(!k){
        c.fillStyle='rgba(4,40,82,.93)';c.fillRect(x+5,y+9,26,17);
        c.shadowColor='#38e7ff';c.shadowBlur=2;
        c.beginPath();c.strokeStyle='#c0ffff';c.lineWidth=2.6;
        c.moveTo(x+8,y+12);c.lineTo(x+14,y+17);c.lineTo(x+8,y+22);c.stroke();
        if(t%0.82<.54)bar(17,21,10,2,'#8efee7');
      }
      if(t>3.85&&k){
        c.fillStyle='#0a516c';c.fillRect(x+9,y+7,21,20);c.strokeStyle='#94ffdb';c.lineWidth=3;
        c.beginPath();c.moveTo(x+12,y+17);c.lineTo(x+17,y+22);c.lineTo(x+26,y+12);c.stroke();
      }
      c.restore();
    });
    c.restore();
  }
  c.restore();
  return power;
}
if(typeof module!=='undefined')module.exports=drawScene;

// Keep the panorama and animation on one surface. Some mobile browsers
// dim images separately from canvases when applying their dark mode.
async function startHomeAnimation() {
  const world = document.querySelector('img.world:not(.reflection)');
  const reflection = document.querySelector('.reflection');
  const art = {base: world};
  await Promise.all([world.decode(), ...['milk', 'patch'].map(async key => {
    const img = new Image();
    img.src = 'assets/web/' + key + '.webp';
    await img.decode();
    art[key] = img;
  })]);

  const layer = document.createElement('canvas');
  layer.className = 'world fx';
  layer.width = world.naturalWidth;
  layer.height = world.naturalHeight;
  layer.setAttribute('role', 'img');
  layer.setAttribute('aria-label', world.alt);
  const ctx = layer.getContext('2d', {alpha: false});
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let clock = 0, last = performance.now(), frame, timer;
  let meowAt = .65, workAt = 3.3;

  let spill;
  function paint() {
    const power = drawScene(ctx, art, clock - meowAt, clock - workAt);
    const next = (.44 + .56 * power).toFixed(3);
    if (reflection && spill !== next) {
      spill = next;
      reflection.style.setProperty('--spill', spill);
    }
  }
  function paintPanorama() {
    ctx.drawImage(art.base, 0, 0);
    paint();
  }
  // Bound canvas redraws on high-refresh displays without slowing the timeline.
  const frameTime = 1000 / 30;
  let nextPaint = 0;
  function tick(now) {
    if (now + 1 < nextPaint) {
      frame = requestAnimationFrame(tick);
      return;
    }
    nextPaint = (now - nextPaint < frameTime ? nextPaint : now) + frameTime;
    clock += (now - last) / 1000;
    last = now;
    if (clock >= meowAt + MEOW_SECONDS) meowAt = clock + 6.6 + Math.random() * 3;
    if (clock >= workAt + 5.8) workAt = clock + 9 + Math.random() * 4;
    paint();
    const idle = Math.min(meowAt, workAt) - clock;
    if (idle > 0) {
      timer = setTimeout(() => { frame = requestAnimationFrame(tick); }, idle * 1000);
    } else {
      frame = requestAnimationFrame(tick);
    }
  }
  function syncPlayback() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    last = performance.now();
    nextPaint = last;
    if (reduced.matches) {
      clock = 0;
      meowAt = .65;
      workAt = 3.3;
      paint();
    } else {
      tick(last);
    }
  }
  paintPanorama();
  layer.addEventListener('contextrestored', paintPanorama);
  world.replaceWith(layer);
  document.addEventListener('visibilitychange', syncPlayback);
  reduced.addEventListener('change', syncPlayback);
  syncPlayback();
  window.attachWeather?.(world, art, paintPanorama);
}
startHomeAnimation().catch(error => console.warn('Home animation unavailable', error));
