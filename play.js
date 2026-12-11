const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
if ($('.scene')) {
  const scene = $('.scene'), face = $('.face'), next = $('#advance');
  const lines = [
    $('.say p').textContent,
    'NHN에서는 국내외 신작을 직접 플레이하고, 어떤 점을 개선하면 좋을지 개발사와 이야기했어요.',
    '페퍼콘에서는 PD 겸 기획팀장으로 프렌즈레이싱과 스타일테일의 기획과 개발 일정을 맡았어요.',
    '혼자 기획하고 개발한 퍼즐 게임 매치캣 블록은 구글 플레이와 애플 앱스토어에 출시됐어요.',
    '지금은 게임을 만들면서 기업과 기관에서 AI 활용법도 가르치고 있어요. 만나서 반갑습니다!'
  ];
  let position = 0, resetFace, autoAdvance;
  function scheduleNext() {
    clearTimeout(autoAdvance);
    if (!document.hidden && !$('dialog[open]')) {
      autoAdvance = setTimeout(advance, 10000);
    }
  }
  function advance() {
    position = (position + 1) % lines.length;
    const last = position === lines.length - 1;
    clearTimeout(resetFace);
    face.classList.toggle('smiling', position !== 0);
    if (position && !last) {
      resetFace = setTimeout(() => face.classList.remove('smiling'), 1500);
    }
    $('.say p').textContent = lines[position];
    $('#count').textContent = (position + 1) + ' / ' + lines.length;
    $('#hint').textContent = last ? '눌러서 다시 보기' : '화면을 눌러 계속';
    next.setAttribute('aria-label', last ? '소개 처음부터 다시 보기' : '다음 소개');
    scheduleNext();
  }
  document.addEventListener('visibilitychange', scheduleNext);
  $('[data-mail]').addEventListener('click', () => clearTimeout(autoAdvance));
  $('#contact').addEventListener('close', scheduleNext);
  $('#weather-place')?.addEventListener('click',()=>clearTimeout(autoAdvance));
  $('#region')?.addEventListener('close',scheduleNext);
  scheduleNext();
  next.addEventListener('click', advance);
  scene.addEventListener('click', e => {
    if (e.target.closest('a,button') || !window.getSelection().isCollapsed) return;
    advance();
  });
  document.addEventListener('keydown', e => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || $('dialog[open]')) return;
    if (e.target !== document.body && e.target !== next) return;
    if (e.key === 'ArrowRight' || (e.target !== next && ['Enter',' '].includes(e.key))) {
      e.preventDefault();
      advance();
    }
  });
}
$('[data-mail]').onclick=()=>$('#contact').showModal();
$$('dialog').forEach(d=>{d.querySelector('[data-close]').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}});
$$('[data-zoom]').forEach(b=>b.onclick=()=>{const t=b.querySelector('img');$('#zoom img').src=t.src;$('#zoom img').alt=t.alt;$('#zoom').showModal()});
