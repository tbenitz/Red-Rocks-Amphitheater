const {sin,cos,hypot,atan2,abs,exp,max,min}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
export function navigation(C,camera,canvas,signal){
  const {T,state}=C,p=camera.position,keys=new Set();
  let yaw=0,pitch=0,drag=null,ground=0,still=false,stick=[0,0],last=null,tour=[],along=0,paused=false;
  const v=new T.Vector3(),b=new T.Vector3();
  const controller={go,seat,mode,step,takeSeat,tour:route,keys,get yaw(){return yaw},get still(){return still},get last(){return last},get paused(){return paused},pause(){paused=!paused},look,reset(){go(C.points[0])}};
  function look(x,y,z){
    yaw=atan2(x-p.x,p.z-z);pitch=atan2(y-p.y,hypot(x-p.x,z-p.z));orient()
  }
  function orient(){camera.rotation.set(pitch,-yaw,0,'YXZ')}
  let previousLens=null;
  function mode(m){
    if(previousLens!==null&&m!=='Photo'){
      state.fov=previousLens;previousLens=null
    }
    if(m==='Walk'&&C.mode!=='Walk'){
      const near=C.ground(p.x,p.z,p.y-state.height);
      if(C.hits(p.x,near,p.z)||abs(near-p.y)>16){
        let found=Infinity,dest;
        for(const pt of C.points){
          if(pt.fly)continue;
          let d=hypot(pt.x-p.x,pt.y-p.y,pt.z-p.z);
          if(d<found){found=d;dest=pt}
        }
        if(dest){go(dest);return}
      }
      ground=near;p.y=ground+state.height;
    }
    still=false;paused=false;C.mode=m;keys.clear();v.set(0,0,0);
    signal('mode',m)
  }
  function go(pt){
    if(!pt)return;
    C.mode=pt.fly?'Drone':'Walk';mode(C.mode);last=pt;ground=pt.y;C.feet=ground;
    p.set(pt.x,pt.y+(pt.fly?0:state.height),pt.z);look(pt.u,pt.v,pt.w);
    if(pt.fov){previousLens=state.fov;state.fov=pt.fov}
    if(pt.name==='Row 43')seat(43,.48);
    signal('place',pt)
  }
  function seat(row=state.row,u=state.spot){
    row=clamp(round(row),1,70);state.row=row;state.spot=u;
    mode('Seats');still=true;const [x,y,z]=C.seat(row,u);ground=y;p.set(x,y+1.18,z);look(0,4.1,-5);
    last=null;signal('label','Row '+row)
  }
  function round(v){return Math.round(v)}
  function near(){
    const chair=C.seats.find(s=>hypot(s.x-p.x,s.y-ground,s.z-p.z)<1.36);
    if(chair)return chair;
    return C.nearSeat(p.x,p.z)
  }
  function takeSeat(){
    if(still){mode('Walk');return}
    if(C.mode!=='Walk')return;
    let s=near();if(!s)return;
    if(Array.isArray(s)){seat(...s);return}
    ground=s.y;p.set(s.x,ground+1.19,s.z);still=true;yaw=-s.yaw;pitch=-.04;orient()
  }
  function route(which=0){
    mode('Tour');state.tour=which;last=null;
    const side=which===2?-1:1;
    const steps=Array.from({length:70},(_,i)=>C.aisle(i+1,side));
    const park=C.campusTours;
    const path=which===0?[[230,135,-110],[120,101,-90],[25,75,-68],[-18,63,-48],[-28,71,5],[-18,85,80],[-4,76,143],[28,59,113],[20,38,73],[7,22,45],[0,12,30]]:
      which===3?[[-19.45,0,-3],[-19.45,0,-6.72],[-19.45,-4,-13.12],[-19.45,-4,-14],[-14,-4,-14],[-14,-4,-9],[-10,-4,-7.36],[-5,-4,-6.085],[0,-4,-5.66],[0,-4,-4],[0,-2.83,3],[0,-.55,10.35],[0,.44,12],[0,5.75,18.5],[0,5.75,19.9]]:
      [...(which===2?park.north:park.south),...steps,[side*21,30.48,88],[side*14,30.48,90.5],[0,30.48,90.5]];
    const pts=path.map(([x,y,z])=>new T.Vector3(x,y+(which===0?0:1.62),z)).filter((q,i,a)=>!i||q.distanceTo(a[i-1])>.13);
    tour=new T.CatmullRomCurve3(pts,false,which===3?'catmullrom':'centripetal',.04);
    tour.arcLengthDivisions=1200;along=0;paused=false;p.copy(pts[0]);updateTour(0);
  }
  function updateTour(dt){
    const type=state.tour;
    if(paused)return;
    const len=tour.getLength();
    along=min(1,along+dt*state.speed*(type===0?15:type===3?1.6:3.1)/len);
    p.copy(tour.getPointAt(along));
    const target=type===0?new T.Vector3(0,13,28):tour.getPointAt(min(1,along+(type===3?1:6)/len));
    if(type!==0&&along>.93)target.lerp(new T.Vector3(0,5,-2),(along-.93)/.07);
    if(!dt)look(target.x,target.y,target.z);
    else{
      const a=atan2(target.x-p.x,p.z-target.z)-yaw,q=1-exp(-dt*4.6);
      yaw+=atan2(sin(a),cos(a))*q;pitch+=(atan2(target.y-p.y,hypot(target.x-p.x,target.z-p.z))-pitch)*q;orient()
    }
    if(along>=1){paused=true;signal('tourEnd')}
  }
  function move(dx,dz){
    const nx=p.x+dx,nz=p.z+dz;
    const ny=C.ground(nx,nz,ground);
    if(!Number.isFinite(ny)||abs(ny-ground)>.67||C.hits(nx,ny,nz))return false;
    p.x=nx;p.z=nz;ground=ny;return true;
  }
  const held=(...a)=>Number(a.some(k=>keys.has(k)));
  function step(dt){
    if(C.mode==='Tour'){updateTour(dt);return}
    const f=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')-stick[1],r=held('KeyD')-held('KeyA')+stick[0],up=held('KeyE','Space')-held('KeyQ','ControlLeft');
    if(still&&(f||r)) {const save=[...keys];mode('Walk');save.forEach(k=>keys.add(k))}
    const flying=C.mode==='Drone'||C.mode==='Photo';
    const speed=(flying?9.5:2.1)*(held('ShiftLeft','ShiftRight')?(flying?4.8:2.4):1)/max(1,hypot(f,r));
    yaw+=dt*1.75*(held('ArrowRight')-held('ArrowLeft'));orient();
    const forward=f*(flying?cos(pitch):1);
    b.set(forward*sin(yaw)+r*cos(yaw),flying?up+f*sin(pitch):0,-forward*cos(yaw)+r*sin(yaw)).multiplyScalar(speed);
    v.lerp(b,1-exp(-dt*(flying?6:15)));
    if(flying){
      p.addScaledVector(v,dt);p.y=clamp(p.y,-130,1300);p.x=clamp(p.x,-3300,3300);p.z=clamp(p.z,-3300,3300);
    }else if(!still){
      const n=max(1,Math.ceil(dt*v.length()/.11)),dx=v.x*dt/n,dz=v.z*dt/n;
      for(let i=0;i<n;i++)if((dx||dz)&&!move(dx,dz)){move(dx,0);move(0,dz)}
      if(!dx&&!dz)move(0,0);
      p.y+=(ground+state.height-p.y)*(1-exp(-dt*18));
    }
    C.feet=ground;
    signal('prompt',still?'Stand up':!flying&&near()?'Sit here':'');
    return !flying&&!still?v.length():0
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button>0)return;
    signal('dismiss');canvas.focus();canvas.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY,e.pointerId]
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag[2]||C.mode==='Tour')return;
    const k=.0035*camera.fov/60;
    yaw-=(e.clientX-drag[0])*k;pitch=clamp(pitch+(e.clientY-drag[1])*k,-1.526,1.526);orient();
    drag=[e.clientX,e.clientY,e.pointerId]
  });
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onwheel=e=>{e.preventDefault();state.fov=clamp(state.fov+e.deltaY*Math.min(.023,state.fov*.001),2,95);signal('lens')};
  window.addEventListener('blur',()=>{keys.clear();stick=[0,0]});
  window.addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('keydown',e=>{
    if(e.target.matches('input,select')&&e.key!=='Escape')return;
    if(e.code==='Space'&&e.target.matches('button'))return;
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    keys.add(e.code);if(e.repeat)return;
    if(e.code==='KeyE'&&(still||C.mode==='Walk'))takeSeat();
    if(e.code==='Space'&&C.mode==='Tour')controller.pause();
    signal('key',e.key.toLowerCase())
  });
  const pad=document.querySelector('#pad');
  document.querySelector('#touch').hidden=!matchMedia('(pointer:coarse)').matches;
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)};
  pad.onpointermove=e=>{
    if(!pad.hasPointerCapture(e.pointerId))return;
    const rect=pad.getBoundingClientRect(),x=e.clientX-rect.x-48,y=e.clientY-rect.y-48,d=max(29,hypot(x,y));
    stick=[x/d,y/d];pad.firstElementChild.style.transform='translate('+x/d*29+'px,'+y/d*29+'px)'
  };
  pad.onlostpointercapture=()=>{stick=[0,0];pad.firstElementChild.style.transform=''};
  document.querySelectorAll('#lift button').forEach((el,i)=>{
    const key=i?'KeyQ':'KeyE';el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);keys.add(key)};
    el.onlostpointercapture=()=>keys.delete(key)
  });
  return controller
}
