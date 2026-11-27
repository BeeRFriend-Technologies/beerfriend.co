(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 961px)');
  const root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* menu */
  const button = $('.menu-toggle'), menu = $('#mobile-nav');
  const closeMenu = () => { if (!button) return; button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-label', '메뉴 열기'); menu.hidden = true; };
  button?.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open)); button.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기'); menu.hidden = !open;
  });
  menu?.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu && !menu.hidden) { closeMenu(); button.focus(); } });
  matchMedia('(min-width:961px)').addEventListener('change', e => e.matches && closeMenu());
  const year = $('#current-year'); if (year) year.textContent = String(new Date().getFullYear());

  /* active nav */
  const navLinks = $$('.desktop-nav a[href^="#"]');
  const navIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.getAttribute('href') === '#' + e.target.id ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
  }), { rootMargin: '-45% 0px -50% 0px' });
  navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean).forEach(s => navIO.observe(s));

  /* story: each text beat drives the sticky panel scene (also with reduced motion) */
  const beats = $$('.beat'), scenes = $$('.scene');
  const beatIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    const n = +e.target.dataset.beat;
    beats.forEach((b, i) => b.classList.toggle('is-active', i === n));
    scenes.forEach((s, i) => s.classList.toggle('is-active', i === n));
  }), { rootMargin: '-45% 0px -50% 0px' });
  beats.forEach(b => beatIO.observe(b));

  /* counters */
  const count = el => {
    const to = +el.dataset.count;
    if (reduced) { el.textContent = to; return; }
    const t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(to * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };

  /* scroll-linked: header, progress, hero tilt, pinned gallery, film scale */
  const header = $('.site-header'), progress = $('.progress');
  const shot = $('[data-shot] img'), film = $('[data-scrub]');
  const gallery = $('.screens'), track = $('.screens-track');
  let ticking = false;
  function onScroll() {
    ticking = false;
    const max = root.scrollHeight - innerHeight;
    header?.classList.toggle('is-scrolled', scrollY > 12);
    progress?.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
    if (reduced) return;
    if (shot) { const p = clamp(scrollY / (innerHeight * .7)); shot.style.setProperty('--tilt', (22 * (1 - p)).toFixed(2) + 'deg'); shot.style.setProperty('--sc', (.94 + .06 * p).toFixed(3)); }
    if (film) { const r = film.getBoundingClientRect(); film.style.setProperty('--fs', (.92 + .08 * clamp((innerHeight - r.top) / innerHeight)).toFixed(3)); }
    if (gallery && track && wide.matches) {
      const r = gallery.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - innerHeight));
      const distance = track.scrollWidth - innerWidth + 48;
      track.style.setProperty('--x', (-distance * p).toFixed(1) + 'px');
    } else track?.style.removeProperty('--x');
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  if (reduced) { $$('[data-count]').forEach(count); return; }
  root.classList.add('js-motion');

  /* split headings into words that rise into place */
  $$('[data-split]').forEach(el => {
    let i = 0;
    const wrap = node => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span'); w.className = 'word';
          const inner = document.createElement('span'); inner.textContent = part; inner.style.setProperty('--i', i++);
          w.append(inner); frag.append(w);
        });
        node.replaceWith(frag);
      } else if (node.nodeType === 1 && node.tagName !== 'BR') [...node.childNodes].forEach(wrap);
    };
    [...el.childNodes].forEach(wrap);
  });

  /* reveal on view; siblings in a list stagger */
  $$('.spec-row[data-reveal], .qa>[data-reveal], .person[data-reveal], .values li[data-reveal]').forEach(el => {
    el.style.setProperty('--d', ([...el.parentElement.children].indexOf(el) % 6) * 0.07 + 's');
  });
  const reveal = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); reveal.unobserve(e.target);
    $$('[data-count]', e.target).forEach(count);
  }), { threshold: .15, rootMargin: '0px 0px -5% 0px' });
  $$('[data-reveal],[data-split]').forEach(el => reveal.observe(el));
})();
