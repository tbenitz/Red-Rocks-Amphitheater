// A distant ground surface and downtown height field. All positions stay in the
// stage coordinate system, even in telephoto mode. No screen-space scaling.
import {rooftops,plains} from './denver-data.js';

export function denver(C){
  const {T,scene}=C;
  const bytes=s=>new DataView(Uint8Array.from(atob(s),ch=>ch.charCodeAt(0)).buffer);
  const drop=(x,z)=>(x*x+z*z)/12742000;
  function layer(name,order,pos,colors,idx,uv){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);
    const m=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide,depthWrite:!uv});
    const node=new T.Mesh(g,m);
    node.name=name;node.renderOrder=order;scene.add(node);
    return node
  }
  // Fade the ground back into aerial haze at the borders of the DEM extension.
  const data=bytes(plains),verts=[],tint=[],faces=[],coords=[];
  for(let j=0;j<126;j++)for(let i=0;i<101;i++){
    const k=i+j*101,x=i*200-12000,z=-4992-j*200;
    const y=data.getInt16(2*k,true)-drop(x,z);
    const amount=Math.min(1,i/12,(100-i)/12,j/9,(125-j)/27);
    const slope=i?y-verts[verts.length-2]:0;
    const d=.05+amount*(.095+Math.max(-.12,Math.min(.12,slope/150))+.05*Math.sin(k*193.61));
    const E=(x*.258819-z*.965926)/.7697-11711386;
    const N=(-x*.965926-z*.258819)/.7697+4817458;
    coords.push(((.5+E/40075016.6856)*2048-425)/3,1-((.5-N/40075016.6856)*2048-776)/3);
    verts.push(x,y,z);tint.push(1-d*.98,1-d,1-d*1.09);
    if(i&&j)faces.push(k,k-1,k-101,k-1,k-102,k-101)
  }
  const land=layer('Foothills to Denver • regional DEM',-95,verts,tint,faces);
  land.geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  const aerial=new T.TextureLoader().load('./assets/metro.webp',texture=>{
    // Preblend the distant drape with haze while keeping the runway, reservoir
    // and street grid visible under magnification. Tint it with the current sky.
    const canvas=document.createElement('canvas');canvas.width=canvas.height=768;
    const ctx=canvas.getContext('2d');ctx.drawImage(texture.image,0,0);
    ctx.fillStyle='rgba(255,255,255,.65)';ctx.fillRect(0,0,768,768);
    texture.image=canvas;texture.needsUpdate=true
  });
  aerial.anisotropy=4;land.material.map=aerial;
  const packed=bytes(rooftops),roof=new Uint8Array(340*700);
  for(let p=0;p<packed.byteLength;){
    const row=packed.getUint16(p,true),start=packed.getUint16(p+2,true),n=packed.getUint16(p+4,true);
    p+=6;
    for(let i=0;i<n;i++)roof[row*700+start+i]=packed.getUint8(p++)
  }
  const pos=[],colors=[],idx=[],uv=[];
  // Order far to near, because two buildings at 20 km can share a depth
  // buffer value. The park and the hills still occlude the distant geometry.
  for(let j=339;j>=0;j--)for(let i=0;i<700;i++){
    const k=i+j*700,h=roof[k];
    if(!h)continue;
    const x=i*4-5600,z=-18600-j*8,b=-353-drop(x,z),y=b+h;
    const face=(a,c,d,e,lo,brightness)=>{
      const n=pos.length/3;
      pos.push(a,lo,c,d,lo,e,d,y,e,a,y,c);
      const u=(i+j*2)/24;
      uv.push(u,lo/96,u+.042,lo/96,u+.042,y/96,u,y/96);
      for(let r=0;r<4;r++){
        const f=brightness*(r<2?1.13:1);
        colors.push(f*.87,f*.95,f)
      }
      idx.push(n,n+1,n+2,n,n+2,n+3)
    };
    const near=roof[k-700]||0,right=roof[k+1]||0;
    const f=.37+.09*Math.sin(Math.round(h/13)*2.51);
    if(right<h)face(x+4,z-8,x+4,z,b+(right||-35),f+.105);
    if(near<h)face(x,z,x+4,z,b+(near||-35),f);
    // The sight line from Red Rocks is slightly above the highest roofs.
    const n=pos.length/3;
    pos.push(x,y,z,x+4,y,z,x+4,y,z-8,x,y,z-8);
    for(let r=0;r<4;r++){colors.push(.78,.81,.83);uv.push(0,0)}
    idx.push(n,n+1,n+2,n,n+2,n+3)
  }
  const city=layer('Downtown Denver • 2020 USGS 3DEP',-90,pos,colors,idx,uv);
  function texture(night){
    const windows=document.createElement('canvas');windows.width=windows.height=192;
    const g=windows.getContext('2d');
    g.fillStyle='#fff';g.fillRect(0,0,192,192);
    for(let i=0;i<48;i++)for(let j=0;j<24;j++){
      g.fillStyle=night&&Math.sin(i*72+j*31)>.41?'#ffe9ac':night?'#262e42':'#edf4ff';
      g.fillRect(i*4,j*8,3,night?7:5)
    }
    const map=new T.CanvasTexture(windows);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    return map
  }
  const daylight=texture(false),lit=texture(true);
  city.material.map=daylight;
  C.horizon=(day,w)=>{
    const visible=w<3||w===8;
    city.visible=land.visible=visible;
    land.material.color.copy(scene.fog.color).multiplyScalar(1.045);
    city.material.color.copy(scene.fog.color).multiplyScalar(w===2?1.74:w===1?1.12:1);
    if(day<.22)city.material.color.addScalar(.18*(1-day/.22));
    city.material.map=day<.32?lit:daylight
  };
}
