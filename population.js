// Lightweight articulated visitors and concert sightline silhouettes.
// Pedestrian paths are sampled from the same route arrays as the walk mode.
export function population(C) {
  const {T,scene}=C, {sin,cos,hypot,floor,abs,max,min,atan2,sqrt,PI}=Math;
  let seed=45221;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[floor(a.length*rand())], colors=a=>a.map(x=>new T.Color(x));
  const fabrics=colors([0x354650,0xd07c52,0xc1ab75,0x6b4c62,0xb5c5d1,0xf2eee5,0x83584e,0x325e5d,0x343033,0x484756,0x995846,0x446697]);
  const skins=colors([0xca8e69,0xcc926c,0xdbac82,0x915e43,0x77442f,0xd9a988]);
  const hair=colors([0x36271f,0x49322a,0x2b2523,0x965835,0xb79861,0x4d382b]);
  const pants=colors([0x30485e,0x2e2c37,0x473e34,0x33363b,0x2b4052]);
  const sole=new T.Color(0x2a282a), white=new T.Color(0xe9e5d6);
  const root=new T.Group();root.name='Park visitors';root.visible=false;scene.add(root);
  let bodies,heads,shade,impostors=[],walkers=[],visitors=[],lastMode=-1,lastQuality=-1,lastTick=-1;
  const origin=new T.Vector3(),axis=new T.Vector3(),up=new T.Vector3(0,1,0),quat=new T.Quaternion();
  const transform=new T.Matrix4(),scale=new T.Vector3(),v1=new T.Vector3(),v2=new T.Vector3();
  const batch=(name,geometry,material,capacity)=>{
    const m=new T.InstancedMesh(geometry,material,capacity);
    m.count=0;m.name=name;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.castShadow=false;m.receiveShadow=true;root.add(m);return m;
  };
  // Small transparent cards at range. Each pose is drawn once on the device.
  function card(n) {
    const reverse=n>=9,i=n%9;
    const a=document.createElement('canvas');a.width=112;a.height=224;
    const d=a.getContext('2d'),sitting=i<3,cheering=i>=6,top=sitting?76:30;
    const skin=['#aa755c','#e5b38d','#b8896b','#ce9068'][i%4],hair=['#36291f','#936d49','#292122'][i%3];
    const cloth=['#a09688','#38626b','#574c59','#4c6074','#b57350','#4b3941','#65566c','#ccac74','#5d7c83'][i];
    const line=(x,y,u,v,w,c)=>{d.strokeStyle=c;d.lineCap='round';d.lineWidth=w;d.beginPath();d.moveTo(x,y);d.lineTo(u,v);d.stroke()};
    const oval=(x,y,w,h,c)=>{d.fillStyle=c;d.beginPath();d.ellipse(x,y,w,h,0,0,PI*2);d.fill()};
    for(const side of [-1,1]){
      const x=56+side*12,knee=x+side*(sitting?6:1);
      line(x,top+81,knee,sitting?169:164,20,'#292a33');
      line(knee,sitting?169:164,x,207,15,'#373b49');
      line(x-4,210,x+6,211,11,'#292729');
    }
    // Baked ambient folds keep distant canvas silhouettes readable.
    const fabric=d.createLinearGradient(30,0,82,0);
    fabric.addColorStop(0,'#16181f');fabric.addColorStop(.36,cloth);
    fabric.addColorStop(.55,cloth);fabric.addColorStop(1,'#21202b');
    line(56,top+46,56,top+79,40,fabric);
    line(56,top+36,56,top+40,17,skin);
    line(39,top+40,73,top+40,18,fabric);
    line(43,top+88,68,top+85,2,'#14182775');
    line(43,top+78,60,top+81,2,'#191a273d');
    for(const side of [-1,1]){
      const ax=56+side*22,raised=cheering&&(i!==8||side===1);
      const elbow=56+side*(raised?35:30),ey=top+(raised?10:65);
      const hand=56+side*(raised?43:24),hy=raised?6:top+(sitting?72:93);
      line(ax,top+42,elbow,ey,12,cloth);line(elbow,ey,hand,hy,9,skin);oval(hand,hy,5,6,skin);
    }
    const profile=d.createRadialGradient(51,top+14,2,55,top+17,20);
    profile.addColorStop(0,skin);profile.addColorStop(.53,skin);profile.addColorStop(1,'#311f1b');
    oval(56,top+16,12,16,profile);oval(56,top+9,13,10,hair);
    if(i%3===0||reverse)oval(56,top+18,13.2,i%3===0?18:12,hair);
    else{
      line(49,top+18,53,top+18,2,hair);
      line(59,top+18,63,top+18,2,hair);
      line(53,top+25,59,top+25,1,'#3a241c');
    }
    if(i===4||i===8)line(41,top+8,72,top+8,6,cloth);
    const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;
    return batch('Audience • distant',new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({
      side:T.DoubleSide,map,alphaTest:.43,depthWrite:true
    }),2304);
  }
  function init(){
    const mat=new T.MeshLambertMaterial();
    bodies=batch('Visitor movement',new T.CylinderGeometry(.82,1,1,6,1,true),mat,3400);
    heads=batch('Visitor profiles',new T.SphereGeometry(1,7,5),mat,2020);
    const g=new T.CircleGeometry(1,10);g.rotateX(-PI/2);
    shade=batch('Contact shadows',g,new T.MeshBasicMaterial({color:0x241e1b,transparent:true,opacity:.28,depthWrite:false}),160);
    for(let j=0;j<18;j++)impostors.push(card(j));
  }
  function person(x,y,z,angle,action=0){
    const variant=action===1?floor(rand()*3):action===2?6+floor(rand()*3):3+floor(rand()*3);
    return {x,y,z,angle,action,variant,key:rand()*PI*2,height:.91+.16*rand(),
      skin:pick(skins),cloth:pick(fabrics),hair:pick(hair),legs:pick(pants),hat:rand()<.29};
  }
  function route(points,count,mode,kind=0){
    if(!points||points.length<2)return;
    const lengths=[0];
    for(let i=1;i<points.length;i++){
      const [x,y,z]=points[i], [u,v,w]=points[i-1];lengths.push(lengths[i-1]+hypot(x-u,y-v,z-w));
    }
    const path={points,lengths,len:lengths.at(-1)};
    for(let i=0;i<count;i++){
      const p=person(0,0,0,0,3);
      p.path=path;p.offset=((i+.36*rand())/count)*path.len;
      p.dir=mode===4?1:mode===6?-1:(i%2?1:-1);
      p.lane=kind===1?-.18*p.dir+(rand()-.5)*.09:-.38*p.dir+(rand()-.5)*.36;
      p.speed=(mode===2?2.25:mode===3?.87:1.15)*(.83+rand()*.31)*(kind===1?.74:1);
      p.action=mode===2?4:3;
      walkers.push(p);
    }
  }
  function build(mode,quality){
    seed=45221;
    walkers=[];visitors=[];
    const stairCount=[0,4,15,6,14,5,18][mode],pathCount=[0,6,3,8,25,3,29][mode];
    for(const side of [-1,1]){
      const path=Array.from({length:70},(_,i)=>C.aisle(i+1,side));
      route(path,stairCount,mode,1);
      route(C.campusTours?.[side<0?'north':'south'],pathCount,mode);
    }
    route(C.campusTours?.top,Math.ceil(pathCount*.7),mode);
    if(mode!==2){
      const queueCount=mode===4?5:mode===6?1:mode===5?3:2;
      for(const [x,y,z] of [[-32,0,-3.47],[28.3,0,-3.69],[33.93,0,-3.69],[-14,30.48,94.67],[0,30.48,94.67],[14,30.48,94.67]]){
        // Front visitor at the payment terminal, others at staggered distances.
        for(let j=0;j<queueCount;j++){
          const q=person(x+.92+rand()*.32,y,z+1.89+.87*j,PI+rand()*.17-.085,j===0?5:0);
          if(!C.hits(q.x,y,q.z))visitors.push(q);
        }
      }
    }
    const density=[0,.0025,0,.007,.072,.98,.037][mode]*(quality===0?.69:1);
    if(density>0)for(let row=2;row<70;row++){
      const start=C.seat(row,0)[0],end=C.seat(row,1)[0],n=floor((end-start)/.48);
      for(let j=0;j<n;j++){
        if(rand()>density)continue;
        const u=(j+.42+.12*rand())/n;
        if(row>=8&&row<=15&&abs(start+(end-start)*u)<4.96)continue;
        const [x,y,z]=C.seat(row,u),angle=atan2(-x,-z-3);
        const action=mode===5?(rand()<.43?1:rand()<.57?2:0):1;
        const offset=action===1?.076:.54;
        visitors.push(person(x+sin(angle)*offset,y,z+cos(angle)*offset,angle,action));
      }
    }
  }
  function walk(p,t){
    const {len,points,lengths}=p.path;
    let d=(p.offset+t*p.speed)%len;
    if(p.dir<0)d=len-d;
    let i=1,j=lengths.length-1;
    while(i<j){const k=(i+j)>>1;if(lengths[k]<d)i=k+1;else j=k}
    const u=(d-lengths[i-1])/max(.001,lengths[i]-lengths[i-1]);
    const [ax,ay,az]=points[i-1],[bx,by,bz]=points[i];
    const dx=bx-ax,dz=bz-az,n=max(.001,hypot(dx,dz));
    p.x=ax+u*dx+dz/n*p.lane;
    p.z=az+u*dz-dx/n*p.lane;
    p.y=ay+u*(by-ay);
    p.angle=atan2(dx*p.dir,dz*p.dir);
    p.slope=p.dir*(by-ay)/n;
  }
  function emit(mesh,v,q,w,h,d,c){
    const n=mesh.count++;
    transform.compose(v,q,scale.set(w,h,d));mesh.setMatrixAt(n,transform);
    if(c)mesh.setColorAt(n,c);
  }
  function avatar(p,t){
    const s=sin(p.angle),c=cos(p.angle),H=p.height;
    const sit=p.action===1,wave=p.action===2,run=p.action===4,moving=p.action===3||run;
    const phase=t*(moving?p.speed*(run?5.2:6.0):1.67)+p.key;
    const hip=sit?.512:(run?.874:.922)+(moving?.028*cos(2*phase):.006*sin(phase));
    const lean=run?.121:moving?.064:sit?.052:.016;
    const rock=wave?.074*sin(phase*1.9):.016*sin(phase);
    const base=p.y+(sit?.47*(1-H):0);
    const pos=(v,x,y,z)=>v.set(p.x+H*(x*c+z*s),base+H*y,p.z+H*(z*c-x*s));
    function link(x,y,z,u,v,w,r,color){
      pos(v1,x,y,z);pos(v2,u,v,w);origin.addVectors(v1,v2).multiplyScalar(.5);
      axis.subVectors(v2,v1);const h=axis.length();if(h<.001)return;
      quat.setFromUnitVectors(up,axis.normalize());emit(bodies,origin,quat,r*H,h+.022,r*H,color);
    }
    function ell(x,y,z,r,h,d,color){
      pos(origin,x,y,z);quat.setFromAxisAngle(up,p.angle);emit(heads,origin,quat,H*r,H*h,H*d,color);
    }
    ell(0,hip,.003,.168,.111,.133,p.legs);
    link(rock,hip+.43,lean,0,hip+.07,.004,.172,p.cloth);
    ell(rock,hip+.419,lean,.213,.118,.147,p.cloth);
    ell(0,hip+.079,.003,.148,.10,.126,p.cloth);
    link(rock,hip+.476,lean,rock,hip+.61,lean+.013,.075,p.skin);
    ell(rock,hip+.67,lean+.025,.1,.131,.113,p.skin);
    ell(rock,hip+.753,lean-.004,.107,.066,.111,p.hair);
    ell(rock,hip+.702,lean-.052,.107,.103,.079,p.hair);
    ell(rock,hip+.614,lean+.124,.022,.005,.006,p.hair);
    for(const side of [-1,1]){
      ell(rock+side*.041,hip+.69,lean+.13,.013,.008,.009,sole);
      ell(rock+side*.038,hip+.706,lean+.122,.026,.005,.009,p.hair);
    }
    ell(rock,hip+.666,lean+.117,.028,.032,.037,p.skin);
    if(p.hat)ell(rock,hip+.741,lean+.047,.121,.032,.166,p.cloth);
    for(const side of [-1,1]){
      const stride=side*sin(phase),shift=side*cos(phase);
      const toe=sit?.391:moving?(run?.405:.29)*stride+.016:.031*side;
      const height=sit?.11:.079+(moving?max(0,shift)*(run?.266:.141)+p.slope*toe:0);
      const d=hypot(toe,hip-height),bend=sqrt(max(.002,.449**2-.25*d*d));
      const kneeY=(hip+height)*.5+toe/d*bend,kneeZ=toe*.5+(hip-height)/d*bend;
      link(side*.089,hip,0,side*.098,kneeY,kneeZ,.089,p.legs);
      link(side*.098,kneeY,kneeZ,side*.094,height,toe,.072,run?p.skin:p.legs);
      ell(side*.094,height-.012,toe+.057,.065,.056,.139,sole);
      const raised=wave&&(side>0||p.hat),pay=p.action===5&&side>0;
      const sm=moving?-.224*stride:0;
      const u=side*(raised?.271:.223)+rock,v=hip+(raised?.664:run?.201:.17);
      const w=lean+(sit?.138:sm);
      const ax=raised?u+.08*sin(phase*2.1):u*.79;
      const ay=hip+(raised?.91+.025*cos(phase*2):pay?.25+.08*sin(phase):sit?.09:run?.305:-.056);
      const az=lean+(raised?.06:pay?.398:sit?.352:run?.26+sm:.094+1.6*sm);
      link(side*.158+rock,hip+.43,lean,u,v,w,.067,p.cloth);
      link(u,v,w,ax,ay,az,.051,p.skin);ell(ax,ay,az,.046,.055,.047,p.skin);
      if(pay)link(ax,ay-.03,az,ax,ay+.122,az,.045,white);
    }
    quat.identity();origin.set(p.x,p.y+.017,p.z);
    emit(shade,origin,quat,.23,1,.143,null);
  }
  // Cards lean a little toward overhead views to preserve the audience from
  // a drone. No per-person draw call, texture load or skinning skeleton.
  function far(p,t,cam,dx,dy,dz){
    const back=sin(p.angle)*dx+cos(p.angle)*dz<0;
    const m=impostors[p.variant+(back?9:0)],i=m.count++;
    const d=max(.01,hypot(dx,dz)),c=dz/d,s=dx/d,tilt=min(.58,max(-.1,dy/d*.56));
    const sway=p.action===2?.054*sin(3*t+p.key):p.action===3?.026*sin(6*t+p.key):0;
    const h=p.height*(p.action===2?2.05:1.95),w=h*.5;
    const a=m.instanceMatrix.array,k=i*16;
    a[k]=w*c;a[k+1]=0;a[k+2]=-w*s;a[k+3]=0;
    a[k+4]=h*(sway*c-tilt*s);a[k+5]=h;a[k+6]=h*(-sway*s-tilt*c);a[k+7]=0;
    a[k+8]=s;a[k+9]=tilt;a[k+10]=c;a[k+11]=0;
    a[k+12]=p.x+a[k+4]*.5;a[k+13]=p.y+.46*h;a[k+14]=p.z+a[k+6]*.5;a[k+15]=1;
  }
  const view=new T.Vector3(),eye=new T.Vector3(),nearby=[];
  C.frame((dt,t,camera,state)=>{
    const mode=state.people|0,q=state.quality|0;
    if(!mode){if(root.visible){root.visible=false;lastMode=0}return}
    if(!bodies)init();
    const changing=lastMode!==mode||lastQuality!==q;
    root.visible=true;
    if(changing){build(mode,q);lastMode=mode;lastQuality=q}
    if(!changing&&t-lastTick<1/(mode===5?15:26)&&eye.distanceToSquared(camera.position)<.07)return;
    eye.copy(camera.position);lastTick=t;camera.getWorldDirection(view);
    for(const mesh of root.children)mesh.count=0;
    const reach=[75,125,166,190,235][q]**2,near=[7,10,13,16,19][q]**2;
    nearby.length=0;
    function draw(p){
      const dx=eye.x-p.x,dy=eye.y-p.y-.86,dz=eye.z-p.z;
      const d=dx*dx+dy*dy+dz*dz;
      if(d>reach||d<1.09||dx*view.x+dy*view.y+dz*view.z>1.4)return;
      // Hide figures directly on the user's sightline in seat preview.
      if(dx*dx+dz*dz<.79&&abs(dy)<1.77)return;
      if(d<near){p.d=d;nearby.push(p)}else far(p,t,eye,dx,dy,dz);
    }
    for(const p of walkers){walk(p,t);draw(p)}
    for(const p of visitors)draw(p);
    const limit=q===0?48:112;
    if(nearby.length>limit)nearby.sort((a,b)=>a.d-b.d);
    for(let i=0;i<nearby.length;i++){
      const p=nearby[i];
      if(i<limit)avatar(p,t);
      else far(p,t,eye,eye.x-p.x,eye.y-p.y-.86,eye.z-p.z);
    }
    for(const m of root.children){
      if(!m.count)continue;
      m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16);
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor){m.instanceColor.clearUpdateRanges();m.instanceColor.addUpdateRange(0,m.count*3);m.instanceColor.needsUpdate=true}
    }
  });
}
