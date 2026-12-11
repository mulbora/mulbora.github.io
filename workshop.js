// Three fictional, in-browser simulations. No model, credentials or network calls.
(() => {
'use strict';
const el=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const buttons=all('[data-lab]'), guide=el('.guide'), actions=el('#actions'), out=el('#output');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const labNames=['카페 주문기','우주 택배','밀크의 별 줍기'];
const blank=()=>[
 {step:0,item:-1,qty:1},
 {step:0,index:0,clicks:0,start:0,manual:0,auto:0,mistake:false},
 {step:0,x:.5,hits:0,round:0,playing:false,music:false}
];
let states=blank(),lab=0,s=states[0],busy=false,job=0,timeout,frame,audio,music,tick=0;
const money=n=>n.toLocaleString('ko-KR')+'원';
const fmt=ms=>(ms/1000).toFixed(1)+'초';
const svg=body=>'<svg viewBox="0 0 24 24" aria-hidden="true" shape-rendering="crispEdges">'+body+'</svg>';
const goods=[
 ['아메리카노',3000,'<path fill="#25364b" d="M2 6h20v10h-5v3h-2v2H5v-2H3V8H2z"/><path fill="#fffcec" d="M5 9h10v8h-2v2H7v-2H5zM17 9h3v5h-3z"/><path fill="#94512f" d="M4 7h12v3H4zM6 1h2v4H6zM11 1h2v4h-2z"/><path fill="#94cfc4" d="M5 15h10v2H5zM7 17h6v2H7z"/>'],
 ['카페라테',4000,'<path fill="#25364b" d="M4 5h16v4h-1v7h-1v7H6v-7H5V9H4zM13 1h6v2h-4v2h-2z"/><path fill="#fdf2d1" d="M6 7h12v2h-1v6h-1v6H8v-6H7V9H6z"/><path fill="#c5844d" d="M7 10h10v4H7zM8 14h8v3H8z"/><path fill="#f8b777" d="M9 11h3v2H9zM8 17h8v2H8z"/>'],
 ['크루아상',3500,'<path fill="#57362a" d="M2 12h2V8h4V5h8v3h4v4h2v9h-5v-3h-3v-2h-4v2H7v3H2z"/><path fill="#ed9a3f" d="M4 13h2v-3h3V7h6v3h3v3h2v6h-2v-3h-4v-2h-4v2H6v3H4z"/><path fill="#fff1a4" d="M9 7h6v2H9zM6 10h2v3H6zM16 10h2v3h-2z"/><path fill="#aa592c" d="M8 10h2v5H8zM14 10h2v5h-2z"/>']
];
function head(n,total,title,tip,complete=false){
 el('#stage-no').textContent=complete?'완료':n+' / '+total;
 el('#objective').textContent=title;
 el('#tip').innerHTML='<strong>밀크의 팁</strong>'+tip;
 if(complete)buttons[lab].classList.add('done');
}
function station(n){
 el('#bot').style.left=(100*(n+.5)/3)+'%';
 all('.stations span').forEach((node,i)=>node.classList.toggle('lit',i<=n));
}
function say(message,mode='요청 대기',where=0){
 el('#state').textContent=mode;el('#speech').innerHTML=message;station(where);
 actions.replaceChildren();
}
function hint(t){actions.innerHTML='<div class="helper">'+t+'</div>'}
function action(text,fn){
 const b=document.createElement('button');b.type='button';b.textContent=text;
 b.onclick=()=>{if(!busy)fn()};actions.append(b);
}
function nextLab(){
 action('다음 체험 · '+labNames[(lab+1)%3]+' ▶',()=>select((lab+1)%3));
}
function reveal(){
 const r=el('#workshop').getBoundingClientRect(),nav=el('header').getBoundingClientRect().bottom;
 if(r.top<nav-10||r.bottom>innerHeight+12){
  const margin=innerHeight-nav-r.height;
  const offset=margin>110?Math.min(118,margin-10):6;
  window.scrollBy({top:r.top-nav-offset,behavior:reduce.matches?'instant':'smooth'});
 }
}
function work(lines,done){
 if(busy)return;
 reveal();
 const token=++job,start=performance.now();
 busy=true;guide.classList.add('busy');out.classList.add('in-progress');out.inert=true;
 el('#workshop').setAttribute('aria-busy','true');
 function run(i){
   if(token!==job)return;
   if(i===3){
     unlock();done(performance.now()-start);draw();return;
   }
   say(lines[i],['요청 분석','작업 실행','결과 점검'][i],i);
   actions.innerHTML='<div class="progress" aria-hidden="true">'+Array.from({length:12},(_,j)=>'<i class="'+(j<(i+1)*4?'on':'')+'"></i>').join('')+'</div>';
   timeout=setTimeout(()=>run(i+1),reduce.matches?160:[530,850,590][i]);
 }
 run(0);
}
function unlock(){
 clearTimeout(timeout);job++;busy=false;
 guide.classList.remove('busy');out.classList.remove('in-progress');out.inert=false;
 el('#workshop').removeAttribute('aria-busy');
}
function select(n,reset=false){
 unlock();stopPlay();
 if(lab===1&&s.start){s.manual+=performance.now()-s.start;s.start=0}
 if(reset){states[n]=blank()[n];buttons[n].classList.remove('done')}
 lab=n;s=states[n];
 if(lab===1&&s.index>0&&s.step===0)s.start=performance.now();
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===lab));
 draw();
}
function draw(){
 out.toggleAttribute('data-game',lab===2);
 [cafe,space,game][lab]();
}
function cafe(){
 const k=s.step,product=goods[s.item],price=product?.[1]||0;
 const labels=['종이 메뉴를 주문기로','메뉴 선택해 보기','수량 바꿔 보기','합계 오류 고치기','수정한 주문기 확인','주문 성공'];
 const tips=['처음에는 꼭 필요한 기능 하나만 요청하세요. 만든 뒤 직접 써 보면 다음에 필요한 기능이 보입니다.','한 사람이 같은 음료를 두 잔 주문할 때도 쓸 수 있을까요?','수량이 하나일 때는 계산 오류를 발견하기 어렵습니다. 입력값을 바꿔 보세요.','현재 결과와 기대한 결과를 숫자로 알려 주면 무엇을 고칠지 분명해집니다.','오류가 생겼던 조건을 그대로 두고 다시 계산하면 수정 결과를 확인할 수 있습니다.','메뉴 선택, 수량 변경, 합계 검증까지 작은 기능을 하나씩 만들어 테스트했습니다.'];
 head(Math.min(k+1,5),5,labels[k],tips[k],k===5);
 out.innerHTML='<div class="scene-strip '+(k&&k!==5?'short':'')+'"><span class="shop-sign">밀크 카페</span></div><div class="paper-area"></div>';
 const panel=el('#output .paper-area');
 if(k===5){
  panel.classList.add('receipt');
  panel.innerHTML='<h4>주문이 접수됐어요!</h4><p>'+product[0]+' · '+money(price)+' × '+s.qty+'</p><b>'+money(price*s.qty)+'</b><p>체험용 주문서입니다. 결제는 발생하지 않습니다.</p>';
  say('수량에 맞게 합계가 바뀌었어요. 이제 다른 메뉴도 주문해 볼 수 있어요.','테스트 통과',2);nextLab();
  action('다른 메뉴 주문하기',()=>{s.step=4;s.qty=1;draw()});return;
 }
 panel.innerHTML='<h4>'+(k===3?'주문 내역 확인':k?'주문할 메뉴를 선택하세요':'오늘의 메뉴')+'</h4><div class="menu '+(k?'':'paper-menu')+'">'+goods.map(([label,p,image],i)=>{
   const tag=k?'button':'div';return '<'+tag+(k?' data-product="'+i+'" aria-pressed="'+(s.item===i)+'"':'')+'>'+svg(image)+label+'<small>'+money(p)+'</small></'+tag+'>';
 }).join('')+'</div>';
 if(!k){
   say('커피와 빵을 파는 카페입니다. 종이 메뉴판을 보고 <b>손님이 직접 주문하는 화면</b>을 만들어 볼까요?');
   action('▶  주문 화면 만들어 줘',()=>work(['메뉴 이름과 가격을 읽고 있어요.','메뉴 세 개를 선택 버튼으로 바꾸고 있어요.','선택한 메뉴의 가격을 표시하도록 연결했어요.'],()=>s.step=1));return;
 }
 panel.insertAdjacentHTML('beforeend','<div class="slip"></div>');
 const slip=el('.slip');
 all('[data-product]').forEach((b,i)=>b.onclick=()=>{
   if(k===3)return;
   s.item=i;
   if(k===1)s.qty=1;
   draw();
 });
 if(k===3)all('[data-product]').forEach(b=>b.disabled=true);
 if(!product){
  slip.textContent='선택한 메뉴가 없습니다.';
  say('첫 화면을 만들었어요. <b>메뉴 한 가지</b>를 선택하고 같은 메뉴를 두 개 주문할 수 있는지 살펴보세요.','직접 테스트',2);
  hint('메뉴 버튼을 누르면 주문 내역이 표시됩니다.');return;
 }
 slip.innerHTML='<span>'+product[0]+'</span>'+(k>=2?'<div class="adjust"><button id="minus" aria-label="수량 줄이기">−</button><b>'+s.qty+'</b><button id="plus" aria-label="수량 늘리기">+</button></div>':'<span>수량 1</span>')+'<strong class="'+(k===3?'error':'')+'">합계 '+money(k>=4?price*s.qty:price)+'</strong>';
 if(k>=2){
  el('#minus').disabled=s.qty===1||k===3;el('#plus').disabled=s.qty>=9||k===3;
  el('#minus').onclick=()=>{s.qty--;draw()};
  el('#plus').onclick=()=>{s.qty++;if(k===2)s.step=3;draw()};
 }
 if(k===1){
   say('지금은 한 개씩만 주문할 수 있어요. <b>수량을 조절하는 버튼</b>을 추가해 볼까요?','기능 보완',2);
   action('＋와 − 버튼을 붙여 줘',()=>work(['선택한 메뉴를 유지할게요.','주문 수량에 더하기와 빼기 버튼을 연결하고 있어요.','수량이 1보다 작아지지 않도록 설정했어요.'],()=>s.step=2));
 }else if(k===2){
   say('버튼을 붙였어요. <b>＋를 눌러 수량을 두 개로 바꾼 뒤</b> 합계가 맞는지 확인해 주세요.','직접 테스트',2);
   hint('두 개를 주문하면 합계는 '+money(price*2)+'이어야 합니다.');
 }else if(k===3){
   panel.insertAdjacentHTML('beforeend','<p class="error">계산 오류 · '+money(price)+' × 2 = '+money(price*2)+'이어야 합니다.</p>');
   say('두 개를 골라도 한 개 가격이 나옵니다. <b>어떻게 수정할까요?</b>','오류 발견',2);
   action('항상 두 배로 계산해 줘',()=>{el('#speech').innerHTML='두 개일 때만 맞아요. 세 개를 주문하면 어떻게 될까요? <b>수량이 바뀌어도 맞는 식</b>을 골라 보세요.'});
   action('단가에 수량을 곱해 줘',()=>work(['수량을 바꿔도 가격이 그대로였던 원인을 찾았어요.','합계를 단가 × 수량으로 변경하고 있어요.','1개, 2개, 3개 주문의 합계를 대조했어요.'],()=>s.step=4));
 }else{
   say('이제 '+money(price)+' × '+s.qty+' = <b>'+money(price*s.qty)+'</b>입니다. 메뉴와 수량을 자유롭게 바꾼 뒤 주문해 보세요.','다시 테스트',2);
   panel.insertAdjacentHTML('beforeend','<button class="order-submit">주문하기 · '+money(price*s.qty)+'</button>');
   el('.order-submit').onclick=()=>{s.step=5;draw()};
   hint('가상 주문이므로 실제 결제는 발생하지 않습니다.');
 }
}

const parcels=[['달','관측 렌즈'],['화성','작업복'],['달','냉동 과일'],['화성','공구 상자']];
const routes=['달행','화성행','냉동 전용'];
const actual=([dest,name],ice)=>ice&&name.includes('냉동')?2:dest==='달'?0:1;
function space(){
 const k=s.step,done=k===4;
 head(Math.min(4,k+1),4,['택배 직접 분류하기','에이전트에게 맡기기','잘못 보낸 상자 찾기','예외 규칙 추가하기','분류 결과 비교'][k],
 ['냉동 물품은 도착지보다 보관 조건을 먼저 봅니다. 나머지는 목적지에 맞춰 분류하세요.','반복 작업을 맡길 때는 내가 평소 당연하게 지키던 조건이 빠지기 쉽습니다.','목적지 규칙을 제대로 적용해도 보관 조건을 놓칠 수 있어요. 분류표에서 예외를 찾아보세요.','규칙이 겹칠 때 무엇을 우선할지 정해야 매번 같은 기준으로 판단할 수 있습니다.','같은 상자 네 개를 다시 처리했습니다. 시간은 이 화면에서 잰 값이며 실제 AI 처리 속도와는 무관합니다.'][k],done);
 out.innerHTML='<div class="scene-strip space '+(k?'short':'')+'"><span class="space-sign">궤도 화물 터미널</span></div><div class="paper-area"></div>';
 const p=el('#output .paper-area');
 if(k===0){
  const [dest,name]=parcels[s.index];
  say('상자 네 개를 보내 주세요. <b>냉동 물품은 무조건 냉동 전용</b>으로, 나머지는 목적지에 맞춰 보내세요.','직접 분류',0);
  if(!s.start){
   action('▶  직접 분류 시작',()=>{s.start=performance.now();space();reveal()});
   p.innerHTML='<h4>분류 대기 · 상자 4개</h4><p>시작 버튼을 누르면 분류 시간과 선택 횟수를 기록합니다.</p>';
   return;
  }
  el('.scene-strip').insertAdjacentHTML('beforeend','<div class="parcel">'+buttons[1].querySelector('svg').outerHTML+'</div>');
  p.innerHTML='<h4>'+(s.index+1)+' / 4　'+name+' → '+dest+'</h4><div class="routes">'+routes.map((name,i)=>'<button data-dock="'+i+'">'+name+'</button>').join('')+'</div><p role="status" class="'+(s.mistake?'error':'hint')+'">'+(s.mistake?'다른 경로를 골라 보세요. 냉동 물품은 목적지보다 보관 조건이 우선입니다.':'상자에 맞는 운송 경로를 선택하세요.')+'</p>';
  hint(s.index+'개 분류 완료 · '+s.clicks+'회 선택');
  all('[data-dock]').forEach((b,i)=>b.onclick=()=>{
    s.clicks++;s.mistake=actual(parcels[s.index],true)!==i;
    if(!s.mistake)s.index++;
    if(s.index===4){s.manual+=performance.now()-s.start;s.start=0;s.step=1}
    draw();
  });return;
 }
 const rows=parcels.map((row,i)=>{
  const value=actual(row,k!==2);
  const route=routes[value];
  return '<div class="'+(k===3&&i===2?'correct':'')+'"><span>'+row[1]+'</span><span>'+row[0]+'</span>'+(k===2?'<button data-verify="'+i+'" aria-label="'+row[1]+' '+route+' 검토">'+route+' ↗</button>':'<span>'+route+(done?' ✓':'')+'</span>')+'</div>';
 }).join('');
 p.innerHTML='<h4>'+['','직접 분류한 결과','자동 분류 결과 · 경로를 눌러 검토','수정할 경로 미리보기','재검사 통과 · 4 / 4'][k]+'</h4><div class="manifest"><div><b>물품</b><b>목적지</b><b>운송 경로</b></div>'+rows+'</div>';
 if(k===1){
  say('직접 분류에 <b>'+fmt(s.manual)+', '+s.clicks+'회 선택</b>이 걸렸습니다. 이번에는 목적지만 보고 한꺼번에 분류할게요.','자동화 준비',0);
  action('목적지별로 자동 분류해 줘',()=>work(['상자 네 개의 목적지를 읽고 있어요.','달행과 화성행으로 나누고 있어요.','경로가 비어 있는 상자는 없어요. 내용을 확인해 주세요.'],ms=>{s.auto=ms;s.step=2}));
 }else if(k===2){
  say('목적지만 확인했더니 <b>한 상자</b>가 잘못 배정됐습니다. 분류표에서 잘못된 운송 경로를 눌러 주세요.','검토 요청',2);
  hint('자동 분류 · '+fmt(s.auto)+' · 1회 실행');
  all('[data-verify]').forEach((b,i)=>b.onclick=()=>{
   if(actual(parcels[i],false)!==actual(parcels[i],true)){s.step=3;draw()}
   else {b.textContent='정상 ✓';b.disabled=true;el('#speech').innerHTML='이 상자는 목적지와 보관 조건이 모두 맞아요. <b>얼린 채로 보내야 하는 상자</b>를 찾아보세요.'}
  });
 }else if(k===3){
  say('<b>냉동 과일</b>을 일반 달행으로 보냈어요. 앞으로 냉동 여부를 먼저 검사하도록 규칙을 고칠까요?','수정 제안',2);
  action('냉동 우선 규칙으로 다시 분류해 줘',()=>work(['목적지보다 냉동 조건을 먼저 확인합니다.','냉동 과일을 전용 운송 칸으로 옮겼어요.','직접 분류한 결과와 네 건 모두 일치합니다.'],ms=>{s.auto+=ms;s.step=4}));
 }else{
  say('냉동 과일도 올바르게 분류했어요. <b>사람이 예외를 찾아 규칙을 고친 뒤</b> 자동으로 다시 처리했습니다.','검사 통과',2);
  p.insertAdjacentHTML('beforeend','<div class="totals"><span>직접　'+fmt(s.manual)+' · '+s.clicks+'회 선택</span><span>모의 자동 처리　'+fmt(s.auto)+' · 2회 실행</span></div><p class="hint">자동 처리 시간은 두 번의 연출만 합산한 값입니다. 검토 시간은 제외했습니다.</p>');nextLab();
 }
}
function tone(freq,len=.12,volume=.035){
 if(!audio||!s.music||document.hidden)return;
 const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
 osc.type='triangle';osc.frequency.value=freq;gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.0001,now+len);
 osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(now+len+.01);
}
function startMusic(){
 clearInterval(music);
 if(!s.music)return;
 const notes=[392,494,587,784,659,587,494,440,349,440,523,659,587,523,440,392];
 tone(784);music=setInterval(()=>tone(notes[tick++%notes.length],.33,.026),340);
}
let dropObserver;
function stopPlay(){
 dropObserver?.disconnect();dropObserver=null;
 cancelAnimationFrame(frame);clearInterval(music);
 if(lab===2){s.playing=false;s.music=false}
}
const star=svg('<path fill="#7a4519" d="M10 0h4v4h2v4h8v5h-3v3h-3v7h-4v-2h-4v2H6v-7H3v-3H0V8h8V4h2z"/><path fill="#ffdc54" d="M11 2h2v4h2v4h7v2h-3v2h-3v6h-2v-2h-4v2H8v-6H5v-2H2v-2h7V6h2z"/><path fill="#fff7bc" d="M11 6h2v4h-2zM6 10h5v2H6z"/>');
const stone=svg('<path fill="#212639" d="M6 2h10v2h4v4h2v10h-4v4H6v-2H2V8h2V4h2z"/><path fill="#b28494" d="M6 6h3V4h7v2h2v4h2v6h-4v4H8v-2H4V9h2z"/><path fill="#644d71" d="M8 9h5v5H8zM15 14h4v3h-4z"/><path fill="#ffd1ad" d="M8 6h5v2H8z"/>');
function game(){
 dropObserver?.disconnect();
 const k=s.step;
 const names=['빈 장면에서 시작','밀크 등장','밀크 움직이기','별을 잡아 점수 얻기','돌 피하기','소리와 함께 플레이'];
 const tips=['처음부터 완성된 게임을 요청하는 대신 한 가지 기능을 만들 때마다 실행해 봅니다.','캐릭터가 바닥에 서 있는지, 잘린 부분은 없는지 확인하세요.','밀크가 화면 밖으로 나가지 않는지 양 끝까지 이동해 보세요.','별을 잡았을 때만 점수가 오르는지 확인하세요.','별은 1점, 돌은 −1점입니다. 점수는 0점 아래로 내려가지 않습니다.','소리는 직접 켤 때만 재생됩니다. 별과 돌이 서로 다른 소리를 내는지 들어 보세요.'];
 const prompts=['빈 들판에 <b>흰고양이 밀크</b>를 등장시켜 게임을 만들어 볼까요?','밀크가 들판에 서 있어요. 이제 <b>좌우로 움직이는 기능</b>을 붙여 보세요.','버튼이나 화면을 눌러 밀크를 움직여 보세요. 그다음 <b>떨어지는 별을 잡는 규칙</b>을 추가합니다.','플레이 버튼을 눌러 별을 잡아 보세요. 익숙해지면 <b>피해야 하는 돌</b>도 추가해 보세요.','별은 잡고 돌은 피하세요. 이제 <b>배경 음악과 효과음</b>을 켜고 끌 수 있게 만들어요.','밀크의 별 줍기가 완성됐습니다! <b>소리 켜기</b>를 누르면 배경 음악과 효과음을 들을 수 있습니다.'];
 const changes=[['밀크를 추가해 줘','밀크가 서 있을 위치를 정하고 있어요.','고양이 그림을 들판에 올리는 중이에요.','발이 땅에 닿는지 확인했어요.'],['좌우로 움직이게 해 줘','이동 방법을 정리하고 있어요.','터치와 방향키를 연결하고 있어요.','양 끝에서 멈추도록 설정했어요.'],['별을 잡으면 점수를 올려 줘','별 하나당 1점으로 정했어요.','떨어지는 별과 밀크 사이의 거리를 계산합니다.','잡은 별만 점수로 반영합니다.'],['장애물로 돌을 추가해 줘','돌과 별을 구분하고 있어요.','돌에 닿으면 1점을 빼도록 설정합니다.','점수가 0점 아래로 떨어지지 않아요.'],['배경 음악과 효과음을 넣어 줘','게임 소리를 준비하고 있어요.','별과 돌에 서로 다른 소리를 연결했어요.','소리 켜기 버튼을 추가했어요.']];
 head(Math.min(k+1,5),5,names[k],tips[k],k===5);
 say(prompts[k],k===5?'제작 완료':k?'직접 테스트':'요청 대기',k?2:0);
 if(k<5)action(changes[k][0],()=>{stopPlay();work(changes[k].slice(1),()=>{s.step++;s.round=0;s.hits=0})});
 else nextLab();
 out.innerHTML='<div class="scene-strip night" id="field">'+(k?'<div id="player"></div>':'')+(k>=3?'<div id="drop"></div><div id="points"></div>':'')+'</div><div class="paper-area"><h4>밀크의 별 줍기</h4><div class="gamebar"></div><p class="hint"></p></div>';
 const field=el('#field'),bar=el('.gamebar');
 el('#output .hint').textContent=k<2?(k?'캐릭터 추가 완료 · 아직 움직일 수 없어요.':'첫 장면 · 아직 캐릭터가 없어요.'):'화면 터치 또는 좌우 방향키로 이동'+(k>=3?' · 한 판에 7번 떨어집니다.':'');
 if(!k)return;
 const move=x=>{s.x=Math.max(.063,Math.min(.937,x));el('#player').style.left=s.x*100+'%'};
 move(s.x);
 if(k<2)return;
 bar.innerHTML='<button class="ctrl" id="left" aria-label="왼쪽으로 이동">◀</button><button class="ctrl" id="right" aria-label="오른쪽으로 이동">▶</button>'+(k>=3?'<button class="ctrl" id="start">플레이</button>':'')+(k===5?'<button class="ctrl mute" id="sound" aria-pressed="false">소리 켜기</button>':'');
 el('#left').onclick=()=>move(s.x-.11);el('#right').onclick=()=>move(s.x+.11);
 const drag=e=>{const box=field.getBoundingClientRect();move((e.clientX-box.left)/box.width)};
 field.onpointerdown=e=>{field.setPointerCapture(e.pointerId);drag(e)};
 field.onpointermove=e=>{if(field.hasPointerCapture(e.pointerId))drag(e)};
 if(k<3)return;
 const path=[.5,.28,.62,.79,.5,.23,.68],drop=el('#drop'),start=el('#start');
 const rock=()=>k>=4&&[2,5].includes(s.round);
 function update(){
   el('#points').textContent=s.hits+'점　'+s.round+' / 7';
   drop.hidden=s.round>=7;
   if(drop.hidden)return;
   drop.innerHTML=rock()?stone:star;
   drop.style.left=path[s.round]*100+'%';drop.style.transform='translate(-50%, -50%)';
 }
 update();
 if(k===5)el('#sound').onclick=async e=>{
   const b=e.currentTarget;
   try{audio??=new AudioContext();await audio.resume()}catch{b.textContent='소리 미지원';return}
   if(!b.isConnected||busy||document.hidden)return;
   s.music=!s.music;b.setAttribute('aria-pressed',s.music);b.textContent=s.music?'소리 끄기':'소리 켜기';startMusic();
 };
 // Measure the drop path once per layout and animate without changing layout.
 let last=0,y=0,travel=0;
 function measureDrop(){
   travel=field.clientHeight*.72-el('#player').offsetHeight*.65;
 }
 const observer=new ResizeObserver(measureDrop);
 observer.observe(field);
 dropObserver=observer;
 function loop(t){
   if(!s.playing)return;
   if(last)y+=Math.min(70,t-last)/1550;
   last=t;
   drop.style.transform='translate(-50%, calc(-50% + '+(travel*y)+'px))';
   if(y>=1){
     if(Math.abs(path[s.round]-s.x)<=.08){s.hits=Math.max(0,s.hits+(rock()?-1:1));tone(rock()?145:1050,.2,.09)}
     s.round++;y=0;update();
     if(s.round===7){s.playing=false;start.textContent='다시 하기';el('#points').textContent='완료 · '+s.hits+'점';return}
   }
   frame=requestAnimationFrame(loop);
 }
 start.onclick=()=>{
   reveal();cancelAnimationFrame(frame);last=y=s.round=s.hits=0;s.playing=true;update();start.textContent='다시 시작';frame=requestAnimationFrame(loop);
 };
}
document.addEventListener('keydown',e=>{
 if(lab!==2||busy||s.step<2||!['ArrowLeft','ArrowRight'].includes(e.key)||el('dialog[open]'))return;
 const bounds=out.getBoundingClientRect();
 if(bounds.bottom<0||bounds.top>innerHeight)return;
 e.preventDefault();el(e.key==='ArrowLeft'?'#left':'#right').click();
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&lab===2&&s.music){s.music=false;clearInterval(music);el('#sound').setAttribute('aria-pressed','false');el('#sound').textContent='소리 켜기'}
});
buttons.forEach((b,i)=>b.onclick=()=>{if(i!==lab)select(i);reveal()});
el('#restart').onclick=()=>select(lab,true);
draw();
})();
