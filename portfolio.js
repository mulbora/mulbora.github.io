(()=>{
 const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
 const marker=$('.cursor');
 // Recalculate the route on layout changes, never for each scroll event.
 let measureRoute = () => {};
 if (marker) {
   let stops = [], start = 0, end = 0, inset = 0, active = -1;
   function track() {
     if (!stops.length) return;
     const progress = end > start ? Math.min(1, Math.max(0, (scrollY-start)/(end-start))) : 0;
     const target = stops[0] + (stops[stops.length-1]-stops[0])*progress;
     const nearest = stops.reduce((a,b) => Math.abs(b-target)<Math.abs(a-target) ? b : a);
     if (nearest === active) return;
     active = nearest;
     marker.style.transform = 'translateY(' + (nearest+inset) + 'px)';
   }
   measureRoute = () => {
     const list = all('.entry:not([hidden])');
     stops = list.map(item => item.offsetTop);
     marker.hidden = !stops.length;
     if (!stops.length) return;
     const page = document.scrollingElement;
     const limit = Math.max(0, page.scrollHeight-page.clientHeight);
     const anchor = list[0].getBoundingClientRect().top + scrollY - page.clientHeight*.4;
     start = Math.max(0, anchor);
     end = Math.min(limit, anchor + stops[stops.length-1] - stops[0]);
     if (end <= start) { start = 0; end = limit; }
     inset = innerWidth <= 760 ? 10 : 16;
     active = -1;
     track();
   };
   addEventListener('scroll', track, {passive:true});
   addEventListener('resize', measureRoute);
   const observer = new ResizeObserver(measureRoute);
   observer.observe(document.body);
   observer.observe(marker.parentElement);
   document.fonts.ready.then(measureRoute);
   measureRoute();
 }
 const tabs=all('[data-filter]');
 tabs.forEach(button=>button.addEventListener('click',()=>{
   const key=button.dataset.filter;
   tabs.forEach(b=>b.setAttribute('aria-pressed',b===button));
   all('[data-cat]').forEach(el=>el.hidden=key!=='all'&&el.dataset.cat!==key);
   for(const container of all('.shelf,.lectures'))container.hidden=!container.querySelector('[data-cat]:not([hidden])');
   measureRoute();
 }));
 all('[data-job]').forEach(button=>button.addEventListener('click',()=>{
   all('[data-job]').forEach(b=>b.setAttribute('aria-pressed',b===button));
   all('[data-report]').forEach(item=>item.hidden=item.dataset.report!==button.dataset.job);
 }));
})();
document.querySelectorAll('.landscape').forEach(gallery=>{
  const shots=Array.from(gallery.querySelectorAll('[data-zoom]'));
  if(shots.length<2)return;
  let page=0;
  const pager=document.createElement('div');
  pager.className='flip';
  pager.innerHTML='<button aria-label="이전 이미지">◀</button><span aria-live="polite"></span><button aria-label="다음 이미지">▶</button>';
  gallery.append(pager);
  function show(delta){
    page=(page+delta+shots.length)%shots.length;
    shots.forEach((s,i)=>s.hidden=i!==page);
    pager.querySelector('span').textContent=(page+1)+' / '+shots.length;
  }
  pager.firstElementChild.onclick=()=>show(-1);
  pager.lastElementChild.onclick=()=>show(1);
  show(0);
});
