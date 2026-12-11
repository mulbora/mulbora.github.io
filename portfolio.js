(()=>{
 const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
 const marker=$('.cursor');
 function track(){
   if(!marker)return;
   const list=all('.entry:not([hidden])');
   if(!list.length)return;
   const first=list[0], last=list[list.length-1];
   const page=document.scrollingElement;
   const limit=Math.max(0,page.scrollHeight-page.clientHeight);
   const span=last.offsetTop-first.offsetTop;
   // Keep the usual reading position when possible. On tall screens the
   // last row never reaches it, so fit the route into the available scroll.
   const anchor=first.getBoundingClientRect().top+scrollY-page.clientHeight*.4;
   let start=Math.max(0,anchor), end=Math.min(limit,anchor+span);
   if(end<=start){start=0;end=limit}
   const progress=end>start?Math.min(1,Math.max(0,(scrollY-start)/(end-start))):0;
   const target=first.offsetTop+span*progress;
   const ref=list.reduce((near,item)=>
     Math.abs(item.offsetTop-target)<Math.abs(near.offsetTop-target)?item:near);
   marker.style.transform='translateY('+(ref.offsetTop+(innerWidth<=760?10:16))+'px)';
 }
 if(marker){addEventListener('scroll',track,{passive:true});addEventListener('resize',track);document.fonts.ready.then(track);track()}
 const tabs=all('[data-filter]');
 tabs.forEach(button=>button.addEventListener('click',()=>{
   const key=button.dataset.filter;
   tabs.forEach(b=>b.setAttribute('aria-pressed',b===button));
   all('[data-cat]').forEach(el=>el.hidden=key!=='all'&&el.dataset.cat!==key);
   for(const container of all('.shelf,.lectures'))container.hidden=!container.querySelector('[data-cat]:not([hidden])');
   track();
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
