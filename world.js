// Shared scene construction. Retain one instance buffer per local mesh/material
// combination and a sparse pedestrian index independent of rendered triangles.
const {cos,sin,atan2,round,abs,max,min,hypot,floor}=Math;
function crown(T) {
  const a=document.createElement('canvas'); a.width=a.height=384;
  const g=a.getContext('2d'); let seed=1349;
  const r=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  function branch(x,y,angle,l,d){
    const u=x+l*cos(angle),v=y+l*sin(angle);
    g.strokeStyle=d>2?'#524437':'#5f5d31';g.lineCap='round';g.lineWidth=d*d*.32;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
    if(d){
      for(let i=-1;i<=1;i++)branch(u,v,angle+.86*i+.7*(r()-.5),l*(.55+.24*r()),d-1);
    }else{
      for(let i=0;i<58;i++){
        const t=r()*6.28,b=r()**.52*19,dx=u+b*cos(t),dy=v+b*sin(t);
        const lum=20+17*r()+7*cos(t)-.048*(dy-200);
        g.fillStyle='hsl('+(65+r()*30)+',32%,'+lum+'%)';
        g.beginPath();g.ellipse(dx,dy,1+r()*3,1+r()*2,t,0,6.29);g.fill()
      }
    }
  }
  branch(194,386,-1.57,103,5);branch(192,336,-1.02,74,5);branch(193,335,-2.28,81,5);
  const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,side:T.DoubleSide,alphaTest:.52,roughness:1});
}
export function context(T,scene,state){
  const floors=[],rooms=[],frames=[],walls=new Map(),points=[],seats=[],streams=[],mats=new Map(),textures={},families=new Map(),geos=new Map();
  let target=scene, sets=new Map(), treeMat;
  const loader=new T.TextureLoader();
  const tex=(key,isColor=false)=>{
    if(!textures[key]){
      const t=loader.load('./assets/'+key+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;
      t.anisotropy=4;if(isColor)t.colorSpace=T.SRGBColorSpace;textures[key]=t;
    }
    return textures[key]
  };
  function mat(hex=0xffffff,kind='',opts={}){
    const key=hex+'|'+kind+JSON.stringify(opts);
    if(mats.has(key))return mats.get(key);
    const t=({stone:'stone',concrete:'concrete',tile:'concrete',wood:'wood',sandstone:'rock',grass:'ground',gravel:'ground',asphalt:'concrete'})[kind];
    const p=kind==='iron'?{metalness:.68,roughness:.44}:{roughness:.85};
    if(t)Object.assign(p,{map:tex(t,true),normalMap:tex(t+'-n'),roughnessMap:tex(t+'-r'),normalScale:new T.Vector2(.7,.7)});
    const m=new T.MeshStandardMaterial({...p,color:hex,...opts});
    m.userData.kind=kind;
    if(!Object.keys(opts).length)m.userData.batch=kind||'plain';
    mats.set(key,m);return m;
  }
  const scratch=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3();
  function inst(shape,x,y,z,w,h,d,m,yaw,rx,rz,orient){
    if(!m?.isMaterial)m=mat(m);
    const fam=m.userData.batch, k=shape+'|'+(fam||m.id);
    if(!sets.has(k)){
      if(fam&&!families.has(fam)){const copy=m.clone();copy.color.set(0xffffff);families.set(fam,copy)}
      sets.set(k,{shape,m:fam?families.get(fam):m,list:[],clrs:[],fam});
    }
    let set=sets.get(k);
    scratch.position.set(x,y,z);scratch.scale.set(w,h,d);
    if(orient)scratch.quaternion.setFromUnitVectors(up,orient);
    else scratch.rotation.set(rx||0,yaw||0,rz||0,'YXZ');
    scratch.updateMatrix();
    set.list.push(...scratch.matrix.elements);
    if(fam)set.clrs.push(...m.color.toArray());
  }
  function geo(shape){
    if(!geos.has(shape)){
      const [tag,k,n]=shape.split(',');
      const g=tag==='box'?new T.BoxGeometry():(tag==='leaf'||tag==='sign')?new T.PlaneGeometry():new T.CylinderGeometry(+k,1,1,+n);
      geos.set(shape,g)
    }
    return geos.get(shape)
  }
  function flush(){
    for(const item of sets.values()){
      const {shape,m,list,clrs,fam}=item;
      const obj=new T.InstancedMesh(geo(shape),m,list.length/16);
      obj.instanceMatrix.array.set(list);
      if(fam)obj.instanceColor=new T.InstancedBufferAttribute(new Float32Array(clrs),3);
      obj.name=(fam||m.name||'Fixture')+' · '+shape;obj.receiveShadow=true;
      obj.castShadow=!m.transparent;target.add(obj)
    }
    sets.clear();
  }
  function group(g,fn){
    if(!g.parent)target.add(g);
    const prev=target, buf=sets;target=g;sets=new Map();
    try{fn();flush()}finally{target=prev;sets=buf}
  }
  const C={T,scene,state,points,seats,frames,mat,group,flush,terrain:()=>-20,
    box:(x,y,z,w,h,d,m,a,rx,rz)=>inst('box',x,y,z,w,h,d,m,a,rx,rz),
    cyl(x,y,z,rt,rb,h,m,n=10){
      const r=max(.0001,rb);inst('cyl,'+(round(rt/r*20)/20)+','+n,x,y,z,r,h,r,m)
    },
    beam(a,b,r,m,n=8){
      dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const len=dir.length();
      if(len>.0001)inst('cyl,1,'+n,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,m,0,0,0,dir.normalize())
    },
    sign(text,x,y,z,w,h,yaw=0,bg='#352923',fg='#fff4db'){
      const a=document.createElement('canvas');a.width=512;a.height=max(44,min(384,round(512*h/w)));
      const g=a.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,a.height);g.fillStyle=fg;
      g.font='bold '+round(a.height*.50)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,a.height*.52,474);
      const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      const mesh=new T.Mesh(geo('sign'),new T.MeshBasicMaterial({map}));
      mesh.position.set(x,y,z);mesh.scale.set(w,h,1);mesh.rotation.y=yaw;target.add(mesh)
    },
    tree(x,y,z,h=4){
      treeMat??=crown(T);
      let a=sin(x*14+z)*2.8;
      for(let n=0;n<3;n++)inst('leaf',x,y+h*.5,z,h*.85,h,1,treeMat,a+n*1.0472);
      if(h>3)C.cyl(x,y+h*.15,z,h*.013,h*.021,h*.3,mat(0x524534),6)
    },
    block(x,z,w,d,lo=-Infinity,hi=Infinity,a=0){
      const c=cos(a),s=sin(a),u=abs(w)/2,v=abs(d)/2,ax=abs(c*u)+abs(s*v)+.24,az=abs(s*u)+abs(c*v)+.24;
      const b={x,z,u,v,lo,hi,c,s};
      for(let i=floor((x-ax)/5);i<=floor((x+ax)/5);i++)for(let j=floor((z-az)/5);j<=floor((z+az)/5);j++){
        const k=i*65536+j;if(!walls.has(k))walls.set(k,[]);walls.get(k).push(b)
      }
    },
    hits(x,y,z,r=.19){
      const arr=walls.get(floor(x/5)*65536+floor(z/5));if(!arr)return false;
      for(const b of arr)if(y+.24<b.hi&&y+state.height>b.lo){
        const dx=x-b.x,dz=z-b.z;
        if(abs(dx*b.c-dz*b.s)<b.u+r&&abs(dz*b.c+dx*b.s)<b.v+r)return true;
      }return false
    },
    floor:f=>floors.push(f),indoor:f=>rooms.push(f),
    ground(x,z,y){
      let best=null;
      for(const f of floors){const h=f(x,z,y);if(h!=null&&Number.isFinite(h)&&(best===null||h>best))best=h}
      return best??C.terrain(x,z)
    },
    room(x,y,z){for(const f of rooms){const r=f(x,y,z);if(r)return r}return ''},
    point(name,x,y,z,u,v,w,info=''){points.push({name,x,y,z,u,v,w,info})},
    sit:(x,y,z,yaw)=>seats.push({x,y,z,yaw}),
    frame:f=>frames.push(f),
    detail(x,y,z,range,make){streams.push({x,y,z,range,make,parent:target})},
    stream(cam){
      let builds=0;
      for(const a of streams){
        const d=hypot(a.x-cam.x,a.y-cam.y,a.z-cam.z),r=a.range*[.68,1,1.24,1.45,1.7][state.quality];
        if(!a.g&&d<r&&builds++<4){
          a.g=new T.Group();a.parent.add(a.g);group(a.g,a.make);
        }
        if(a.g){
          a.g.visible=d<r*1.09;
          if(d>r*1.65+60){a.g.traverse(m=>{if(m.isInstancedMesh)m.dispose()});a.g.removeFromParent();a.g=null}
        }
      }
    }
  };
  return C;
}
