import {context} from './world.js';
import {bowl} from './bowl.js';
import {plaza} from './plaza.js';
import {campus} from './campus.js';
import {atmosphere} from './atmosphere.js';
import {landmarks,lanterns} from './assets.js';
import {navigation} from './controls.js';
import {interfaceUI} from './interface.js';
import {soundscape} from './sound.js';
import {population} from './population.js';
import {lens} from './lens.js';
const $=id=>document.getElementById(id);
const next=()=>new Promise(requestAnimationFrame);
const state={quality:1,weather:1,stage:2,people:0,hour:14.95,date:'2026-06-26',fov:61,exposure:1,height:1.72,row:47,spot:.5,tour:0,speed:1,adaptive:true,focus:18,aperture:0,blur:0,volume:0,auto:false};
async function device(){
  const flags=new URLSearchParams(location.search),opts={antialias:true,powerPreference:'high-performance',alpha:false};
  if(navigator.gpu&&!flags.has('gl')){
    try{
      const adapter=await navigator.gpu.requestAdapter({powerPreference:opts.powerPreference});
      if(adapter&&(!adapter.info?.isFallbackAdapter||flags.has('gpu'))){
        const T=await import('three/webgpu'),renderer=new T.WebGPURenderer(opts);await renderer.init();
        if(renderer.backend.isWebGPUBackend)return {T,renderer,gpu:true};
        renderer.dispose()
      }
    }catch(e){console.warn('Using WebGL 2',e.message)}
  }
  const T=await import('three');
  return {T,renderer:new T.WebGLRenderer(opts),gpu:false}
}
export async function start(){
  const {T,renderer,gpu}=await device();
  const query=new URLSearchParams(location.search);
  if(query.has('low'))state.adaptive=false;
  if(new URLSearchParams(location.search).has('low'))state.quality=0;
  const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Red Rocks 3D view. Drag to look around. Use W A S D to move.');
  $('view').append(canvas);
  const scene=new T.Scene(),C=context(T,scene,state),camera=new T.PerspectiveCamera(state.fov,innerWidth/innerHeight,.065,36000);
  const env=atmosphere(C,renderer,camera,gpu);
  const photo=lens(T,renderer,scene,camera,state,gpu);
  const assets=Promise.all([landmarks(C),lanterns(C)]);
  C.point('Amphitheatre',24,65,-113,1,29,38,'The stage sits between Ship Rock and Creation Rock. The three main rock meshes use USGS lidar returns. Select a stop to start walking.');
  C.points[0].fly=true;
  $('status').textContent='Tracing the foothills';await next();campus(C);
  $('status').textContent='Building the seating bowl';await next();bowl(C);
  $('status').textContent='Opening the galleries';await next();plaza(C);
  await assets;
  C.flush();population(C);
  C.point('Denver skyline',5,30.48,89,-4020,-266,-20028,'Looking east-northeast from Top Plaza, about 20.5 km toward downtown Denver. Scroll to widen the view. Use clear skies for the best visibility.');
  C.points.at(-1).fov=5;
  const scenic=[
    ['South lots overlook',320,536,-45,355,-48,-107,'Upper South sits uphill from the Trading Post. Across the road, the smaller Lower South 1 joins Lower South 2 by a footpath.'],
    ['Creation Rock',-6,62,-6,-63,54,51,'The taller northern monolith forms a steep acoustic wall.'],
    ['Ship Rock',-9,52,14,56,41,70,'The tilted layers rise south of the seating bowl.'],
    ['Stage Rock',23,23,-2,0,6,-33,'This smaller formation sits just beyond the copper canopy.'],
    ['Park overview',430,398,-301,0,15,38,'The road network and parking outlines are fitted to the park map.']
  ];
  for(const a of scenic){C.point(...a);C.points.at(-1).fly=true}
  const sounds=soundscape(C,camera);
  let dirty=true,scale=1,oldQ=-1,ui,frame=0,then=0,now=0,windowStart=0,measure=0,room='',saving=false;
  function size(){
    const ratio=Math.min([.78,1,1.3,1.65,2][state.quality],devicePixelRatio*(state.quality===4?1.75:1),Math.sqrt([.85,1.8,2.8,4.5,8][state.quality]*1e6/(innerWidth*innerHeight)));
    renderer.setPixelRatio(ratio*scale);renderer.setSize(innerWidth,innerHeight,false);
    camera.aspect=innerWidth/innerHeight;camera.fov=state.fov;camera.updateProjectionMatrix();
    dirty=true
  }
  const nav=navigation(C,camera,canvas,(...a)=>{dirty=true;ui?.signal(...a)});
  function refresh(){dirty=true;env.shadow()}
  async function capture(){
    if(saving)return;
    saving=true;
    try{
      const w=Math.min(3840,Math.round(2160*camera.aspect)),h=Math.round(w/camera.aspect);
      renderer.setPixelRatio(1);renderer.setSize(w,h,false);
      photo.capture(w,h);
      const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
      if(!blob)throw Error('Image not available');
      const a=document.createElement('a');a.download='Red-Rocks-'+Date.now()+'.png';a.href=URL.createObjectURL(blob);a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      ui.note('Saved '+w+' × '+h+' PNG')
    }catch(e){ui.note('Capture failed. Try Balanced quality.');console.warn(e)}
    finally{saving=false;size()}
  }
  ui=interfaceUI(C,nav,camera,{sounds,capture,gpu,refresh});
  nav.reset();size();
  addEventListener('resize',size);
  const streamed=()=>{C.stream(camera.position);env.surfaces()};
  streamed();
  $('status').textContent='Lighting the sandstone';await next();
  function draw(ms){
    if(saving||document.hidden){then=ms;return}
    const dt=Math.min(.063,(ms-then)/1000||.016);
    then=ms;now+=dt;
    if(oldQ!==state.quality){oldQ=state.quality;scale=1;size();refresh()}
    if(camera.fov!==state.fov){camera.fov=state.fov;camera.updateProjectionMatrix()}
    if(state.auto)state.hour=(state.hour+dt*.19)%24;
    let speed=nav.step(dt)||0;
    const p=camera.position;room=C.room(p.x,p.y,p.z);
    if(dirty||frame%15===0)streamed();
    for(const fn of C.frames)fn(dt,now,camera,state);
    env.light(dt,now,room);sounds.tick(dt,now,speed,room);
    ui.tick(now,room);
    photo.draw();
    if(frame++===1){$('load').hidden=true;ui.note('Drag to look around   ·   WASD to move   ·   Q / E to fly down or up',6500)}
    dirty=false;
    if(frame===5)env.shadow();
    if(state.adaptive&&state.quality<4&&frame>9){
      if(!windowStart)windowStart=ms;
      if(++measure>=34){
        const fps=measure*1000/(ms-windowStart),s=scale;
        scale=Math.min(1,Math.max(.59,s*(fps<24?.86:fps>50?1.065:1)));
        if(scale!==s)size();
        measure=0;windowStart=ms;
      }
    }else if(scale!==1){scale=1;size()}
  }
  if(new URLSearchParams(location.search).has('inspect'))window.pp={T,C,camera,nav,renderer,state,draw,ui,scene,refresh,get room(){return room},gpu};
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();window.failure('The graphics context was lost. Reload to recover.')});
  const debug=!!window.pp&&new URLSearchParams(location.search).has('manual');
  function loop(ms){
    try{draw(ms);if(!debug||frame<2)requestAnimationFrame(loop)}
    catch(e){console.error(e);if(gpu&&!location.search.includes('gl=1'))location.search='?gl=1';else window.failure(e)}
  }
  requestAnimationFrame(loop)
}
