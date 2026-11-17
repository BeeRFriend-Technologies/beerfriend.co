(() => {
  'use strict';
  if(document.documentElement.dataset.theme!=='common-ground')return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  const panels=[...document.querySelectorAll('.value-panel')];
  const waypoints=[...document.querySelectorAll('.culture-waypoints a')];
  const nav=document.querySelector('.desktop-nav');
  const links=[...(nav?.querySelectorAll('a[href^="#"]')||[])];
  const sections=links.map(link=>document.querySelector(link.getAttribute('href')));
  let pageFrame=0,current=-1;
  const indicator=links.length?document.createElement('span'):null;
  if(indicator){indicator.className='nav-indicator';indicator.setAttribute('aria-hidden','true');nav.append(indicator);}
  function updatePage(){
    pageFrame=0;
    const center=innerHeight*.48;
    const distances=panels.map(panel=>Math.abs(panel.getBoundingClientRect().top+Math.min(panel.offsetHeight/2,160)-center));
    const selected=distances.indexOf(Math.min(...distances));
    if(selected!==current){
      current=selected;
      panels.forEach((panel,index)=>panel.classList.toggle('is-current',index===selected&&!reduced.matches));
      waypoints.forEach((link,index)=>index===selected?link.setAttribute('aria-current','true'):link.removeAttribute('aria-current'));
    }
    if(indicator){
      let active=-1;
      sections.forEach((section,index)=>{if(section?.getBoundingClientRect().top<=innerHeight*.48)active=index;});
      links.forEach((link,index)=>index===active?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current'));
      const link=links[active];
      indicator.hidden=!link;
      if(link)indicator.style.transform=`translateX(${link.offsetLeft}px) scaleX(${link.offsetWidth})`;
    }
  }
  const requestPage=()=>{if(!pageFrame&&!document.hidden)pageFrame=requestAnimationFrame(updatePage);};
  addEventListener('scroll',requestPage,{passive:true});
  addEventListener('resize',requestPage,{passive:true});
  reduced.addEventListener('change',()=>{current=-1;requestPage();});
  document.fonts.ready.then(requestPage);requestPage();

  const art=document.querySelector('.interactive-art');
  const stage=art?.querySelector('.art-stage');
  const image=stage?.querySelector('img');
  const canvas=stage?.querySelector('canvas');
  if(!stage||!image||!canvas)return;
  let visible=false,frame=0,last=0,gl=null,program=null,texture=null;
  let x=0,y=0,strength=0,targetX=0,targetY=0,targetStrength=0,progress=0;
  let bounds=null,failed=false;
  const uniforms={};
  const vertex='attribute vec2 a_position;varying vec2 v_uv;void main(){v_uv=a_position*.5+.5;gl_Position=vec4(a_position,0.,1.);}';
  const fragment=`precision mediump float;
    varying vec2 v_uv;uniform sampler2D u_image;
    uniform vec2 u_pointer;uniform float u_strength;uniform float u_aspect;uniform float u_imageAspect;
    vec2 cover(vec2 p){vec2 ratio=vec2(min(u_aspect/u_imageAspect,1.),min(u_imageAspect/u_aspect,1.));return (p-.5)*ratio+.5;}
    void main(){
      vec2 uv=cover(v_uv);
      uv+=u_pointer*.004*u_strength;
      vec3 color=texture2D(u_image,uv).rgb;
      vec2 light=.5+u_pointer*.30;
      float reflection=pow(max(0.,1.-length((v_uv-light)*vec2(u_aspect,1.))/.65),3.);
      color+=vec3(.060,.048,.072)*reflection*u_strength;
      gl_FragColor=vec4(color,1.);
    }`;
  function shader(type,source){
    const result=gl.createShader(type);gl.shaderSource(result,source);gl.compileShader(result);
    if(!gl.getShaderParameter(result,gl.COMPILE_STATUS)){gl.deleteShader(result);return null;}
    return result;
  }
  function initialize(){
    if(gl||failed||!fine.matches||reduced.matches||!image.complete||!image.naturalWidth)return;
    try{
      gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power',depth:false,stencil:false});
      if(!gl){failed=true;return;}
      const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);
      if(!vs||!fs)throw Error('Shader unavailable');
      program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
      gl.deleteShader(vs);gl.deleteShader(fs);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Program unavailable');
      gl.useProgram(program);
      const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      const position=gl.getAttribLocation(program,'a_position');gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
      texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
      for(const name of ['u_pointer','u_strength','u_aspect','u_imageAspect'])uniforms[name]=gl.getUniformLocation(program,name);
      resize();draw();stage.classList.add('is-lit');
    }catch{failed=true;gl=null;stage.classList.remove('is-lit');}
  }
  function resize(){
    if(!gl)return;
    const ratio=Math.min(devicePixelRatio,1.5);
    canvas.width=Math.round(stage.clientWidth*ratio);canvas.height=Math.round(stage.clientHeight*ratio);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform1f(uniforms.u_aspect,canvas.width/canvas.height);gl.uniform1f(uniforms.u_imageAspect,image.naturalWidth/image.naturalHeight);
  }
  function draw(){
    if(!gl||reduced.matches)return;
    gl.uniform2f(uniforms.u_pointer,x,-y);gl.uniform1f(uniforms.u_strength,strength);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  function render(now){
    frame=0;
    if(!visible||document.hidden||reduced.matches||!fine.matches)return;
    const amount=1-Math.exp(-Math.min(now-last||16,40)/105);last=now;
    x+=(targetX-x)*amount;y+=(targetY-y)*amount;strength+=(targetStrength-strength)*amount;
    stage.style.transform=`rotateX(${-y*5+progress*3}deg) rotateY(${x*8-progress*5}deg) translate3d(${x*7}px,${y*4}px,0) scale(${1+progress*.025})`;
    draw();
    if(Math.abs(x-targetX)+Math.abs(y-targetY)+Math.abs(strength-targetStrength)>.001)frame=requestAnimationFrame(render);
  }
  function requestScene(){if(!frame&&visible&&!document.hidden&&!reduced.matches&&fine.matches)frame=requestAnimationFrame(render);}
  function reset(){targetX=0;targetY=0;targetStrength=0;requestScene();}
  function preference(){
    cancelAnimationFrame(frame);frame=0;x=y=strength=targetX=targetY=targetStrength=0;
    stage.style.removeProperty('transform');stage.classList.remove('is-lit');
    if(!reduced.matches&&fine.matches){initialize();if(gl){stage.classList.add('is-lit');resize();draw();}requestScene();}
  }
  art.addEventListener('pointerenter',()=>{bounds=art.getBoundingClientRect();});
  art.addEventListener('pointermove',event=>{
    if(!fine.matches||reduced.matches||event.pointerType==='touch')return;
    bounds ||= art.getBoundingClientRect();
    targetX=Math.max(-1,Math.min(1,(event.clientX-bounds.left)/bounds.width*2-1));
    targetY=Math.max(-1,Math.min(1,(event.clientY-bounds.top)/bounds.height*2-1));targetStrength=1;requestScene();
  },{passive:true});
  art.addEventListener('pointerleave',reset);
  art.addEventListener('pointercancel',reset);
  addEventListener('scroll',()=>{
    if(!visible)return;
    bounds=null;progress=Math.min(1,scrollY/(document.querySelector('.hero').offsetHeight*.8));requestScene();
  },{passive:true});
  addEventListener('resize',()=>{bounds=null;resize();requestScene();},{passive:true});
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible){initialize();requestScene();}else{cancelAnimationFrame(frame);frame=0;}
  }).observe(art);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();cancelAnimationFrame(frame);frame=0;stage.classList.remove('is-lit');gl=null;failed=true;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else{requestPage();requestScene();}});
  reduced.addEventListener('change',preference);fine.addEventListener('change',preference);
  image.decode().then(()=>{initialize();requestScene();}).catch(()=>{});
})();
