(() => {
  'use strict';
  const video=document.querySelector('#product-video');
  if(!video)return;
  const player=video.closest('.film-player');
  const controls=player.querySelector('.film-controls');
  const sound=controls.querySelector('.film-sound');
  const status=player.querySelector('.film-status');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let mediaFailed=false, userPaused=false, inView=false;
  const showStatus=text=>{status.textContent=text;status.hidden=!text;};
  function sync(){
    player.classList.toggle('is-playing',!video.paused&&!video.ended);
    const text=video.muted?'영상 소리 켜기':'영상 소리 끄기';
    sound.setAttribute('aria-label',text);sound.title=text;
    sound.setAttribute('aria-pressed',String(!video.muted));
  }
  async function play(explicit=false){
    showStatus('');
    if(mediaFailed){mediaFailed=false;video.load();}
    try{await video.play();}
    catch(error){
      if(error.name!=='AbortError'&&(explicit||error.name!=='NotAllowedError')){
        mediaFailed=error.name!=='NotAllowedError';
        showStatus('영상을 재생하지 못했습니다. 네트워크를 확인한 뒤 영상이나 소리 버튼을 다시 눌러 주세요.');
      }
    }
  }
  function togglePlayback(){
    if(!video.paused){userPaused=true;video.pause();return;}
    userPaused=false;void play(true);
  }
  function toggleSound(){
    video.muted=!video.muted;sync();
    if(video.paused){userPaused=false;void play(true);}
  }
  function syncAutoplay(){
    if(document.hidden||!inView||reduced.matches){video.pause();return;}
    if(!userPaused&&video.paused&&!mediaFailed)void play();
  }
  sound.addEventListener('click',toggleSound);
  video.addEventListener('click',togglePlayback);
  video.addEventListener('keydown',event=>{
    if(event.altKey||event.ctrlKey||event.metaKey)return;
    const key=event.key.toLowerCase();
    if(![' ','k','m','c','arrowleft','arrowright'].includes(key))return;
    event.preventDefault();
    if(key===' '||key==='k')togglePlayback();
    else if(key==='m')toggleSound();
    else if(key==='c'&&video.textTracks[0])video.textTracks[0].mode=video.textTracks[0].mode==='showing'?'disabled':'showing';
    else if((key==='arrowleft'||key==='arrowright')&&Number.isFinite(video.duration))video.currentTime=Math.max(0,Math.min(video.duration,video.currentTime+(key==='arrowright'?10:-10)));
  });
  for(const event of ['play','pause','ended','volumechange'])video.addEventListener(event,sync);
  const mediaError=()=>{mediaFailed=true;video.pause();showStatus('영상을 불러오지 못했습니다. 네트워크를 확인한 뒤 영상이나 소리 버튼을 눌러 주세요.');};
  video.addEventListener('playing',()=>showStatus(''));
  video.addEventListener('error',mediaError);
  video.querySelectorAll('source').forEach(source=>source.addEventListener('error',mediaError));
  video.controls=false;video.loop=true;
  video.disablePictureInPicture=true;video.disableRemotePlayback=true;
  video.setAttribute('controlslist','nodownload nofullscreen noremoteplayback');
  controls.hidden=false;sync();
  new IntersectionObserver(entries=>{inView=entries[0].isIntersecting&&entries[0].intersectionRatio>=.2;syncAutoplay();},{threshold:.2}).observe(video);
  document.addEventListener('visibilitychange',syncAutoplay);
  reduced.addEventListener('change',syncAutoplay);
})();
