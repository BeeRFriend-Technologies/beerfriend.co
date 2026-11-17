(() => {
  'use strict';
  const button = document.querySelector('.menu-toggle');
  const menu = document.querySelector('#mobile-nav');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function closeMenu() {
    if (!button || !menu) return;
    button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-label', '메뉴 열기'); menu.hidden = true;
  }
  button?.addEventListener('click', event => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open)); button.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기'); menu.hidden = !open;
    menu.getAnimations().forEach(animation => animation.cancel());
    if(open && !reduceMotion.matches && event.detail) menu.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:220,easing:'cubic-bezier(.23,1,.32,1)'});
  });
  menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Tab') document.documentElement.dataset.keyboard = '';
    if (event.key === 'Escape' && menu && !menu.hidden) {closeMenu(); button.focus();}
  });
  document.addEventListener('pointerdown', () => delete document.documentElement.dataset.keyboard);
  document.addEventListener('click', event => {if(menu && !menu.hidden && !event.target.closest('.site-header')) closeMenu();});
  matchMedia('(min-width:901px)').addEventListener('change', event => {if(event.matches)closeMenu();});
  const year = document.querySelector('#current-year'); if(year)year.textContent=String(new Date().getFullYear());
})();
