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

  // 제휴 조건: 선이 그어지고 80까지 센다
  const terms = $('terms'), share = $('share');
  if (!still && terms.getBoundingClientRect().top > innerHeight * .65) {
    terms.classList.add('wait');
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      terms.classList.remove('wait');
      const from = performance.now();
      requestAnimationFrame(function tick(now) {
        const t = Math.min(1, Math.max(0, now - from) / 1100);
        share.textContent = Math.round(80 * (1 - (1 - t) ** 4));
        if (t < 1) requestAnimationFrame(tick);
      });
    }, { threshold: .35 });
    seen.observe(terms);
  }

  // 나머지 영상: 화면에 들어오면 돌고 벗어나면 멈춘다
  const watch = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause(); }), { threshold: .35 });
  document.querySelectorAll('video.loop').forEach(v => watch.observe(v));
  // 시연 영상: 누르면 소리만 켜고 끈다
  const film = $('film');
  $('sound').onclick = () => { film.muted = !film.muted; film.play().catch(() => {}); };
})();
