/* Red Rocks auditorium. Local metres, audience faces -Z. See bowl.md for
   survey controls, photographic references and reconstruction limits. */
const PI=Math.PI, mix=(a,b,t)=>a+(b-a)*t, clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const pitch=(87-3.05)/69, deck=1.10;
// Centre-line fit to the 2020 DRCOG return cloud, constrained to the
// published 100 ft rise. The shallow rake steepens towards row seventy.
const level=i=>.361*i+(30.48-.361*69)*(i/69)**2;
const outline=[[0,19.4,20.1],[5,19.9,21.8],[12,21.3,24.6],[21,24.6,29.4],
  [30,27.4,33.1],[39,30,35.5],[48,32.4,36.1],[54,32.9,36],[59,32.4,35.3],
  [63,30.5,33.3],[66,26.5,29.4],[68,21.4,22.7],[69,20,20]];
function edge(i,s){
  let j=1;
  while(j<outline.length-1 && outline[j][0]<i)j++;
  const a=outline[j-1],b=outline[j],k=s<0?1:2;
  return mix(a[k],b[k],clamp((i-a[0])/(b[0]-a[0]),0,1));
}
const bend=i=>.0049-.000029*i;
const zAt=(i,x)=>3.05+pitch*i-bend(i)*x*x;
const rowAt=(x,z)=>(z-3.05+.0049*x*x)/(pitch+.000029*x*x);
const gap=i=>i>=7&&i<=14?4.55:0;
const seatAt=(row,u)=>{
  const i=clamp(Math.round(row)-1,0,69), a=edge(i,-1)-.35, b=edge(i,1)-.35;
  let x=mix(-a,b,clamp(u,0,1));
  if(gap(i)&&Math.abs(x)<4.9)x=(x<0?-1:1)*4.9;
  return [x,level(i),zAt(i,x)-.07];
};
function nearSeat(x,z){
  const t=rowAt(x,z),i=Math.ceil(t-.065);
  if(i<0||i>69 || Math.abs(x)>edge(i,Math.sign(x)) || Math.abs(x)<gap(i))return null;
  return [i+1,clamp((x+edge(i,-1)-.35)/(edge(i,-1)+edge(i,1)-.7),0,1)];
}

// Build only exposed faces. Batch by surface, with hand-authored occlusion,
// running texture coordinates, indexed quads and a shared seat-number atlas.
function surfaces(C){
  const {T,scene}=C, all=new Map();
  function face(m,a,b,c,d,shade=1,uv=null){
    if(!all.has(m))all.set(m,{p:[],i:[],u:[],c:[]});
    const q=all.get(m), n=q.p.length/3;
    q.p.push(...a,...b,...c,...d);
    q.i.push(n,n+1,n+2,n,n+2,n+3);
    if(!uv){
      const len=(v,w)=>Math.hypot(v[0]-w[0],v[1]-w[1],v[2]-w[2])*.5;
      const u=len(a,b),v=len(a,d);
      uv=[0,0,u,0,u,v,0,v];
    }
    q.u.push(...uv);
    for(let j=0;j<4;j++){
      const v=typeof shade==='number'?shade:shade[j];q.c.push(v,v,v);
    }
  }
  function flush(names='Auditorium',target=scene){
    for(const [mat,q] of all){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(q.u,2));
      g.setAttribute('color',new T.Float32BufferAttribute(q.c,3));
      g.setIndex(q.i);g.computeVertexNormals();g.computeBoundingSphere();
      const mesh=new T.Mesh(g,mat);mesh.name=names;mesh.receiveShadow=true;
      mesh.castShadow=mat.userData.plaques!==true;target.add(mesh);
    }
    all.clear();
  }
  return {face,flush};
}

function ticketAtlas(T){
  const a=document.createElement('canvas');a.width=1024;a.height=512;
  const g=a.getContext('2d');g.textBaseline='middle';g.textAlign='center';
  for(let i=0;i<256;i++){
    const x=i%16*64,y=Math.floor(i/16)*32;
    g.fillStyle=i>=180?'#8f4b36':'#39342e';g.fillRect(x,y,64,32);
    g.strokeStyle='#b0a897';g.lineWidth=1;g.strokeRect(x+1.5,y+1.5,61,29);
    g.fillStyle='#f6eee1';g.font='bold 21px sans-serif';
    g.fillText(i>=180?String(i-180):String(i),x+32,y+17);
    for(const xx of [x+5,x+59])g.fillRect(xx,y+15,2,2);
  }
  const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const m=new T.MeshStandardMaterial({map,roughness:.5,metalness:.32,vertexColors:true,side:T.DoubleSide});
  m.userData.plaques=true;
  return m;
}

export function bowl(C){
  const {T,mat,box,cyl,beam,block,tree,point}=C;
  C.seat=seatAt;
  C.nearSeat=(x,z)=>{
    if(C.mode==='Walk'&&Math.abs(x)<1.4&&z<12&&C.room(x,C.feet,z)==='Signature tunnel')return null;
    return nearSeat(x,z);
  };
  const {face,flush}=surfaces(C);
  const skin=(color,t,opts={})=>mat(color,t,{side:T.DoubleSide,vertexColors:true,...opts});
  const stone=skin(0xbe795d,'stone'), concrete=skin(0xd6c4ac,'concrete'),
    timber=skin(0xba8963,'wood'), gapMat=skin(0x493c30,''),
    tread=skin(0xc79983,'concrete'), crest=skin(0x796656,'iron',{metalness:.55,roughness:.45}),
    fir=skin(0xd59b62,'wood');
  const masonry=mat(0xba775b,'stone'), paving=mat(0xc9b5a1,'concrete'),
    edgeCap=mat(0xc08a73,'concrete'), rail=mat(0x985e45,'iron',{roughness:.48,metalness:.35}),
    black=mat(0x242426,'iron',{metalness:.38,roughness:.52}),
    truss=mat(0x514a48,'iron',{metalness:.57,roughness:.5}),
    steel=mat(0x8d8b86,'iron',{metalness:.7,roughness:.29}),
    shadow=mat(0x16161a),lamp=mat(0xffe3ac,'',{emissive:0xffc37a,emissiveIntensity:.75}),
    soil=mat(0x594131,'gravel');
  const atlas=ticketAtlas(T);
  function tag(n,a,b,c,d){
    const u=(n%16)/16,v=1-Math.floor(n/16)/16;
    face(atlas,a,b,c,d,1,[u,v,u+1/16,v,u+1/16,v-1/16,u,v-1/16]);
  }
  // Width tapers separately on each side. Leave actual gaps for FOH and
  // level accessible platforms at the front and top.
  for(let i=0;i<70;i++){
    const y=level(i),open=gap(i);
    const f=i===0?-2:i-.965, r=i+.035;
    let n=0;
    for(const s of [1,-1]){
      const len=edge(i,s),w0=edge(f,s),w1=edge(r,s);
      const count=Math.ceil((len-open)/2.65);
      const X=(t,w)=>s*mix(open,w,t);
      const at=(x,h=0,dz=0)=>[x,y+h,zAt(i,x)+dz];
      const ground=(u,front)=>{
        const x=X(u,front?w0:w1);
        return [x,y,i===0&&front?0:zAt(front?f:r,x)];
      };
      for(let j=0;j<count;j++){
        const u=j/count,v=(j+1)/count,a=X(u,len),b=X(v,len);
        const lum=.88+.095*Math.sin(9.15*i+17.48*j);
        const fa=ground(u,true),fb=ground(v,true),ba=ground(u,false),bb=ground(v,false);
        const arcUV=(a,b,c,d)=>[a,b,c,d].flatMap(p=>[p[0]*.5,p[2]*.5]);
        // The tread's far edge runs into a shaded gutter under the bench.
        face(concrete,fa,fb,bb,ba,[.87,.87,.67,.67],arcUV(fa,fb,bb,ba));
        if(i!==69){
          face(stone,ba,bb,[bb[0],level(i+1),bb[2]],[ba[0],level(i+1),ba[2]],[.7,.7,.38,.38]);
        }else{
          const p=[ba[0],y,88.03],q=[bb[0],y,88.03];
          face(concrete,ba,bb,q,p,.89,arcUV(ba,bb,q,p));
        }
        if(i===69 || (i===0 && Math.abs(a)<9.5))continue;
        // Ipe timber slab, edge bevel, split plank line, expansion joint,
        // dark underside and an ashlar wall behind the cantilever.
        const piece=(m,h1,z1,h2,z2,light)=>face(m,at(a,h1,z1),at(b,h1,z1),at(b,h2,z2),at(a,h2,z2),light,
          [a*.38,z1*1.4,b*.38,z1*1.4,b*.38,z2*1.4+(h2-h1),a*.38,z2*1.4+(h2-h1)]);
        piece(timber,.392,-.315,.46,-.315,lum*.64);
        piece(timber,.46,-.315,.472,-.303,lum*1.14);
        piece(timber,.472,-.303,.472,.024,lum);
        piece(timber,.472,.024,.393,.024,lum*.58);
        piece(gapMat,.393,.024,.392,-.315,.5);
        piece(gapMat,.474,-.112,.474,-.102,.62);
        face(gapMat,at(a,.474,-.303),at(a+s*.011,.474,-.303),at(a+s*.011,.474,.024),at(a,.474,.024),.66);
        // Concrete corbel and shadow in the drainage channel.
        face(concrete,at(a,.11,.05),at(a,.16,-.245),at(a,.393,-.271),at(a,.393,.05),.63);
        face(concrete,at(a,.16,-.245),at(a+s*.12,.16,-.245),at(a+s*.12,.393,-.271),at(a,.393,-.271),.63);
        piece(gapMat,.007,-.127,.007,.045,.43);
        if(j===count-1)face(timber,at(b,.392,-.315),at(b,.46,-.315),at(b,.472,.024),at(b,.393,.024),.58);
      }
      const left=s===1?len: -open, right=s===1?open:-len;
      const countSeats=Math.round((len-open)/.4572);
      for(let k=0;k<countSeats;k++){
        const x=mix(left,right,(k+.5)/countSeats);
        n++;
        if(i===69 || (i===0 && Math.abs(x)<11))continue;
        const half=.045;
        // Keep the plaques on the same planar chord as the timber.
        const p=(x,z)=>{
          const v=clamp((Math.abs(x)-open)/(len-open)*count,0,count),l=Math.floor(v);
          return [x,y+.477,mix(zAt(i,X(l/count,len)),zAt(i,X((l+1)/count,len)),v-l)+z];
        };
        tag(n,p(x-half,-.265),p(x+half,-.265),p(x+half,-.22),p(x-half,-.22));
      }
      const b=s*(len-.42),z=zAt(i,b),ty=y+(i===69?.014:.48);
      tag(181+i,[b-.132,ty,z-.238],[b+.132,ty,z-.238],[b+.132,ty,z-.115],[b-.132,ty,z-.115]);
      if(i===0 || i===69){
        const z=zAt(i,5);
        for(let j=0;j<5;j++){
          const x=s*(j*1.8+1),z=zAt(i,x);
          box(x,y+.008,z-.43,.031,.012,.8,steel,Math.atan(2*bend(i)*x));
        }
      }
    }
  }
  flush('Continental rows • numbered ipe and sandstone');

  // A continuous stair stringer on each flank. The side path follows the
  // same curve as the terraces, independently sampled at 193 step intervals.
  const stairPoint=(s,t,off,h)=>{
    const x=s*(edge(t,s)+off);
    return [x,h,zAt(t,x)];
  };
  C.aisle=(row,s=1)=>{
    const i=clamp(row-1,0,69), offset=4.56-.48*clamp((i-62)/4,0,1);
    return stairPoint(s<0?-1:1,i,offset,level((i+.5)*69/69.5));
  };
  const stepT=k=>-.5+69.5*k/193;
  const stepY=k=>level(clamp(k,0,193)*69/193);
  for(const s of [-1,1]){
    for(let k=0;k<193;k++){
      const a=stepT(k),b=stepT(k+1),h=stepY(k),hn=stepY(k+1);
      const p=(t,o,y=h)=>stairPoint(s,t,o,y);
      const j=k%11===10?.84:1;
      face(tread,p(a,-.22),p(a,6),p(b,6),p(b,-.22),[j,j,j*.79,j*.79]);
      face(tread,p(b,-.22),p(b,6),p(b,6,hn),p(b,-.22,hn),.63);
      face(stone,p(a,.03),p(b,.03),p(b,.03,h-.66),p(a,.03,h-.66),.75);
      face(stone,p(a,6,h-.74),p(b,6,h-.74),p(b,6,h+.2),p(a,6,h+.2),.78);
      if(k>5&&k<185){
        face(stone,p(a,5.86),p(b,5.86),p(b,5.86,h+.2),p(a,5.86,h+.2),.9);
        face(tread,p(a,5.86,h+.2),p(b,5.86,h+.2),p(b,6,h+.2),p(a,6,h+.2));
      }
      if(k===0){
        const x=s*edge(a,s);
        face(tread,p(a,0),p(a,6),[x+s*6,0,0],[x,0,0],1);
      }
      if(k===192){
        face(tread,p(b,0,hn),p(b,6,hn),[s*26,hn,88.03],[s*20,hn,88.03],1);
      }
    }
    for(let k=6;k<184;k+=4){
      for(const d of [3.54,5.74]){
        const a=stepT(k),b=stepT(k+4);
        const p=(t,h)=>stairPoint(s,t,d,h);
        const x=p(a,stepY(k)),q=p(b,stepY(k+4));
        const v=(a,h)=>[a[0],a[1]+h,a[2]];
        beam(v(x,-.12),v(x,.96),.033,rail,6);
        if(d>4 || k%12!==2){
          for(const h of [.50,.96])beam(v(x,h),v(q,h),.033,rail,6);
        }
        if(d>4){
          const dx=q[0]-x[0],dz=q[2]-x[2];
          block((x[0]+q[0])/2,(x[2]+q[2])/2,.16,Math.hypot(dx,dz)+.05,x[1]-.7,q[1]+.85,Math.atan2(dx,dz));
        }
        if(k%16===6 && d>4){
          box(x[0],x[1]+1,x[2],.21,.18,.21,truss);
          box(x[0],x[1]+1.16,x[2],.155,.17,.155,lamp);
          box(x[0],x[1]+1.28,x[2],.29,.07,.29,truss);
        }
      }
    }
    // Low coursed tree boxes at the inner edge of the steps. Preserve a
    // clearance beside all bench ends and openings between the boxes.
    for(let i=3;i<=63;i+=4){
      const [x,y,z]=stairPoint(s,i,1.91,level(i));
      const [xx,,zz]=stairPoint(s,i+1,1.91,0);
      const angle=Math.atan2(xx-x,zz-z);
      box(x,y+.08,z,1.85,1.36,2.36,masonry,angle);
      box(x,y+.79,z,1.98,.12,2.45,edgeCap,angle);
      box(x,y+.87,z,1.66,.06,2.10,soil,angle);
      tree(x,y+.88,z,3.1+1.35*Math.sin(i*3.7+s)+.6);
      block(x,z,1.92,2.37,y-.68,y+2,angle);
    }
  }
  flush('North and south steps');

  // Stage architecture. A051 plan: curved front, clipped corners, taper
  // to a narrower rear edge. A204/A301: transverse crown plus rear fall.
  const zFront=x=>2.44-3.86*(x/19.38)**2;
  const zRear=x=>Math.abs(x)<=14.7?-20.73+1.08*(x/14.7)**2:mix(-19.65,-1.42,(Math.abs(x)-14.7)/4.68);
  const roofY=(x,z)=>deck+15.82-.054*Math.abs(x)+.074*(z-2.44);
  const top=(x,z,off=0)=>[x,roofY(x,z)+off,z];
  const strip=19.38/51;
  for(let j=-51;j<51;j++){
    const a=j*strip,b=a+strip,fa=zFront(a),fb=zFront(b),ra=zRear(a),rb=zRear(b);
    const shade=.89+.085*Math.sin(14.7*j);
    face(crest,top(a,fa),top(b,fb),top(b,rb),top(a,ra),shade);
    face(crest,top(a,fa),top(a,ra),top(a,ra,.041),top(a,fa,.041),.75);
    face(fir,top(a,fa,-.19),top(a,ra,-.19),top(b,rb,-.19),top(b,fb,-.19),shade);
    face(crest,top(a,fa),top(a,fa,-.22),top(b,fb,-.22),top(b,fb),.9);
    face(crest,top(a,ra),top(b,rb),top(b,rb,-.22),top(a,ra,-.22),.8);
  }
  flush('2021 canopy • standing seam and Douglas fir');
  // Clear the side-stage stair through the apron and the north wing.
  box(0,-.082,-3.36,50.4,.16,6.72,paving);
  box(0,-.082,-18.28,50.4,.16,6.44,paving);
  box(3.52,-.082,-10.89,43.36,.16,8.34,paving);
  box(-23,-.082,-10.89,4.4,.16,8.34,paving);
  box(0,.494,-10.67,33.6,.985,21.34,masonry);
  box(0,deck-.06,-10.67,33.62,.12,21.34,paving);
  box(0,1,-.01,33.65,.11,.085,truss);
  for(let j=-7;j<=7;j++)box(2*j,.53,.012,.026,.92,.021,rail);
  for(let k=0;k<3;k++){
    const z=-3.41-7.95*k;
    box(0,deck+12.01,z,29.98,.25,.21,truss);
    for(let i=-5;i<5;i++){
      const x=i*3.0+.04;
      beam([x,deck+12.08,z],[x+1.48,roofY(x+1.48,z)-.36,z],.084,truss,6);
      beam([x+1.48,roofY(x+1.48,z)-.36,z],[x+2.94,deck+12.08,z],.084,truss,6);
    }
  }
  for(let i=-5;i<=5;i++){
    const x=i*2.945;
    box(x,deck+12.14,-9.46,.16,.32,20.46,truss);
    const a=-19.35,b=zFront(x)-.52;
    beam(top(x,a,-.31),top(x,b,-.31),.12,truss,6);
    for(let j=0;j<3;j++){
      const z=-3.41-7.95*j,y=roofY(x,z)-.25;
      box(x,(deck+12+y)*.5,z,.12,y-deck-12,.13,truss);
    }
  }
  // Four bifurcated columns, three primary truss lines and a working deck.
  for(const s of [-1,1]){
    for(const z of [-8.15,-16.28]){
      const x=s*(z>-10?14:12.86);
      cyl(x,deck+1.85,z,.495,.66,3.7,paving,20);
      block(x,z,1.16,1.16,deck,deck+8);
      for(const a of (z>-10?[-3.41,-11.36]:[-11.36,-19.31])){
        const t=.20,q=mix(z,a,t);
        beam([x,deck+3.45,z],[mix(x,s*14.48,t),deck+5.25,q],.467,paving,16);
        beam([mix(x,s*14.48,t),deck+5.21,q],[s*14.48,deck+12.08,a],.377,truss,16);
      }
    }
    // High sandstone wings with flared concrete piers on each side.
    const x=s*22;
    cyl(x,6.65,-1.37,.78,.38,13.3,paving,14);
    cyl(x,9.06,-1.37,1.54,.78,2,paving,16);
    cyl(x,13,-1.37,1.76,1.76,6.16,masonry,24);
    cyl(x,16.12,-1.37,1.83,1.83,.15,edgeCap,24);
    box(s*22.4,13,-6.18,3.23,6.18,10.6,masonry,-s*.12);
    box(s*22.4,16.12,-6.18,3.39,.15,10.73,edgeCap,-s*.12);
    box(s*23,4.91,-13.48,3.8,9.8,14.1,masonry);
    box(s*23,10.03,-13.48,3.87,.47,14.23,edgeCap);
    if(s>0)box(s*19.45,2.97,-13.5,3.29,5.94,15.7,masonry);
    else {
      box(-19.45,2.97,-18.22,3.29,5.94,6.26,masonry);
      box(-19.45,4.33,-10.37,3.29,3.22,9.44,masonry);
    }
    box(s*19.45,6.02,-13.5,3.46,.18,15.79,edgeCap);
    block(s*23,-13.48,3.8,14.1,0,16);
    block(x,-1.37,1.35,1.38,0,12);
    if(s>0)block(s*19.45,-13.5,3.29,15.7,0,6);
    box(s*24,1.38,-6.36,1.68,2.76,.18,black);
    box(s*24.56,1.12,-6.24,.08,.33,.09,steel);
    cyl(s*24.39,.47,-2.28,.085,.085,.94,mat(0xeaa62f),10);
    cyl(s*24.39,.77,-2.28,.088,.088,.04,lamp,10);
    box(s*21.55,1.23,-.54,.17,1.6,.06,rail);
    box(s*21.55,1.9,-.44,.23,.2,.17,lamp);
    // Independent stairways climb the apron at the outer edges.
    for(let k=0;k<7;k++){
      const h=(k+1)*deck/7,x=s*(18.81-.31*k);
      box(x,h*.5,-2,.314,h,2.52,edgeCap);
    }
    for(const z of [-3.2,-.8]){
      beam([s*18.95,.12,z],[s*18.95,1.06,z],.042,rail);
      beam([s*18.95,1.06,z],[s*16.78,2.06,z],.043,rail);
      beam([s*16.78,deck,z],[s*16.78,2.06,z],.042,rail);
    }
    for(const h of [.45,1.03])beam([s*16.64,deck+h,-3.6],[s*16.64,deck+h,-20.8],.033,truss);
    for(let j=0;j<10;j++)box(s*16.64,deck+.52,-3.6-1.91*j,.062,1.04,.062,truss);
    block(s*16.64,-12.25,.1,17.3,deck,deck+1);
    beam([s*14.4,deck+12.1,-19.4],[s*14.4,deck+12.1,.26],.14,truss);
  }
  // Rigging gallery and protective rails along its front edge.
  for(const h of [11.95,12.26,12.78,13.05])box(0,deck+h,.54,31.72,h<12?.19:.045,.097,truss);
  for(let j=-10;j<=10;j++)box(j*1.55,deck+12.5,.54,.052,1.07,.058,truss);
  for(let i=0;i<7;i++){
    for(let j=0;j<12;j++)box((j-5.5)*2.39,deck+11.88,-1.34-2.37*i,2.14,.11,.15,black);
  }
  // Backstop separates the apron from the natural stage rock.
  box(0,deck+.37,-21.22,33.7,.77,.26,masonry);
  block(0,-21.22,33.7,.26,deck,deck+.77);

  // FOH: offset workstations flank the open stair down to the tunnel.
  const fohA=zAt(6.035,0),fohB=zAt(15.035,0);
  const fohY=z=>z<12?mix(2.65,3.20,clamp((z-fohA)/(12-fohA),0,1)):
    z<15.4?3.2:z<18.5?4.54:5.75;
  for(let k=0;k<4;k++){
    const a=mix(fohA-.13,12,k/4),b=mix(fohA-.13,12,(k+1)/4);
    box(0,fohY(b)-.08,(a+b)*.5,9.10,.16,b-a,edgeCap);
  }
  box(0,5.66,(18.5+fohB)*.5,9.10,.18,fohB-18.5,edgeCap);
  for(const s of [-1,1]){
    box(s*2.8,3.11,13.7,3.50,.18,3.4,edgeCap);
    box(s*2.8,4.45,16.95,3.5,.18,3.1,edgeCap);
    box(s*2.8,3.83,15.44,3.5,1.34,.12,masonry);
    box(s*2.8,5.08,18.54,3.5,1.19,.12,masonry);
    box(s*1.076,2.87,15.27,.052,3.36,6.53,masonry);
    for(const [a,b,h] of [[12,15.4,3.2],[15.4,18.5,4.54]]){
      const x=s*1.11;
      for(const dz of [a,b-.05])beam([x,h,dz],[x,h+.92,dz],.04,rail,8);
      for(const dh of [.42,.92])beam([x,h+dh,a],[x,h+dh,b],.04,rail,8);
      block(x,(a+b)/2,.11,b-a,h-.49,h+.96);
    }
    for(let j=0;j<14;j++){
      const a=12+j*6.5/14,b=a+6.5/14;
      const y=mix(3.2,5.75,(j+1)/14);
      box(s*4,y-.09,(a+b)/2,1.07,.18,b-a,paving);
    }
    for(const x of [s*4.49,s*3.51]){
      for(const h of [.43,.93])beam([x,3.2+h,12],[x,5.75+h,18.5],.035,rail,6);
      for(let k=0;k<=4;k++){
        const y=mix(3.2,5.75,k/4),z=mix(12,18.5,k/4);
        beam([x,y,z],[x,y+.95,z],.035,rail);
      }
      block(x,15.25,.09,6.5,2.98,6.65);
    }
    // Clamped cloth over a stowed truss and coiled stage cables.
    beam([s*4.37,3.19,12.1],[s*4.37,5.73,12.1],.058,steel);
    beam([s*4.37,5.71,12.1],[0,6.27,12.1],.062,steel);
    beam([s*4.37,5.71,12.1],[s*4.37,6.91,20.65],.042,steel);
    for(let j=0;j<5;j++){
      const x=s*4.39;
      box(x,5.945,19.48+j*.3,.2,.42,.22,truss);
    }
    for(let k=0;k<4;k++){
      const y=6.04+k*.137;
      beam([s*4.47,y,20.82],[0,y,20.82],.029,rail);
    }
    const x=s*2.23;
    block(x,20.82,4.51,.1,5.72,6.66);
    box(x,5.97,fohB-.08,4.55,.43,.15,masonry);
    for(let j=0;j<3;j++)box(s*j*2.22,6.18,20.82,.055,.92,.055,rail);
  }
  box(0,6.867,20.72,8.96,.15,.34,truss);
  for(let j=-8;j<=8;j++)box(j*.52,6.974,20.72,.41,.094,.31,black);

  // Guard the open drop at the front while allowing passage beneath.
  for(const x of [-1.04,1.04])beam([x,3.15,11.96],[x,4.14,11.96],.036,rail);
  for(const y of [3.68,4.14])beam([-1.04,y,11.96],[1.04,y,11.96],.036,rail);
  block(0,11.96,2.10,.08,3.18,4.15);
  function caseBox(x,y,z,w,h,d){
    box(x,y+h/2,z,w,h,d,shadow);
    for(const a of [-1,1]){
      box(x+a*w*.49,y+h/2,z+d/2,.028,h,.027,steel);
      box(x,y+h/2+a*(h*.49-.01),z,w+.03,.031,d+.028,truss);
      box(x+a*w*.28,y+h*.52,z+d*.51,.132,.046,.019,steel);
    }
  }
  // Local console display art. All three screens share the same atlas.
  const panel=document.createElement('canvas');panel.width=1536;panel.height=320;
  const lcd=panel.getContext('2d');
  lcd.fillStyle='#071222';lcd.fillRect(0,0,1536,320);
  for(let i=0;i<3;i++){
    const accent=['#45a7d8','#44ceac','#e48f5b'][i], x=512*i;
    lcd.fillStyle=accent;lcd.fillRect(x,0,512,36);
    lcd.fillStyle='#0b1c2e';lcd.font='bold 20px sans-serif';
    lcd.fillText(['01   /   INPUT LEVELS','02   /   BUS EQUALIZER','03   /   MONITOR SENDS'][i],x+15,25);
    lcd.fillStyle='#345267';
    for(let k=0;k<10;k++)lcd.fillRect(x+4,49+25*k,504,1);
    if(i!==1){
      for(let k=0;k<16;k++){
        const u=x+8+31*k;
        lcd.fillStyle='#153045';lcd.fillRect(u,52,25,206);
        const dots=Math.round(10+5*Math.cos(k*2.37+i)+3*Math.sin(k+i));
        for(let j=0;j<dots;j++){
          lcd.fillStyle=j<12?'#45c797':j<16?'#ffd578':'#f46c74';
          lcd.fillRect(u+7,247-11*j,11,8);
        }
        lcd.fillStyle=accent;lcd.fillRect(u,270,25,31);
        lcd.fillStyle='#00091b';lcd.font='bold 14px monospace';lcd.fillText(String(k+1).padStart(2,'0'),u+4,290);
      }
    }else{
      for(let k=0;k<24;k++){lcd.fillStyle='#214858';lcd.fillRect(x+13+k*21,53,1,195)}
      for(let k=0;k<2;k++){
        lcd.lineWidth=4;lcd.strokeStyle=k===0?accent:'#ee9460';lcd.beginPath();
        for(let j=0;j<=480;j++)lcd.lineTo(x+14+j,161+31*Math.sin(.046*j+4*k)+38*Math.cos(.021*j+k)+12*Math.sin(j*.073));
        lcd.stroke();
      }
      lcd.fillStyle='#d9eeee';lcd.font='16px monospace';lcd.fillText('31    62    125    250    500    1k    2k    4k    8k',x+17,293,474);
    }
  }
  const panelTexture=new T.CanvasTexture(panel);
  panelTexture.colorSpace=T.SRGBColorSpace;panelTexture.anisotropy=4;
  const panelPaint=new T.MeshBasicMaterial({map:panelTexture,side:T.DoubleSide,toneMapped:false});
  panelPaint.userData.plaques=true;
  function consoleBank(x,y,z){
    box(x,y+.72,z,1.77,.076,.84,truss);
    for(const side of [-.73,.73])box(x+side,y+.355,z,.067,.71,.72,black);
    box(x,y+.84,z,1.55,.135,.71,black,0,.10);
    for(const i of [-1,0,1]){
      const p=x+i*.50,u=(i+1)/3;
      box(p,y+1.17,z-.335,.462,.335,.066,shadow,0,-.23);
      const q=(dx,h)=>[p+dx,y+1.17+h,z-.292-h*.235];
      face(panelPaint,q(-.212,.14),q(.212,.14),q(.212,-.14),q(-.212,-.14),1,[u,1,u+1/3,1,u+1/3,0,u,0]);
    }
  }
  const screen=mat(0x21475a,'',{emissive:0x20778e,emissiveIntensity:.51});
  const amber=mat(0xed9357,'',{emissive:0xe27835,emissiveIntensity:.78});
  const green=mat(0x4bc791,'',{emissive:0x41d682,emissiveIntensity:.84});
  const fohKit=new T.Group(); C.scene.add(fohKit);
  C.group(fohKit,()=>{
    for(const s of [-1,1]){
      consoleBank(s*2.24,3.2,13);
      consoleBank(s*2.24,4.54,16.36);
      caseBox(s*3.58,5.75,20.09,1.28,.8,.64);
      caseBox(s*2.03,5.75,20.17,1.17,.49,.74);
      caseBox(s*2.87,3.2,14.98,.93,1.07,.63);
      for(const [y,z] of [[3.2,14.01],[4.54,17.52]]){
        const x=s*2.23;
        cyl(x,y+.46,z,.252,.235,.095,black,12);
        cyl(x,y+.22,z,.04,.061,.43,steel,8);
        box(x,y+.79,z+.225,.45,.43,.075,black,0,.14);
        for(const dz of [-.19,.19])box(x,y+.023,z+dz,.47,.042,.047,truss);
      }
    }
  });
  flush('FOH • illustrative console displays',fohKit);
  C.detail(0,4.54,16.3,29,()=>{
    for(const s of [-1,1]){
      const x=s*2.24;
      for(const [y,z] of [[3.2,13],[4.54,16.36]]){
        for(let k=0;k<24;k++){
          const xx=x+(k-11.5)*.06,dz=.105+Math.cos(k*5.23)*.123;
          box(xx,y+.909,z+.097,.019,.008,.367,shadow,0,.10);
          box(xx,y+.924-dz*.1,z+dz,.035,.026,.046,steel,0,.1);
          for(let j=0;j<3;j++){
            const zz=z-.117-j*.051;
            box(xx,y+.94+j*.006,zz,.037,.021,.03,j===0?amber:(j===1?green:screen),0,.10);
          }
          cyl(xx,y+.977,z-.268,.014,.017,.046,black,6);
        }
        for(let j=0;j<4;j++){
          const a=[x+s*(.15+j*.05),y+.81,z-.42],b=[x+s*(.22+j*.04),y+.033,z-.61];
          beam(a,b,.012,black,5);beam(b,[x+s*1.05,y+.018,z-.28+j*.05],.012,black,5);
        }
      }
    }
  });

  // Temporary shows. Every group shares the permanent stage and the same
  // front-of-house shell. Only the selected rig contributes draw calls.
  function set(name,build){
    const g=new T.Group();g.name=name;g.visible=false;
    C.scene.add(g);C.group(g,build);return g;
  }
  const showRig=set('Touring line arrays and motor truss',()=>{
    for(const s of [-1,1]){
      for(let i=0;i<13;i++){
        const r=Math.max(0,i-7)*.08,y=deck+10.95-i*.451;
        const x=s*(10.84+.035*i),z=-.72+.84*(1-Math.cos(2*r));
        box(x,y,z,1.58,.416,1.01,shadow,-s*.09,r);
        box(x-s*.04,y-.012,z+.5,1.48,.352,.034,black,-s*.09,r);
        box(x+s*.78,y,z,.065,.388,1.08,truss,-s*.09,r);
      }
      for(let i=-1;i<=1;i+=2)beam([s*10.84+i*.64,deck+11.11,-.8],[s*10.84,deck+12,-.8],.026,steel);
      for(let j=0;j<4;j++)caseBox(s*12.7,deck+.69*(j%2),-2.8-1.05*Math.floor(j/2),1.47,.68,.94);
    }
    for(const z of [-.78,-6.56,-13.64]){
      for(const y of [11.32,11.83])box(0,y,z,21.7,.078,.078,truss);
      for(let j=0;j<24;j++){
        const x=(j-11.5)*.88;
        beam([x-.44,11.32,z],[x,11.83,z],.03,truss,5);
        beam([x,11.83,z],[x+.44,11.32,z],.03,truss,5);
        box(x,11.08,z,.245,.392,.29,black);
        cyl(x,10.86,z,.14,.198,.32,black,8);
        cyl(x,10.687,z,.149,.163,.034,j%3===0?amber:lamp,8);
      }
      for(const x of [-9,-3,3,9])beam([x,11.83,z],[x,13.05,z],.033,black);
    }
    for(let j=-2;j<=2;j++){
      const x=j*3.17;
      box(x,deck+.205,-.62,.91,.34,.57,shadow,0,-.42);
      box(x,deck+.338,-.75,.79,.033,.42,truss,0,-.42);
    }
    for(const x of [-8.6,8.6])box(x,deck+.022,-8,.163,.043,15.65,black);
  });
  const image=document.createElement('canvas');image.width=768;image.height=960;
  const art=image.getContext('2d');
  const displayMap=new T.CanvasTexture(image);displayMap.colorSpace=T.SRGBColorSpace;
  const video=new T.MeshBasicMaterial({map:displayMap,toneMapped:false});
  function billboard(style){
    const [mid,light,ink]=style===3?['#4148af','#7efff1','#0b0c22']:['#b5432b','#ffd19b','#191627'];
    art.fillStyle=ink;art.fillRect(0,0,768,960);
    const glow=art.createRadialGradient(384,410,80,384,410,500);
    glow.addColorStop(0,mid);glow.addColorStop(1,ink);
    art.fillStyle=glow;art.fillRect(0,0,768,960);
    for(let i=0;i<20;i++){
      art.lineWidth=i===0?7:1.5;art.strokeStyle=light;art.globalAlpha=1-i*.048;
      art.beginPath();art.arc(384,433,130+i*10,0,PI*2);art.stroke();
    }
    art.globalAlpha=1;art.fillStyle=light;art.beginPath();art.arc(384,433,117,0,PI*2);art.fill();
    for(let i=0;i<9;i++){
      art.beginPath();art.moveTo(-20,960);
      for(let j=0;j<44;j++){
        const px=j*18,py=427+44*i+42*Math.sin(.17*j+i*.6)+21*Math.cos(j*.43+i*.14)+8*Math.sin(j*13.6)-Math.abs(px-384)*.27;
        art.lineTo(px,py);
      }
      art.lineTo(780,960);art.closePath();art.fillStyle=ink;art.fill();
      art.strokeStyle=i<3?light:mid;art.lineWidth=4;art.stroke();
    }
    art.fillStyle=light;art.textAlign='center';
    art.font='700 82px sans-serif';art.fillText('RED ROCKS',384,837);
    art.font='500 30px sans-serif';art.fillText('M O R R I S O N   /   C O',384,895);
    displayMap.needsUpdate=true;
  }
  const screens=set('Side video panels',()=>{
    for(const s of [-1,1]){
      box(s*16.47,7.94,-3.81,5.34,6.75,.29,shadow);
      box(s*16.47,7.94,-3.634,5.19,6.54,.03,video);
      for(const q of [-1,1])beam([s*16.47+q*1.57,11.27,-3.81],[s*16.47+q*.92,13.07,-3.81],.055,truss);
    }
  });
  function mic(x,z,h=1.52){
    cyl(x,deck+.027,z,.167,.21,.054,black,12);
    cyl(x,deck+h*.48,z,.014,.022,h*.96,truss,6);
    beam([x,deck+h*.92,z+.15],[x,deck+h+.08,z-.21],.017,steel);
    beam([x,deck+h+.08,z-.18],[x,deck+h+.08,z-.34],.041,black);
  }
  function stool(x,z){
    cyl(x,deck+.69,z,.215,.215,.093,shadow,12);
    for(let j=-1;j<=1;j+=2)for(let k=-1;k<=1;k+=2)
      beam([x+j*.166,deck,z+k*.166],[x+j*.12,deck+.661,z+k*.12],.026,steel,6);
  }
  function guitar(x,z){
    const w=mat(0xbe7535,'wood');
    cyl(x,deck+.24,z,.215,.18,.316,w,14);cyl(x,deck+.477,z,.163,.135,.214,w,12);
    box(x,deck+.845,z,.066,.687,.063,truss);
    box(x,deck+1.188,z,.098,.176,.066,w);
    box(x,deck+.33,z+.199,.116,.031,.043,black);
    for(let j=-1;j<=1;j++)beam([x+j*.02,deck+.33,z+.21],[x+j*.015,deck+1.23,z+.044],.004,steel,4);
  }
  const acoustic=set('Acoustic trio',()=>{
    for(const x of [-1.8,1.8]){
      stool(x,-3.88);mic(x,-3.34,1.21);guitar(x+.49,-3.95);
    }
    caseBox(0,deck,-6,1.29,.76,.8);
  });
  const rock=set('Rock backline',()=>{
    box(0,deck+.25,-7.2,4.2,.50,2.9,black);
    for(let k=-2;k<=2;k++){
      const x=k*.485,y=deck+.89+Math.cos(k)*.24,z=-6.72-.28*Math.abs(k);
      cyl(x,y,z,.262,.259,.39,rail,16);
      cyl(x,y+.19,z,.259,.268,.033,steel,16);
      beam([x,y-.18,z],[x,deck+.52,z],.037,steel);
    }
    for(let j=0;j<12;j++){
      const a=j*PI/6,r=.45;
      beam([r*Math.sin(a),deck+1+r*Math.cos(a),-6.74],[r*Math.sin(a),deck+1+r*Math.cos(a),-6.03],.037,steel,6);
    }
    for(let j=0;j<2;j++)for(let i=0;i<11;i++){
      const a=i*PI/11;
      box(0,deck+1,-6.03-.72*j,.89,.13,.024,shadow,0,0,a);
    }
    for(const s of [-1,1]){
      for(let j=0;j<2;j++){
        const x=s*(1.46-.35*j),z=-7.55+1.31*j;
        beam([x,deck+.51,z],[x,deck+2.17,z],.023,steel);
        cyl(x,deck+2.12,z,.052,.372,.067,amber,18);
        caseBox(s*5.62,deck+j*1.02,-6.5,1.33,.98,.84);
      }
      guitar(s*4.41,-4.67);mic(s*4,-3.15);
    }
    mic(0,-1.96);
  });
  const electronic=set('Electronic live desk',()=>{
    box(0,deck+.38,-4.11,6.3,.76,2.55,black);
    box(0,deck+1.24,-3.58,4.9,.93,1,shadow);
    for(let j=-16;j<=16;j++){
      const height=.41+.3*Math.sin(j*.88);
      box(j*.143,deck+1.24,-3.07,.079,height,.041,j%3===0?green:screen);
    }
    for(let j=-1;j<=1;j++){
      box(j*1.12,deck+1.78,-3.58,.96,.136,.61,truss);
      cyl(j*1.12,deck+1.89,-3.58,.21,.24,.077,shadow,24);
    }
    for(let j=1;j<=11;j++){
      for(const s of [-1,1]){
        const half=4.05-.2*j,x=s*j*.72,z=-10-.33*j,angle=s*.23;
        box(x,6.2,z,.113,2*half,.17,j%3===0?green:screen,0,0,angle);
        const end=x-Math.sin(angle)*half;
        beam([end,6.2+Math.cos(angle)*half,z],[end,deck+12.1,z],.019,black,5);
      }
    }
  });
  const orchestra=set('Orchestral risers',()=>{
    for(let i=0;i<4;i++){
      const n=6+2*i,h=deck+i*.19;
      for(let j=0;j<n;j++){
        const a=((j+.5)/n-.5)*2.26,r=3.02+1.56*i,x=r*Math.sin(a),z=-1.62-r*Math.cos(a);
        const xx=x-.53*Math.sin(a),zz=z+.53*Math.cos(a);
        box(x,h-.11*i,z,1.53,.22*i+.013,1.41,black,-a);
        box(x,h+.44,z,.45,.066,.446,shadow,-a);
        box(x+.21*Math.sin(a),h+.68,z-.21*Math.cos(a),.445,.42,.036,shadow,-a);
        for(const s of [-1,1])box(x+.174*s,h+.21,z,.024,.42,.35,truss,-a);
        cyl(xx,h+.449,zz,.018,.029,.898,truss,5);
        box(xx,h+.92,zz,.5,.33,.042,black,-a,.29);
        box(xx+.031*Math.sin(a),h+.92,zz-.031*Math.cos(a),.408,.287,.012,paving,-a,.29);
      }
    }
    box(0,deck+.12,-1.87,1.36,.24,1.24,black);
    mic(0,-2.43);
  });
  const comedy=set('Comedy stool and microphone',()=>{mic(0,-2.91);stool(1.42,-3.51)});
  const setup=set('Load in',()=>{
    for(let j=-2;j<=2;j++)caseBox(j*2.48,deck,-8+1.54*(j%2),1.64,1.04,1.13);
    for(let j=-8;j<=8;j++)beam([j*1.02,deck,-3.5],[j*1.02+.51,deck+.47,-3.5],.039,steel);
    for(const h of [deck+.039,deck+.469])box(0,h,-3.5,17.53,.072,.072,steel);
  });
  const teardown=set('Load out',()=>{
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)caseBox(7.76-1.39*i,deck,-4-1.23*j,1.28,.89,1);
    for(let j=0;j<6;j++)box(-4,deck+.088+j*.14,-6.04,4.38,.138,2.5,truss);
  });
  const covers=set('FOH • protective cover',()=>{
    for(const side of [-1,1]){
      const x=side*2.24;
      for(const [h,z] of [[3.2,13],[4.54,16.36]]){
        box(x,h+1.03,z,1.88,.81,.99,truss,0,.017);
        box(x,h+1.404,z,1.91,.115,1.03,black,0,.017);
        for(const offset of [-.694,.694])box(x+offset,h+1.069,z,.047,.821,1.06,rail);
      }
    }
  });
  // Narrow moving pools in the theatrical haze, attenuated in daylight.
  const shaftGeometry=new T.CylinderGeometry(.076,1.12,1,12,1,true);
  const shaftMat=new T.MeshBasicMaterial({transparent:true,opacity:.06,depthWrite:false,
    blending:T.AdditiveBlending,toneMapped:false});
  const shafts=new T.InstancedMesh(shaftGeometry,shaftMat,8);
  shafts.frustumCulled=false;shafts.visible=false;shafts.name='Production beams';C.scene.add(shafts);
  const up=new T.Vector3(0,1,0),a=new T.Vector3(),b=new T.Vector3(),dir=new T.Vector3(),obj=new T.Object3D(),tint=new T.Color();
  const options=[null,acoustic,rock,electronic,orchestra,comedy,setup,teardown];
  let active=-1;
  C.frame((dt,t,camera,state)=>{
    const k=state.stage|0;
    if(active!==k){
      options.forEach((g,i)=>{if(g)g.visible=i===k});
      showRig.visible=k>=1&&k<=5;
      screens.visible=showRig.visible;
      covers.visible=k>=6;
      shafts.visible=k===2||k===3;
      if(shafts.visible){
        for(let j=0;j<8;j++){
          tint.setHex(k===3?[0x66baff,0x8b64ff,0x61f8de][j%3]:[0xffbe76,0xffecb3,0xff8044][j%3]);
          shafts.setColorAt(j,tint);
        }
        shafts.instanceColor.needsUpdate=true;
      }
      billboard(k);active=k;
    }
    if(k===3||k===2){
      const night=clamp((Math.abs((state.hour??15)-13)-5)/2,0,1);
      shaftMat.opacity=(.029+.073*night)*(k===3?1.29:1);
      for(let j=0;j<8;j++){
        const x=(j-3.5)*2.64;
        a.set(x,10.68,j%2?-6.56:-13.64);
        b.set(x*.55+3.8*Math.sin(j+t*.63),deck+.035,-3+1.85*Math.sin(j*1.38+t*.58));
        dir.subVectors(a,b);obj.position.addVectors(a,b).multiplyScalar(.5);
        obj.scale.y=dir.length();obj.quaternion.setFromUnitVectors(up,dir.normalize());
        obj.updateMatrix();shafts.setMatrixAt(j,obj.matrix);
      }
      shafts.instanceMatrix.needsUpdate=true;
      screen.emissiveIntensity=.95+.62*Math.sin(t*2.2);
      green.emissiveIntensity=1.04+.39*Math.cos(t*1.9);
    }else{
      screen.emissiveIntensity=.51;green.emissiveIntensity=.84;
    }
  });

  // The walking surface shares the visual row and stair coordinates.
  // Keep the signature tunnel separate from the auditorium above it.
  C.floor((x,z,currentY)=>{
    const a=Math.abs(x);
    if(z < -21.5 || z > 88.04 || a > 42.4)return null;
    if(z<=0){
      if(a>25.2||currentY< -1||(Math.abs(x+19.45)<1.36&&z< -5.5&&z>=-13.15))return null;
      if(a<=16.8)return deck;
      if(a<18.98&&z>=-3.26&&z<=-.74)return deck*clamp((18.98-a)/2.18,0,1);
      return 0;
    }
    const t=rowAt(x,z),s=x<0?-1:1;
    const w=edge(t,s);
    if(a>w+6.04)return null;
    if(a<4.55 && t>6.035 && t<15.035){
      if(a<=1.05&&z>=12&&z<18.5)return null;
      let h=fohY(z);
      if(a>3.43 && z>=12 && z<=18.5)h=mix(3.2,5.75,(z-12)/6.5);
      return currentY<h-1.65?null:h;
    }
    if(a<1.26&&z<12&&currentY<level(Math.max(0,t))-.82)return null;
    if(a>w-.03)return level(clamp((t+.5)*69/69.5,0,69));
    return level(clamp(Math.ceil(t-.035),0,69));
  });
  point('On stage',0,deck,-2.47,0,17,51,'The canopy replaced the earlier roof in 2021. Four forked columns carry the steelwork above the stage.');
  point('Front of house',2.2,4.54,18.13,1.82,5.42,13.64,'Rows 8–15 surround the mixing position. The consoles and the nearby tunnel entrance are interpretations.');
  point('Row 43',...seatAt(43,.48),0,5,-3,'Continuous bench seating wraps the bowl without radial aisles. Positions are approximate.');
  for(const s of [-1,1])point(s===1?'South stairs':'North stairs',...C.aisle(29,s),s*15,6,2,'The stepped walk curves beside sandstone planters. The published climb from the stage to Top Plaza is 193 steps.');
}
