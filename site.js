// 움직임만 맡는다. 이 파일이 없어도 내용과 문의 양식은 그대로 동작한다
(() => {
  const $ = id => document.getElementById(id);
  // 휴대폰 메뉴: 같은 페이지 안으로 옮겨 가면 닫는다
  const menu = $('menu');
  menu.onclick = () => { if (menu.matches(':popover-open')) menu.hidePopover(); };
  if (!$('scene')) return;

  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // 첫 화면: 보일 때만 돌고, 누르면 멈춘다
  const scene = $('scene'), pause = $('pause');
  let stopped = still;
  const mark = () => { pause.classList.toggle('stopped', stopped); pause.ariaLabel = stopped ? '영상 재생' : '영상 멈춤'; };
  pause.hidden = false;
  mark();
  pause.onclick = () => { stopped = !stopped; mark(); stopped ? scene.pause() : scene.play(); };
  new IntersectionObserver(([e]) => { e.isIntersecting && !stopped ? scene.play().catch(() => {}) : scene.pause(); }).observe(scene);

  // 제휴 조건: 선이 그어진다
  const terms = $('terms');
  if (!still && terms.getBoundingClientRect().top > innerHeight * .65) {
    terms.classList.add('wait');
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      terms.classList.remove('wait');
    }, { threshold: .35 });
    seen.observe(terms);
  }

  // 게임: 화면이 멈춰 선 동안 스크롤한 만큼 다음 장면으로 넘어간다
  if (!still) {
    const reel = document.querySelector('.shots'), shots = [...reel.children];
    const turn = () => {
      const at = (shots[0].offsetTop - reel.offsetTop) / (reel.offsetHeight - shots[0].offsetHeight) * shots.length;
      shots.forEach((s, i) => s.classList.toggle('on', i <= at));
    };
    reel.classList.add('reel');
    addEventListener('scroll', turn, { passive: true });
  }

  // 스크롤: 아래에 있는 것들은 들어올 때 올라온다
  if (!still) {
    const rise = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('below'); rise.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('[data-reveal] :is(h2,li), .lead, .market li, .fresh, .intro, .shots img, .team li').forEach(el => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.classList.add('rise', 'below');
      rise.observe(el);
    });
  }

  // 나머지 영상: 화면에 들어오면 돌고 벗어나면 멈춘다
  const watch = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause(); }), { threshold: .35 });
  document.querySelectorAll('video.loop').forEach(v => watch.observe(v));
  // 시연 영상: 누르면 소리만 켜고 끈다
  const film = $('film');
  $('sound').onclick = () => { film.muted = !film.muted; film.play().catch(() => {}); };
})();
