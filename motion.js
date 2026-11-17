(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.23,1,.32,1)';
  const clamp = value => Math.max(0, Math.min(1, value));
  const theme = document.documentElement.dataset.theme;
  const hero = document.querySelector('.hero');
  const headline = hero?.querySelector('.hero-first');
  const secondLine = hero?.querySelector('.hero-line');
  const artwork = hero?.querySelector('.hero-art>img');
  const artFrame = hero?.querySelector('.hero-art');
  const journey = document.querySelector('.culture-journey');
  const sticky = journey?.querySelector('.culture-sticky');
  const viewport = journey?.querySelector('.culture-window');
  const track = journey?.querySelector('.culture-values');
  const panels = [...document.querySelectorAll('.value-panel')];
  const navigation = journey?.querySelector('.culture-nav');
  const previous = navigation?.querySelector('.culture-prev');
  const next = navigation?.querySelector('.culture-next');
  const count = navigation?.querySelector('.culture-count');
  const working = document.querySelector('.working-cycle');
  const steps = [...(working?.children || [])];
  const workflow = document.querySelector('.workflow-stage');
  const flowDrawings = [...document.querySelectorAll('.workflow-path')];
  let workflowVisible = false, workflowTimer = 0;
  const film = document.querySelector('.film-player');
  const video = film?.querySelector('video');
  const header = document.querySelector('.site-header');
  let frame = 0, distance = 0, pinned = false, current = -1;
  let entrances = [];

  function updateCount(progress) {
    const index = Math.round(progress * (panels.length - 1));
    if (current === index || !count) return;
    current = index;
    count.textContent = `${index + 1} / ${panels.length}`;
    previous.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === panels.length - 1));
  }

  function layout() {
    pinned = false;
    if (journey && theme === 'play-together') {
      journey.classList.remove('is-pinned');
      journey.style.removeProperty('height');
      track.style.removeProperty('transform');
      viewport.scrollLeft = 0;
      navigation.hidden = reduced.matches;
      viewport.tabIndex = reduced.matches ? -1 : 0;
      viewport.setAttribute('role', 'region');
      viewport.setAttribute('aria-label', '팀의 여섯 가지 가치. 좌우 화살표로 이동');
      if (!reduced.matches) {
        distance = Math.max(0, track.scrollWidth - viewport.clientWidth);
        if (innerWidth > 900 && innerHeight >= 780 && distance > 0) {
          journey.classList.add('is-pinned');
          const available = innerHeight - header.offsetHeight;
          if (sticky.scrollHeight <= available + 2) {
            pinned = true;
            journey.style.height = `${available + distance}px`;
          } else journey.classList.remove('is-pinned');
        }
      }
      current = -1;
      updateCount(0);
    }
    schedule();
  }

  function render() {
    frame = 0;
    header?.classList.toggle('is-scrolled', scrollY > 8);
    if (reduced.matches || document.hidden) return;
    const height = innerHeight;
    // Read geometry together before applying transforms. No scroll interception.
    const heroHeight = hero?.offsetHeight || 1;
    const journeyTop = journey?.getBoundingClientRect().top || 0;
    const panelBounds = panels.map(panel => panel.getBoundingClientRect());
    const navHeight = header?.offsetHeight || 76;
    if (hero) {
      const progress = clamp(scrollY / (heroHeight * .8));
      const scale = innerWidth < 600 ? .35 : 1;
      headline.style.transform = `translateX(${-progress * 110 * scale}px)`;
      secondLine.style.transform = `translateX(${progress * 160 * scale}px)`;
      if(artwork)artwork.style.transform = `translateX(${-progress * 26 * scale}px) scale(${1.05 + progress * .035})`;
    }
    if (theme === 'common-ground') panels.forEach((panel, index) => {
      const progress = clamp((height * .95 - panelBounds[index].top) / (height * .55));
      // The tablet grid needs its full gutter; adjacent cards must never cross it.
      const range = innerWidth > 600 && innerWidth <= 900 ? 0 : innerWidth <= 600 ? 44 : (index % 2 ? -110 : 150);
      panel.style.transform = `translateX(${(1 - progress) * range}px)`;
    });
    if (theme === 'play-together' && track) {
      if (pinned) {
        const progress = clamp((navHeight - journeyTop) / distance);
        track.style.transform = `translateX(${-progress * distance}px)`;
        updateCount(progress);
      } else updateCount(viewport.scrollLeft / (distance || 1));
    }
    if (theme === 'quiet-signal') panels.forEach((panel, index) => {
      const following = panelBounds[index + 1];
      const covered = following && innerHeight > 600 ? clamp((height * .5 - following.top) / (height * .4)) : 0;
      panel.style.transform = `scale(${1 - covered * .07})`;
    });
  }
  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  }
  function moveTo(index) {
    if (reduced.matches || !panels.length) return;
    const progress = clamp(index / (panels.length - 1));
    if (pinned) {
      const start = journey.getBoundingClientRect().top + scrollY - header.offsetHeight;
      scrollTo({top: start + distance * progress, behavior: 'smooth'});
    } else viewport.scrollTo({left: distance * progress, behavior: 'smooth'});
  }
  previous?.addEventListener('click', () => moveTo(current - 1));
  next?.addEventListener('click', () => moveTo(current + 1));
  viewport?.addEventListener('scroll', schedule, {passive: true});
  viewport?.addEventListener('keydown', event => {
    if (theme !== 'play-together' || event.target !== viewport || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    moveTo(event.key === 'Home' ? 0 : event.key === 'End' ? panels.length - 1 : current + (event.key === 'ArrowRight' ? 1 : -1));
  });

  function setMotionPreference() {
    document.documentElement.dataset.motion = reduced.matches ? 'off' : 'on';
    entrances.forEach(animation => animation.cancel()); entrances = [];
    cancelAnimationFrame(frame); frame = 0;
    for (const element of [headline, secondLine, artwork, artFrame, track, ...panels, film]) {
      element?.style.removeProperty('transform');
      element?.style.removeProperty('clip-path');
    }
    if (reduced.matches) for (const state of detailAnimations.values()) finishDetail(state);
    syncWorkflow();
    layout();
  }
  function syncWorkflow(){
    clearInterval(workflowTimer);workflowTimer=0;
    const moving=workflowVisible&&!reduced.matches&&!document.hidden;
    flowDrawings.forEach(svg=>moving?svg.unpauseAnimations():svg.pauseAnimations());
    if(!moving){steps.forEach(step=>step.classList.remove('is-active'));return;}
    const advance=()=>{
      const phase=(flowDrawings[0]?.getCurrentTime()||0)%8;
      const active=Math.min(3,Math.floor(phase/1.6));
      steps.forEach((step,index)=>step.classList.toggle('is-active',index===active));
    };
    advance();workflowTimer=setInterval(advance,160);
  }
  flowDrawings.forEach(svg=>{svg.setCurrentTime(0);svg.pauseAnimations();});
  if(workflow)new IntersectionObserver(entries=>{workflowVisible=entries[0].isIntersecting;syncWorkflow();},{threshold:.35}).observe(workflow);
  addEventListener('scroll', () => {
    entrances.forEach(animation => animation.cancel()); entrances = [];
    schedule();
  }, {passive: true});
  addEventListener('resize', layout, {passive: true});
  document.addEventListener('focusin', schedule);
  document.addEventListener('focusout', schedule);
  document.addEventListener('fullscreenchange', schedule);
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('visibilitychange', syncWorkflow);
  video?.addEventListener('play', schedule);
  video?.addEventListener('pause', schedule);

  // Pointer disclosures retarget from their interrupted height. Keyboard and
  // reduced-motion activation keep immediate native behavior.
  const detailAnimations = new Map();
  function finishDetail(state) {
    const {details, opening, animation} = state;
    details.open = opening; details.style.removeProperty('overflow');
    detailAnimations.delete(details); animation.cancel();
  }
  document.querySelectorAll('.role-details>details,.meeting-day').forEach(details => {
    const summary = details.querySelector(':scope>summary'); if (!summary) return;
    summary.addEventListener('click', event => {
      const prior = detailAnimations.get(details);
      if (reduced.matches || !event.detail) {if (prior) finishDetail(prior); return;}
      event.preventDefault();
      const opening = prior ? !prior.opening : !details.open;
      const start = details.getBoundingClientRect().height;
      prior?.animation.cancel(); details.open = true;
      const style = getComputedStyle(details);
      const borders = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      const end = opening ? details.getBoundingClientRect().height : summary.getBoundingClientRect().height + borders;
      details.style.overflow = 'hidden';
      const animation = details.animate([{height: `${start}px`}, {height: `${end}px`}], {duration: opening ? 220 : 180, easing: ease});
      const state = {details, opening, animation}; detailAnimations.set(details, state);
      animation.onfinish = () => {if (detailAnimations.get(details) === state) finishDetail(state);};
    });
  });
  reduced.addEventListener('change', setMotionPreference);
  setMotionPreference();
  document.fonts.ready.then(layout);
  if (hero && !reduced.matches && scrollY < 10) entrances = [headline, secondLine].map((element, index) => element.animate([
    {transform: `translateX(${index ? 96 : -96}px)`}, {transform: 'translateX(0)'}
  ], {duration: 850, easing: ease}));
  if(artFrame&&!reduced.matches&&scrollY<10)entrances.push(artFrame.animate([
    {clipPath:'inset(0 100% 0 0 round 16px)'},{clipPath:'inset(0 0 0 0 round 16px)'}
  ],{duration:950,easing:ease}));
})();
