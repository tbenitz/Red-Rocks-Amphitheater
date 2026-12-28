import {denver} from './denver.js';
// Georeferenced park and its walking surfaces, in metres in the same frame as the stage.
// Heights derive from the USGS NED via Mapzen. See campus.md for survey limits.
import {guide, heights} from './terrain.js';

const {abs, max, min, sin, cos, hypot, atan2, PI, floor, ceil, sqrt} = Math;
const clamp = (t,a=0,b=1)=>max(a,min(b,t)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>(t=clamp(t), t*t*(3-2*t));
const lerp=(p,q,t)=>[mix(p[0],q[0],t),mix(p[1],q[1],t),mix(p[2],q[2],t)];
const between=(p,q)=>hypot(q[0]-p[0],q[2]-p[2]);
const sdist=(x,z,x0,z0,x1,z1)=>max(x0-x,x-x1,z0-z,z-z1);

function elevation() {
  const grids=heights.map(([R,step,scale,payload])=>{
    const data=atob(payload), n=2*R/step+1, f=new Int16Array(n*n);
    let j=0;
    const next=()=>{const v=data.charCodeAt(j>>1);return j++%2?v&15:v>>4};
    for(let i=0;i<f.length;i++) {
      const v=next(), delta=v===15?((next()<<12|next()<<8|next()<<4|next())<<16>>16):v-7;
      f[i]=delta+(i>=n?f[i-n]:0)+(i%n?f[i-1]-(i>=n?f[i-1-n]:0):0);
    }
    return (x,z)=>{
      const a=clamp((x+R)/step,0,n-1.00001),b=clamp((z+R)/step,0,n-1.00001);
      const u=floor(a),v=floor(b),i=u+n*v;
      return mix(mix(f[i],f[i+1],a-u),mix(f[i+n],f[i+1+n],a-u),b-v)/scale;
    };
  });
  return (x,z)=>{
    const r=max(abs(x),abs(z));
    if(r<400)return grids[0](x,z);
    if(r<480)return mix(grids[0](x,z),grids[1](x,z),smooth((r-400)/80));
    if(r<1700)return grids[1](x,z);
    if(r<1984)return mix(grids[1](x,z),grids[2](x,z),smooth((r-1700)/284));
    return grids[2](x,z);
  };
}

// Signed distance to a closed, irregular lot perimeter. Negative inside.
function lotDistance(x,z,lot) {
  if(sdist(x,z,...lot.bounds)>36)return 1e6;
  let d=Infinity,inside=false;
  for(const {u,v,a,b,len} of lot.edges) {
    if((v>z)!==(v+b>z)&&x<u+(z-v)*a/b)inside=!inside;
    const t=clamp(((x-u)*a+(z-v)*b)/len);
    d=min(d,(x-u-a*t)**2+(z-v-b*t)**2);
  }
  return sqrt(d)*(inside?-1:1);
}

export function campus(C) {
  const {T,scene,box:B,beam:L,cyl:Y,sign,mat,point,detail,block,frame}=C;
  const raw=elevation();
  let s=1226;
  const rnd=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
  const asphalt=mat(0x797573,'asphalt'), gravel=mat(0xd5a288,'gravel'),
    concrete=mat(0xc8b39e,'concrete'), dirt=mat(0xb78a62,'gravel'),
    iron=mat(0x92543c,'iron'), steel=mat(0x524847,'iron'), white=mat(0xeae0c8),
    stripe=mat(0xd8ab5d), stone=mat(0xa26a52,'stone'), sandstone=mat(0xc16f4b,'sandstone'),
    blue=mat(0x275697), black=mat(0x222121), wood=mat(0x86604a,'wood'),
    lamp=mat(0xffecd4,'',{emissive:0xffc78d,emissiveIntensity:1.25}),
    glass=mat(0x364950,'',{roughness:.19,metalness:.38});
  C.routes??=[];

  // Refine the generalized map at the upper apron, south shoulder and clipped
  // gravel corners visible in the USGS return-intensity raster and orthophoto.
  const edgesSouth={
    68:[[500,228],[484,229],[459,210],[434,206],[402,193],[365,180],[343,194],[333,193],[281,169],[222,171],[220,80],[227,66],[315,126],[346,139],[373,145],[442,145],[485,184],[503,196],[506,202]],
    67:[[396,-361],[410,-348],[435,-332],[442,-325],[458,-315],[456,-307],[458,-286],[438,-258],[431,-255],[310,-255],[306,-266],[375,-354],[382,-359]],
    66:[[629,-419],[629,-332],[603,-330],[596,-336],[581,-345],[564,-348],[550,-347],[491,-332],[477,-333],[456,-342],[413,-370],[416,-414],[433,-441],[491,-445],[506,-451]]
  };
  // South planes fitted to classified ground returns inside each perimeter.
  const lots=[];
  function park(id,name,a,b,c,material,spot,aim,surface) {
    const poly=edgesSouth[id]||guide[id].slice(0,-1), level=(x,z)=>a*x+b*z+c;
    const xx=poly.map(p=>p[0]),zz=poly.map(p=>p[1]);
    const bounds=[min(...xx),min(...zz),max(...xx),max(...zz)];
    const edges=poly.map(([u,v],i)=>{
      const [x,z]=poly[(i+1)%poly.length],a=x-u,b=z-v;
      return {u,v,a,b,len:a*a+b*b};
    });
    const xyz=([x,z])=>[x,level(x,z),z], points=poly.map(xyz);
    const lot={name,id,bounds,edges,level,poly,points,xyz,material,spot,aim};
    lots.push(lot);
    C.routes.push({name,type:'lot',points:[...points,points[0]]});
    point(name,...xyz(spot),...xyz(aim).map((v,i)=>i===1?v+1.55:v),surface);
    return lot;
  }
  const un=park(83,'Upper North Lot',-.0187,.09,13.68,asphalt,[-198,76],[-175,61],
    'South end of the paved lot. Take the North Walk around Creation Rock or climb toward Top Circle.');
  const ln=park(78,'Lower North Lot',-.0396,.0364,-17.3,gravel,[-269,-194],[-239,-190],
    'The triangular red gravel lot beside Trading Post Road. The linking trail climbs toward Upper North.');
  const us=park(68,'Upper South Lot',-.05203,.05596,-25.641,gravel,[246,99],[310,151],
    'The accessible paved apron and elongated gravel lot meet the elevated South Ramp at the north end.');
  const ls1=park(67,'Lower South Lot 1',-.09062,.01992,-28.938,gravel,[330,-281],[432,-300],
    'The closer of the two lower southern parking areas. Follow the walking route toward the Trading Post.');
  const ls2=park(66,'Lower South Lot 2',-.07917,.04524,-25.436,gravel,[443,-377],[592,-393],
    'Beyond the curve of Red Rocks Park Road, east of Lower South Lot 1.');
  const tc=park(77,'Top Circle Lot',0,0,38.8,concrete,[-139,160],[-110,154],
    'The high turnaround above Upper North. Follow the sloping pedestrian concourse toward the plaza.');
  const ju=park(89,'Jurassic Lot',-.0437,.0341,-88.64,gravel,[-413,-990],[-389,-1010],
    'The eastern lot by Entrance 2. The route to the Trading Post follows Red Rocks Park Road and the Will Call Trail.');

  // One spatial index serves grading, route collision and vegetation masks.
  const cells=new Map(),key=(x,z)=>floor(x/40)*1000+floor(z/40),empty=[];
  const at=(x,z)=>cells.get(key(x,z))||empty;
  function indexSegment(p,q,w,kind) {
    const x=p[0], z=p[2], a=q[0]-x, b=q[2]-z;
    const seg={x,z,a,b,h:p[1],dh:q[1]-p[1],len:a*a+b*b,r:w/2,kind};
    const k=w/2+26;
    for(let i=floor((min(x,q[0])-k)/40);i<=floor((max(x,q[0])+k)/40);i++)
      for(let j=floor((min(z,q[2])-k)/40);j<=floor((max(z,q[2])+k)/40);j++) {
        const n=1000*i+j;
        if(!cells.has(n))cells.set(n,[]);
        cells.get(n).push(seg);
      }
  }
  function nearest(x,z) {
    let dist=1e6, y=-1e4,kind='';
    for(const s of at(x,z)) {
      const u=x-s.x,v=z-s.z,t=clamp((u*s.a+v*s.b)/s.len);
      const d=sqrt((u-s.a*t)**2+(v-s.b*t)**2)-s.r;
      if(d<dist){dist=d;y=s.h+s.dh*t;kind=s.kind;}
    }
    return {dist,y,kind};
  }
  function approach(x,z) {
    let y=raw(x,z);
    for(const lot of lots) {
      const d=lotDistance(x,z,lot);
      if(d<24)y=mix(y,lot.level(x,z),smooth((24-d)/21));
    }
    return mix(y,-47,smooth((20-sdist(x,z,151,-188,241,-110))/17));
  }
  const paths=[];
  function route(name,xyz,w,kind='path',rail=false) {
    const pts=[];
    for(const q of xyz) {
      const p=pts.at(-1);
      if(p&&between(p,q)<.05)continue;
      const n=p?ceil(between(p,q)/(rail?3:12)):1;
      for(let i=1;i<n;i++)pts.push(lerp(p,q,i/n));
      pts.push(q);
    }
    for(let i=1;i<pts.length;i++)indexSegment(pts[i-1],pts[i],w,kind);
    paths.push({name,pts,w,kind,rail});
    C.routes.push({name,type:kind==='road'?'road':'path',points:pts});
    return pts;
  }
  function traced(name,control,w=7.5,k='road') {
    const p=[];
    for(const [x,z] of control) {
      const last=p.at(-1),q=[x,0,z];
      if(last&&between(last,q)<1)continue;
      const count=last?max(1,ceil(between(last,q)/(name.includes("entry")||name.includes("trail")||name.includes("Trail")?5.3:13))):1;
      for(let i=1;i<=count;i++){
        const v=last?lerp(last,q,i/count):q;
        v[1]=approach(v[0],v[2]);p.push(v);
      }
    }
    // Smooth the running grade without moving route junctions.
    if(k==='road')for(let pass=0;pass<3;pass++) {
      const copy=p.map(v=>v[1]);
      for(let i=1;i<p.length-1;i++){
        const m=between(p[i],p[i-1]),n=between(p[i],p[i+1]);
        p[i][1]=mix(copy[i],mix(copy[i-1],copy[i+1],m/(m+n)),.65);
      }
    }
    // Dovetail intersecting paths and lots into their pre-existing grade.
    for(const v of p){
      const q=nearest(v[0],v[2]);
      if(q.dist<6)v[1]=mix(v[1],q.y,smooth((6-q.dist)/5));
      for(const l of lots) if(lotDistance(v[0],v[2],l)<(l===ls1?6:4.1))v[1]=l.level(v[0],v[2]);
    }
    return route(name,p,w,k);
  }
  const alameda=traced('W. Alameda Parkway',guide[92],7.7);
  const ship=traced('Ship Rock Road',guide[90]);
  const parkRd=traced('Red Rocks Park Road',guide[95],8);
  const trade=traced('Trading Post Road',guide[94].slice(0,23));
  traced('Trading Post junction',guide[94].slice(22));
  traced('Red Rocks Trail Road',guide[93],6.5);
  traced('Plains View Road',guide[96],6);
  function link(name,curve,width=6.2,k='road') {return traced(name,curve,width,k)}
  [
    ['Upper North',[-380,13],[-370,-3]],['Upper North',[-288,107],[-276,82]],
    ['Upper North',[-241,168.9],[-221,151]],['Lower North',[-401,-263],[-393,-235]],
    ['Lower North',[-254,-211],[-266,-190]],['Upper South',[247,57],[238,84]],
    ['Upper South',[333,118],[327,146]],['Upper South',[463.2,139.7],[452,170]],
    ['Lower South 1',[327,-339],[341,-307]],['Lower South 1',[400,-380],[390,-347]],
    ['Lower South 2',[397,-383],[440,-392]],['Lower South 2',[587,-338],[589,-366]],
    ['Jurassic',[-392,-1091],[-384,-1055],[-404,-1013]]
  ].forEach(([name,...curve])=>link(name+' entry',curve));
  link('Trading Post entry',[[194.5,-185.2],[199,-172],[206,-166]],6.6);
  link('Trading Post exit',[[225,-199],[230,-188],[222,-177]],6.6);
  const pathRef=(name,p,w=2.1)=>traced(name,p,w,'trail');
  pathRef('Trading Post Trail',[[207,-149],[196,-133],...guide[265]]);
  pathRef('Red Rocks Trail',guide[266]);
  pathRef('Dakota Ridge connection',guide[267]);
  pathRef('Geologic Overlook Trail',[...guide[270].slice().reverse(),...guide[269]]);
  pathRef('Overlook spur',guide[271]);
  pathRef('Will Call Trail',[[189,-156],...guide[282],[65,-397]],2.5);
  pathRef('Lower South trail',guide[284],2.8);
  pathRef('Trading Post connection',[[158.8,-151],[179,-156],[195,-155.6],[211.4,-142.33]],3);
  const ramp=route('South Ramp',[
    us.xyz([241,95]),us.xyz([226,81]),[213,-29.5,69],[199,-27.8,58],[179,-25,49],[167,-23.5,44],
    [156,-21.7,35],[150,-20.3,25],[148,-19.5,20],[144,-18.6,16],[135,-17.3,12],
    [118,-14.8,3.6],[103,-12.7,1],[88,-10.3,-3],[79,-8.8,-5],[65,-6.8,1],[61,-6.8,1]
  ],3.96,'bridge',true);
  const north=route('North Walk',[
    un.xyz([-195,75]),un.xyz([-182,66]),[-171,21.5,56],[-153,19,35],[-148,18.6,26],[-142,17.5,3],
    [-137,16.7,-12],[-130,15.8,-17],[-107,13,-29],[-101,12.3,-30],[-91,10,-29],[-70,7,-30],
    [-58,5,-32],[-52,4,-30],[-42.5,3,-25],[-39.05,2.7,-20]
  ],3.45,'walk',true);
  const top=route('Upper concourse',[
    tc.xyz([-135,159]),tc.xyz([-126,155]),[-106,37.4,154],[-87,35.9,150],[-74,34.8,144],
    [-62,33.6,138],[-51,32.7,130],[-38,31,118],[-32,30.48,112]
  ],7.25,'walk',true);
  // A paved switchback near Elbow Lot links the Trading Post and lower Drop-Off.
  const back=route('South entrance approach',[
    [179,-47,-156],[173,-47,-138],[172,-47,-117],[170,nearest(170,-112).y,-112],[166,nearest(166,-103).y,-103],[162,-43.7,-90],[151,-42,-75],[131,-38,-61],
    [118,-36,-54],[110,-33,-45],[100,-30,-36],[97,-28,-26],[91,-25,-21],
    [80,-21,-24],[66,-18,-32],[56,-15,-32],[50,-13,-26],[51,-11,-18],
    [59,-8.6,-11],[63,-6.8,1]
  ],4.7,'walk');
  const edge=link('North approach',[[-254,-189],[-227,-183],[-188,-177],[-139,-151],[-105,-130]],3.1,'path');
  const spur=route('Funicular trail',[edge.at(-1),[-105,-17,-111],[-129,-10,-96],[-149,-3,-74],[-161,4,-54],
    [-174,9,-22],[-184,14,-4],[-198,18,20],[-205,20.65,34],un.xyz([-213,45])],2.5,'trail');
  const shortcut=route('North stair approach',[[edge.at(-1)[0]+6,edge.at(-1)[1],edge.at(-1)[2]+4],[-97,-17,-112],[-80,-10,-89],
    [-67,-4,-75],[-55,-.5,-60],[-49,2,-45],[-48,3.7,-30]],2.8,'walk',true);

  function stair(name,base,end,w,flights,count) {
    const pts=[base],dz=(end[2]-base[2]),dx=end[0]-base[0],d=hypot(dx,dz);
    const a=atan2(dx,dz),run=d/flights,dy=(end[1]-base[1])/flights;
    const pitch=min(.39,run/(count+3));
    for(let f=0;f<flights;f++){
      const p=lerp(base,end,f/flights),q=lerp(base,end,(f+1)/flights);
      const crest=lerp(p,q,pitch*count/run);crest[1]=q[1];
      for(let i=0;i<count;i++) {
        const [x,,z]=lerp(p,crest,(i+.5)/count);
        B(x,p[1]+dy*(i+1)/count-.14,z,w,.28,pitch+.005,concrete,a);
      }
      const [x,,z]=lerp(crest,q,.5);
      B(x,q[1]-.14,z,w,.28,run-count*pitch+.004,concrete,a);
      pts.push(crest,q);
    }
    return route(name,pts,w,'stairs',true);
  }
  const southStairs=stair('South Slope Stairway',ramp.at(-1),[37,0,1],5.1,5,8);
  const northStairs=stair('North entrance stairs',north.at(-1),[-37,0,1],4.1,3,5);
  const topStairs=stair('Top Circle stairs',un.xyz([-200,126]),tc.xyz([-166,146]),3.5,4,14);
  const si=route('South landing',[southStairs.at(-1),[25,0,1]],4.6,'walk');
  const ni=route('North landing',[northStairs.at(-1),[-28.55,0,1]],4.6,'walk');
  C.campusTours={south:[...ramp,...southStairs.slice(1),...si.slice(1,-1),[25,.47,1]],north:[...north,...northStairs.slice(1),...ni.slice(1),[-24,.4,1]],top};
  point('South Ramp',...ramp[12],...ramp[19].map((v,i)=>i===1?v+1.5:v),'The steel-supported concrete walkway bends around Ship Rock toward five flights of steps.');
  point('North Walk',...north[13],...north[21].map((v,i)=>i===1?v+1.6:v),'The north path winds through sandstone above the lower entrance.');
  point('Geologic Overlook',...C.routes.find(r=>r.name==='Geologic Overlook Trail').points.at(-1),0,15,0,'Look southeast across the park from this spur beyond Plains View Road.');

  // Highest valid walking surface at overlapping decks. Use the true side of each
  // approach instead of projecting the ground vertically through the service tunnel.
  C.floor((x,z,y)=>{
    let h=-Infinity;
    for(const l of lots)if(lotDistance(x,z,l)<=.04)h=max(h,l.level(x,z));
    for(const s of at(x,z)) {
      const u=x-s.x,v=z-s.z,t=(u*s.a+v*s.b)/s.len;
      if(t<-.05||t>1.05)continue;
      if((u-s.a*t)**2+(v-s.b*t)**2>(s.r+.09)**2)continue;
      let level=s.h+s.dh*clamp(t);
      if(x<0&&x>-29&&abs(z)<7&&y< -1.3)continue;
      if(x<0&&x>-33.4&&z>88&&y<29.8)continue;
      h=max(h,level);
    }
    return isFinite(h)?h:null;
  });

  // Grading. Footpaths are excavated or raised locally in a narrow corridor.
  // Coarser terrain cells use a wider margin so the grade stays below road decks.
  function grade(x,z,step) {
    let h=raw(x,z);
    if(max(abs(x),abs(z))>1580)return h;
    let lotD=1e6,H=0;
    for(const lot of lots) {
      const d=lotDistance(x,z,lot);
      if(d<lotD){lotD=d;H=lot.level(x,z);}
    }
    if(lotD<step+17)h=mix(h,H-.09,smooth((step+17-lotD)/16));
    const s=nearest(x,z),w=s.dist;
    if(w<step+12) {
      let land=s.y-.18-step*.045;
      if(s.kind==='bridge')land=min(h,s.y-1.4);
      if(s.kind==='stairs')land-=.48;
      if(lotD<3)land=min(land,H-.1);
      h=mix(h,land,smooth((step+12-w)/10));
    }
    // Clear the lower hall and service tunnel, keeping walkable patio edges.
    const ax=abs(x);
    if(ax>35 && ax<147 && z> -26 && z<138) {
      // The DEM includes the monoliths. Pull the landscape down beneath the
      // measured rock skins, preserving the grade at adjoining walkways.
      const d=sdist(ax,z,43,x<0?-12:14,x<0?130:122,107);
      const y=clamp((z-2)*.338,-6,29) - 2.3 - .05*(ax-44);
      h=mix(h,min(h,y),smooth((12-d)/11)*smooth((w-1)/5));
    }
    if(ax<80&&z>-65&&z<157) {
      const y=30.48*clamp((z-3)/85),mid=sin(PI*clamp((z-3)/85));
      const lip=sdist(ax,z,0,-24,36+8*mid,88);
      h=mix(h,min(h,y-1-3.2*mid),smooth((11-lip)/7));
      if(z>84&&ax<41) {
        const n=sdist(x,z,-34,88,34,126);
        h=mix(h,25.48,smooth((8-n)/5.5));
      }
      const tube=min(sdist(x,z,-21,-21,16,-4),sdist(x,z,-2,-4,2,6),sdist(x,z,-2,6,2,22));
      if(tube<7)h=mix(h,-4.65,smooth((7-tube)/4.5));
      if(ax<42&&z<8&&z>-22)h=min(h,-.55);
    }
    const post=sdist(x,z,151,-188,241,-110);
    if(post<12)h=mix(h,-47,smooth((12-post)/8));
    // Reverse the Trading Post transform to excavate its lower garden.
    if(x>185&&x<267&&z> -175&&z< -85){
      const u=193+cos(.68)*(x-218)+sin(.68)*(z+137);
      const v=-117-sin(.68)*(x-218)+cos(.68)*(z+137);
      const lawn=sdist(u,v,199,-129,219,-105);
      if(lawn<12)h=mix(h,-50.08,smooth((12-lawn)/6))
    }
    return h;
  }

  const createMesh=(name,material,pos,uv,idx,colors)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);mesh.name=name;mesh.receiveShadow=true;scene.add(mesh);
    return mesh;
  };

  // Nested DEM meshes share precisely the same edge heights. Interpolate the same
  // triangle as the GPU when walking between paths or planting vegetation.
  const rings=[[192,3],[576,8],[1536,16],[2112,32],[4992,96]].map(([R,step])=>{
    const n=roundCount(R,step);
    return {R,step,n,h:new Float32Array(n*n)};
  });
  function roundCount(R,step){return Math.round(2*R/step)+1}
  function ground(x,z) {
    const r=max(abs(x),abs(z)), ring=rings.find(l=>r<=l.R)||rings.at(-1);
    const {R,step,n,h}=ring;
    const a=clamp((x+R)/step,0,n-1.00001),b=clamp((z+R)/step,0,n-1.00001);
    const i=floor(a),j=floor(b),u=a-i,v=b-j,k=i+n*j;
    return u+v<1?h[k]+u*(h[k+1]-h[k])+v*(h[k+n]-h[k])
      :h[k+n+1]+(1-u)*(h[k+n]-h[k+n+1])+(1-v)*(h[k+1]-h[k+n+1]);
  }
  C.terrain=ground;
  const axial=(x,z)=>{
    // Outcrops in exposed grades, with a patchier transition to grassland.
    if(abs(x)+abs(z)>1300)return .05;
    return (abs(raw(x-6,z)-raw(x+6,z))+abs(raw(x,z-6)-raw(x,z+6)))/13
      +.14*sin(x*.18+z*.063)+.12*cos(z*.091+x*.122);
  };
  const backfill={vertexColors:true,polygonOffset:true,polygonOffsetUnits:5,polygonOffsetFactor:.25};
  const grass=mat(0xffffff,'grass',backfill),distant=mat(0xffffff,'',backfill);
  // North-up USGS orthophoto drape for the flanks beyond the developed bowl.
  // The first UV set remains in metres for the close-up normal/roughness maps.
  const photo=new T.TextureLoader().load('./assets/hills.webp');
  photo.channel=1;photo.colorSpace=T.SRGBColorSpace;photo.anisotropy=4;
  photo.wrapS=photo.wrapT=T.MirroredRepeatWrapping;
  const hills=grass.clone();hills.map=photo;
  for(let k=rings.length-1;k>=0;k--){
    const {R,step,n,h}=rings[k],inner=rings[k-1]?.R||0,outer=rings[k+1];
    const pos=[],uv=[],idx=[],colors=[];
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=i*step-R,z=j*step-R,id=j*n+i,r=max(abs(x),abs(z));
      const y=r<inner?0:grade(x,z,step);
      if(outer&&r===R) {
        const u=(x+outer.R)/outer.step,v=(z+outer.R)/outer.step,m=floor(v)*outer.n+floor(u);
        h[id]=outer.h[m]+(u-floor(u))*(outer.h[m+1]-outer.h[m])+(v-floor(v))*(outer.h[m+outer.n]-outer.h[m]);
      } else h[id]=y;
      pos.push(x,h[id],z);
      uv.push((x+.13*y)/(step*1.74),(z+.51*y)/(step*1.74));
      const moss=clamp(.46+.2*sin(x*.037+sin(z*.024)*1.9)+.18*sin(z*.075+x*.008)+.1*sin(z*.005-x*.012)+.32*(rnd()-.5));
      const shade=.79+.17*rnd()+.085*cos((x+z)*.021);
      const far=smooth((r-525)/1000);
      const rockiness=axial(x,z);
      const boulder=smooth((rockiness-.48)*1.55)*mix(1,.4,smooth((r-410)/520));
      colors.push(mix(mix(.85-.67*moss,.315-.22*moss,far),.93,boulder)*shade,
                  mix(mix(.65-.35*moss,.235-.09*moss,far),.30,boulder)*shade,
                  mix(mix(.32-.25*moss,.136-.08*moss,far),.17,boulder)*shade);
      if(j&&i&&max(abs(x-step*.5),abs(z-step*.5))>=inner) {
        const a=id-n-1;
        idx.push(a,a+n,a+1,a+1,a+n,id);
      }
    }
    const usePhoto=k===1||k===2;
    const uv1=[];
    if(usePhoto)for(let i=0;i<pos.length;i+=3){
      const x=pos[i]+5,z=pos[i+2]+24;
      const ex=(x*.258819-z*.965926)/.7697-11711363.6893;
      const ny=(-x*.965926-z*.258819)/.7697+4817472.2961;
      uv1.push(((.5+ex/40075016.6856)*65536-13614)/5,1-((.5-ny/40075016.6856)*65536-24887)/5);
      colors[i]=.33+.42*colors[i];colors[i+1]=.49+.36*colors[i+1];colors[i+2]=.39+.35*colors[i+2];
    }
    const mesh=createMesh('Front Range · '+step+' m grade',usePhoto?hills:step>16?distant:grass,pos,uv,idx,colors);
    if(usePhoto)mesh.geometry.setAttribute('uv1',new T.Float32BufferAttribute(uv1,2));
    if(step===96)mesh.receiveShadow=false;
    if(k>0) {
      const coarse=[];
      // Two-cell patches, split into a perimeter fan where a neighbouring
      // ring may still be at full definition.
      for(let j=0;j<n-1;j+=2)for(let i=0;i<n-1;i+=2){
        const a=j*n+i, x=(i+1)*step-R,z=(j+1)*step-R;
        const d=max(abs(x),abs(z));
        if(d<inner)continue;
        if((k===1&&d<277)||d<inner+step*1.9||d>R-1.9*step){
          const edge=[a,a+n,a+2*n,a+2*n+1,a+2*n+2,a+n+2,a+2,a+1];
          for(let q=0;q<8;q++)coarse.push(a+n+1,edge[q],edge[(q+1)%8]);
        }else coarse.push(a,a+2*n,a+2,a+2,a+2*n,a+2*n+2);
      }
      const full=mesh.geometry.index,low=new T.Uint16BufferAttribute(coarse,1);
      mesh.geometry.setIndex(low);
      frame((dt,time,camera,state)=>{
        const d=max(abs(camera.position.x),abs(camera.position.z));
        const required=(state.quality>=3||d>inner-122)&&d<R+330;
        const next=required?full:low;
        if(mesh.geometry.index!==next)mesh.geometry.setIndex(next);
      });
    }
  }

  // Batch ribbons by surface. Each strip has joined mitred edges and side faces.
  const batches=new Map();
  function batch(m) {
    if(!batches.has(m))batches.set(m,{pos:[],uv:[],idx:[]});
    return batches.get(m);
  }
  function face(m,p,q,r,t,repeat=2) {
    const {pos,uv,idx}=batch(m),n=pos.length/3;
    pos.push(...p,...q,...r,...t);
    const w=hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])/repeat;
    const d=hypot(t[0]-p[0],t[1]-p[1],t[2]-p[2])/repeat;
    uv.push(0,0,w,0,w,d,0,d);
    idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  function shift(p,y){return [p[0],p[1]+y,p[2]]}
  function apron(lot,poly=lot.poly,material=lot.material,offset=.005) {
    const {pos,uv,idx}=batch(material),n=pos.length/3;
    for(const [x,z] of poly){pos.push(x,lot.level(x,z)+offset,z);uv.push(x/3,z/3);}
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(poly.map(([x,z])=>new T.Vector2(x,z)),[]))
      idx.push(n+a,n+c,n+b);
    if(offset>.01)return;
    for(const {u,v,a,b,len} of lot.edges) {
      const count=ceil(sqrt(len)/8);
      for(let j=0;j<count;j++) {
        const p=lot.xyz([u+a*j/count,v+b*j/count]),q=lot.xyz([u+a*(j+1)/count,v+b*(j+1)/count]);
        face(stone,p,q,shift(q,-2.7),shift(p,-2.7));
      }
    }
  }
  lots.forEach(l=>apron(l));
  apron(us,[[220,80],[227,66],[244,78],[241,168],[222,170]],asphalt,.027);
  apron({level:()=>-47},[[168,-160],[186,-177],[218,-192],[235,-184],[222,-166],[209,-155],[197,-149],[174,-148]],asphalt,.02);
  const rails=[];
  for(const {name,pts,w,kind,rail} of paths) {
    const road=kind==='road',bridge=kind==='bridge',stairs=kind==='stairs';
    const m=road?asphalt:kind==='trail'?dirt:concrete;
    const rim=pts.map((p,i)=>{
      const a=pts[max(0,i-1)],b=pts[min(i+1,pts.length-1)];
      const u=atan2(p[0]-a[0],p[2]-a[2]),v=atan2(b[0]-p[0],b[2]-p[2]);
      const t=i===0?v:i===pts.length-1?u:atan2(sin(u)+sin(v),cos(u)+cos(v));
      const width=(w/2)/max(.75,i===0?1:cos(t-u));
      const delta=stairs?-.205:road?-.023:.015;
      return [-1,1].map(d=>[p[0]+d*cos(t)*width,p[1]+delta,p[2]-d*sin(t)*width]);
    });
    let run=0, pier=5;
    for(let i=1;i<pts.length;i++) {
      const p=pts[i-1],q=pts[i],len=between(p,q);
      const [a,b]=rim[i-1],[c,d]=rim[i];
      face(m,a,c,d,b);
      for(const [u,v] of [[a,c],[d,b]]) {
        const drop=bridge?.51:stairs?2:kind==='trail'?1.95:2.8;
        face(bridge?iron:stone,v,u,shift(u,-drop),shift(v,-drop));
      }
      if(road&&w>7.4) {
        const e=.053;
        face(stripe,shift(lerp(a,b,.495),e),shift(lerp(c,d,.495),e),shift(lerp(c,d,.505),e),shift(lerp(a,b,.505),e));
        for(const f of [.055,.945])
          face(white,shift(lerp(a,b,f-.006),e),shift(lerp(c,d,f-.006),e),shift(lerp(c,d,f+.006),e),shift(lerp(a,b,f+.006),e));
      }
      if(bridge) {
        face(iron,shift(b,-.51),shift(d,-.51),shift(c,-.51),shift(a,-.51));
        if(run+len>pier) {
          const [x,y,z]=lerp(p,q,(pier-run)/len),bottom=ground(x,z)-.8,h=y-.4-bottom;
          if(h>0){
            Y(x,bottom+h/2,z,.48,.24,h,iron,10);
            Y(x,bottom+.25,z,.79,.98,.9,stone,10);
            for(const edge of [a,b])L([x,y-min(2.2,h-.1),z],shift(edge,-.45),.11,iron);
          }
          pier+=13.8;
        }
      }
      if(rail && (pts!==top || q[0]<-38.5) && (!bridge||i<pts.length-2)
          && (pts!==northStairs||q[2]<-1.25) && (pts!==north||q[0]<-57||q[0]>-43)
          && (pts!==shortcut||i<pts.length-2)) {
        for(const [u,v] of [[a,c],[b,d]]) {
          const b0=stairs?.205:0;
          const n=max(1,ceil(between(u,v)/1.8));
          for(let j=0;j<n;j++){
            const t=lerp(u,v,j/n);
            L(shift(t,-.1),shift(t,1.09+b0),.033,iron,6);
          }
          for(const h of [.29,.62,.93,1.09])L(shift(u,h+b0),shift(v,h+b0),h>1?.043:.018,iron,6);
          block((u[0]+v[0])*.5,(u[2]+v[2])*.5,.085,between(u,v),min(u[1],v[1])-.4,max(u[1],v[1])+1.2,atan2(v[0]-u[0],v[2]-u[2]));
          if(bridge||stairs)rails.push([u,v,b0]);
        }
      }
      run+=len;
    }
  }
  // Closely spaced balusters streamed only near the elevated bridge and steps.
  for(let i=0;i<rails.length;i+=36) {
    const group=rails.slice(i,i+36),p=group[floor(group.length/2)][0];
    detail(...p,84,()=>{
      for(const [u,v,h] of group) {
        const n=ceil(between(u,v)/.155);
        for(let j=0;j<n;j++){
          const p=lerp(u,v,(j+.5)/n);
          L(shift(p,h+.05),shift(p,h+.91),.011,iron,5);
        }
      }
    });
  }
  for(const [m,{pos,uv,idx}] of batches){
    createMesh('Park infrastructure · '+(m.userData.kind||'traffic paint'),m,pos,uv,idx).castShadow=m===iron;
  }
  batches.clear();

  // Hogbacks and satellite formations. Control lines follow rock groups on the
  // Denver map, with cross-dip faces on the west and a steeper eastern scarp.
  const rp=[],ru=[],rc=[],ri=[];
  function outcrop(line,depth,rise,frequency=1) {
    const nodes=[];
    for(const [x,z,f] of line){
      const last=nodes.at(-1),n=last?ceil(hypot(x-last[0],z-last[1])/4):1;
      for(let j=1;j<=n;j++)nodes.push(last?lerp(last,[x,z,f],j/n):[x,z,f]);
    }
    const start=rp.length/3;
    const profile=[[-.44,-.28],[-.40,.21],[-.35,.56],[-.32,.88],[-.27,.97],[-.19,1.01],[-.11,.96],[-.03,.84],[.02,.77],[.07,.72],[.15,.61],[.24,.46],[.31,.33],[.41,.11],[.53,-.33]];
    const n=profile.length;
    for(let i=0;i<nodes.length;i++) {
      const [x,z,f]=nodes[i],fac=.38+.62*clamp(f);
      const lift=rise*f*(.91+.058*sin(x*.31)+.068*sin(x*frequency*.167+z*.09));
      for(let j=0;j<n;j++) {
        const [u,v]=profile[j],a=x+1.1*sin(i+j*.28)+.6*rnd(),b=z+depth*u*fac+sin(i*.37+j*.31)*1.1;
        const h=ground(a,b),clear=smooth((nearest(a,b).dist-2.6)/7.3);
        const notch=sin(a*.14+b*.085);
        const seam=clamp(.14-abs(notch))/.14;
        const y=h-4+clear*(4+lift*v-2.8*seam+rnd()*1.4-2.5*(j%5===1));
        const shade=(.6+.4*rnd())*(1-.44*seam)*(.77+.23*cos(j*3.8+i*.13));
        rp.push(a,y,b);
        ru.push(a*.083+b*.035,(y*.77-b*.66)*.102);
        rc.push(shade,shade*(.36+j*.008),shade*.226);
        if(i&&j) {
          const ix=start+i*n+j;
          ri.push(ix-n-1,ix-n,ix,ix-n-1,ix,ix-1);
        }
      }
    }
  }
  outcrop([[-197,-264,0],[-164,-250,.4],[-119,-222,.82],[-95,-221,.92],[-85,-219,.57],[-68,-218,.88],[-23,-214,1],[28,-205,.65],[89,-204,.04]],57,15);
  outcrop([[-196,-283,0],[-136,-272,.7],[-88,-274,.45],[-51,-254,1],[38,-250,.60],[94,-235,.2]],41,25);
  outcrop([[209,-70,.03],[245,-68,.43],[277,-51,.94],[326,-37,.92],[371,-32,.62],[410,-22,.88],[457,-24,.52],[474,-34,0]],89,41);
  outcrop([[258,8,0],[282,27,.7],[337,23,.93],[364,39,.8],[428,45,.42],[455,24,.08]],42,29);
  outcrop([[300,-168,0],[328,-171,.76],[374,-165,.91],[403,-171,.69],[475,-184,.11]],40,23);
  outcrop([[-308,-65,0],[-281,-89,.69],[-259,-88,.67],[-221,-84,.86],[-191,-92,.54],[-165,-115,.02]],52,17);
  outcrop([[-654,-87,0],[-617,-88,.62],[-555,-58,.85],[-472,-35,.04]],65,19);
  outcrop([[522,-55,0],[620,-54,.63],[670,-69,.86],[718,-67,.44],[789,-56,.04]],60,30);
  outcrop([[179,119,0],[167,103,.35],[148,92,.73],[134,74,.84],[126,56,.66],[119,34,.03]],32,24);
  outcrop([[-138,-63,.01],[-102,-76,.52],[-59,-73,.67],[-25,-80,.62],[12,-80,.47],[52,-92,.49],[82,-111,0]],36,13);
  outcrop([[-159,-195,0],[-139,-195,.32],[-121,-186,.66],[-87,-178,.72],[-66,-174,.95],[-46,-170,.76],[-16,-168,.52],[7,-168,.21],[56,-155,0]],37,18);
  outcrop([[-200,-251,0],[-161,-234,.51],[-124,-215,.8],[-93,-214,.88],[-67,-209,.76],[-28,-211,1],[2,-205,.83],[45,-202,.6],[81,-195,.14]],55,16);
  const fins=mat(0xdcb8a7,'sandstone',{vertexColors:true,side:T.DoubleSide});
  createMesh('Seven Ladders · Nine Parks · Picnic · Frog · Lizard Head',fins,rp,ru,ri,rc).castShadow=true;

  // Rock Ridge Tunnel on W. Alameda. Cross-sections around a 26 by 20 ft passage.
  const tunnel=alameda.find(p=>p[0]<-398),ti=alameda.indexOf(tunnel);
  const axis=atan2(alameda[ti+1][0]-tunnel[0],alameda[ti+1][2]-tunnel[2]);
  const tPoint=(x,h,z)=>[tunnel[0]+x*cos(axis)+z*sin(axis),tunnel[1]+h-z*.08,tunnel[2]+z*cos(axis)-x*sin(axis)];
  {
    const outline=[[-4.13,-2],[-4.13,3.1],[-3.9,4.1],[-3.1,5.2],[-1.5,5.93],[0,6.11],[1.5,6.03],[3,5.46],[3.85,4.15],[4.18,2.8],[4.18,-2]];
    const pos=[],uv=[],idx=[],colors=[];
    const add=(a,b,c,d,dim)=>{
      let i=pos.length/3;
      pos.push(...a,...b,...c,...d);
      uv.push(0,0,1,0,1,2,0,2);
      idx.push(i,i+1,i+2,i,i+2,i+3);
      for(let k=0;k<4;k++)colors.push(dim,.38*dim,.22*dim);
    };
    const rows=[];
    for(let sign of [-1,1]){
      let previous=null;
      for(const r of [1,1.4,2.35,3.5]) {
        const points=outline.map(([x,y])=>tPoint(x*r+(.5-rnd())*(r-1),y<0?-5:y*r*(1+(.5-rnd())*(r-1)*.13),sign*(11.4-r*2.2+.4*rnd())));
        if(previous)for(let i=1;i<points.length;i++)add(points[i-1],points[i],previous[i],previous[i-1],.8+.2*rnd());
        if(r===1||r===3.5)rows.push(points);
        previous=points;
      }
    }
    for(let j=0;j<2;j++)for(let i=1;i<outline.length;i++)add(rows[j][i-1],rows[j][i],rows[j+2][i],rows[j+2][i-1],j?.91:.39);
    createMesh('Rock Ridge Tunnel · W. Alameda Parkway',fins,pos,uv,idx,colors).castShadow=true;
    for(const side of [-1,1]) {
      let [x,y,z]=tPoint(side*4.4,0,0);
      block(x,z,.86,18.3,y-2,y+5,axis);
    }
    point('Rock Ridge Tunnel',...alameda[ti-2],...alameda[ti+1].map((a,i)=>i===1?a+1.8:a),'A road cut through Lizard Head Rock leads to Upper North and Top Circle. Distinct from the signature tunnel under the amphitheatre.');
  }

  denver(C);

  // Keep traffic on the graded road splines. Parked cars are hidden with the
  // population disabled, even if a parking district has already streamed in.
  const palette=[0xd4d4d1,0x333c47,0x8c4134,0xa5abad,0x31465c,0xc5aa7c,0x4f5649];
  const tires=mat(0x232326),mirror=mat(0xc9d3d5,'iron'),rear=mat(0x94291c);
  function vehicle(x,y,z,a,color,suv=0){
    const paint=mat(color);
    const f=(u,k,v,m,w,h,d)=>{
      B(x+u*cos(a)+v*sin(a),y+k,z-u*sin(a)+v*cos(a),w,h,d,m,a);
    };
    f(0,.66,0,paint,1.78,.66,4.24+suv*.27);
    f(0,1.18+suv*.09,-.18,glass,1.64,.57+suv*.14,2.62+suv*.59);
    f(0,1.50+suv*.15,-.26,paint,1.61,.095,2.39+suv*.57);
    f(0,1.13,0,paint,1.66,.68,.106);
    f(0,.59,2.13,black,.94,.255,.064);
    for(let side of [-1,1]) {
      f(side*.62,.76,2.13+suv*.14,mirror,.5,.169,.043);
      f(side*.64,.71,-2.13-suv*.14,rear,.42,.17,.05);
      for(let offset of [-1.34,1.34]) {
        const corner=u=>[x+u*cos(a)+offset*sin(a),y+.36,z-u*sin(a)+offset*cos(a)];
        L(corner(.69*side),corner(.932*side),.341,tires,9);
        L(corner(.932*side),corner(.945*side),.19,mirror,7);
      }
    }
  }
  function drive(points,speed,index) {
    const g=new T.Group();
    C.group(g,()=>vehicle(0,0,0,0,palette[index],index%2));
    const ab=[0];
    for(let i=1;i<points.length;i++)ab.push(ab[i-1]+between(points[i-1],points[i]));
    frame((dt,t,camera,state)=>{
      const s=state.people===6?-1:1;
      let d=(t*speed*s+ab.at(-1)*(.25+.19*index))%ab.at(-1);
      if(d<0)d+=ab.at(-1);
      let i=1;while(i<ab.length-1&&ab[i]<d)i++;
      const a=points[i-1],b=points[i],p=lerp(a,b,clamp((d-ab[i-1])/(ab[i]-ab[i-1])));
      const yaw=atan2(b[0]-a[0],b[2]-a[2])+(s<0?PI:0);
      g.visible=!!state.people&&hypot(camera.position.x-p[0],camera.position.z-p[2])<650;
      g.position.set(p[0]-1.63*cos(yaw),p[1]+.02,p[2]+1.63*sin(yaw));
      g.rotation.set(-atan2((b[1]-a[1])*s,between(a,b)),yaw,0,'YXZ');
    });
  }
  drive(ship,7,0);drive(alameda,7.8,1);drive(parkRd,8.3,2);drive(trade,6.7,3);
  const parked=new T.Group();parked.name='Parked vehicles';
  frame((dt,t,camera,state)=>{parked.visible=!!state.people});
  function marker(text,x,y,z,a=0,w=3.55) {
    B(x,y+1.54,z,w,.68,.078,wood,a);
    detail(x,y,z,225,()=>sign(text,x+.045*sin(a),y+1.54,z+.045*cos(a),w-.09,.59,a,'#623623','#fff2cf'));
    for(const d of [-1,1]){
      const u=x+d*w*.34*cos(a),v=z-d*w*.34*sin(a);
      B(u,y+.62,v,.125,1.68,.126,steel,a);
    }
  }
  function lampPost(x,y,z,h=6) {
    Y(x,y+h/2,z,.054,.105,h,steel,7);
    Y(x,y+.16,z,.19,.24,.36,concrete,7);
    B(x,y+h,z,.71,.14,.37,steel);
    B(x,y+h-.089,z,.64,.049,.3,lamp);
  }
  function poleBarrier(p,q,side=1) {
    const n=max(1,ceil(between(p,q)/3.2)),v=atan2(q[0]-p[0],q[2]-p[2]);
    for(let i=0;i<=n;i++) {
      const [x,y,z]=lerp(p,q,i/n);
      B(x,y+.21,z,.16,1.07,.16,wood,v);
    }
    for(const h of [.3,.59])L(shift(p,h),shift(q,h),.067,wood,5);
  }
  function fillLot(lot){
    const {xyz,spot,aim,level,bounds,id}=lot;
    const [x0,z0,x1,z1]=bounds;
    const yaw=atan2(spot[0]-aim[0],spot[1]-aim[1]);
    const [xt,yt,zt]=xyz(spot);
    const px=xt+3.1*cos(yaw)-5.4*sin(yaw),pz=zt-3.1*sin(yaw)-5.4*cos(yaw);
    marker(lot.name.toUpperCase(),px,level(px,pz),pz,yaw);
    const stalls=[],lights=[];
    for(const [i,e] of lot.edges.entries()) {
      if(e.len<17**2||i%3===2)continue;
      const mid=[e.u+e.a*.5,e.v+e.b*.5];
      if(nearest(...mid).dist<5)continue;
      lights.push(xyz(mid));
      if(id!==77&&i%2) {
        const a=xyz([e.u+e.a*.13,e.v+e.b*.13]),b=xyz([e.u+e.a*.87,e.v+e.b*.87]);
        poleBarrier(a,b);
      }
    }
    lights.slice(0,4).forEach(p=>lampPost(...p));
    if(lot===tc) {
      for(let i=0;i<31;i++) {
        const a=2*PI*i/31,x=-148+17.7*sin(a),z=159+17.7*cos(a);
        if(nearest(x,z).dist>2)stalls.push([x,z,a]);
      }
    }else{
      const ang=lot===un?-.73:lot===ln?.4:lot===us?-.25:.125;
      const cx=(x0+x1)*.5,cz=(z0+z1)*.5;
      for(let i=-65;i<=65;i++)for(let j=-9;j<=9;j++) {
        const x=cx+i*3*cos(ang)+j*17*sin(ang),z=cz-i*3*sin(ang)+j*17*cos(ang);
        if(lotDistance(x,z,lot)>-5||nearest(x,z).dist<4.4||hypot(x-xt,z-zt)<8)continue;
        stalls.push([x,z,ang]);
      }
    }
    const cars=[];
    const south=!!edgesSouth[id];
    const n=Math.max(1,Math.floor(stalls.length/(south?58:17)));
    // Pale parallel wheel tracks on gravel, keeping both road entries open.
    if(south){
      const tracks=mat(0xf1c5a3,'gravel');
      for(const [x,z,a] of stalls){
        if(lot===us&&x<244)continue;
        for(const d of [-.76,.76]){
          const u=x+d*cos(a),v=z-d*sin(a),slope=level(u+sin(a),v+cos(a))-level(u,v);
          B(u,level(u,v)+.032,v,.29,.02,4.9,tracks,a,-atan2(slope,1))
        }
      }
    }
    for(let i=0;i<stalls.length;i+=n) {
      const j=Math.min(stalls.length-1,i+Math.floor(n*(.5+.49*sin(3.84*i))));
      const [x,z,a]=stalls[j];
      cars.push([x,level(x,z),z,a+(i%2?PI:0),palette[(i+1)%palette.length],i%2]);
    }
    C.group(parked,()=>{
      detail(...xyz([(x0+x1)*.5,(z0+z1)*.5]),south?810:320,()=>cars.forEach(c=>vehicle(...c)));
    });
    const signs=stalls.slice().sort(([x,z],[a,b])=>hypot(x-xt,z-zt)-hypot(a-xt,b-zt)).slice(0,3);
    for(const [x,z,a] of signs) {
      const u=x+2.45*sin(a),v=z+2.45*cos(a),y=level(u,v);
      Y(u,y+.97,v,.028,.036,1.95,steel,6);
      B(u,y+1.71,v,.35,.45,.047,blue,a);
      detail(u,y,v,70,()=>sign('♿',u-.026*sin(a),y+1.71,v-.026*cos(a),.34,.425,a+PI,'#2259a9'));
    }
    detail(...xyz([(x0+x1)*.5,(z0+z1)*.5]),248,()=>{
      for(const [x,z,a] of stalls) {
        if(lot===tc||lot===un||lot===us&&x<241) {
          const u=x+1.48*cos(a),v=z-1.48*sin(a);
          const slope=(level(u+sin(a),v+cos(a))-level(u,v));
          B(u,level(u,v)+.054,v,.087,.014,5.28,white,a,-atan2(slope,1));
          if(lot!==tc)B(x+2.25*sin(a),level(x,z)+slope*2.25+.10,z+2.25*cos(a),1.82,.15,.21,concrete,a);
        }
      }
    });
  }
  lots.forEach(fillLot);
  for(const p of [ramp,north,top]){
    for(let i=4;i<p.length-3;i+=9) {
      const [x,y,z]=p[i],q=p[i+1],u=atan2(q[0]-x,q[2]-z),w=p===top?3.3:p===ramp?1.9:1.62;
      lampPost(x+w*cos(u),y,z-w*sin(u),p===ramp?2.32:3.5);
    }
  }
  marker('SOUTH RAMP    ↗',229,us.level(229,87),87,PI*.28);
  marker('←    NORTH WALK',-188,un.level(-188,67),67,-PI*.4);
  marker('TOP PLAZA    →',-131,38.8,149,-PI*.39);
  marker('←    TRADING POST',313,ls1.level(313,-270),-270,1.4);
  marker('←    LOWER SOUTH  1',434,ls2.level(434,-373),-373,1.93);
  marker('TRADING POST    ↗',180,-47,-151,-PI*.46);
  marker('TRADING POST    →',202,-47,-165,-.74);
  marker('LOWER SOUTH  1',348,ls1.level(348,-305),-305,-2.77);
  marker('LOWER SOUTH  2',429,ls2.level(429,-385),-385,-1.32);
  marker('UPPER SOUTH',242,us.level(242,88),88,2.88);
  // Small paved forecourt independent of the seven main event lots.
  for(let i=0;i<12;i++){
    const x=184+i*3.02,z=-163-i*1.49;
    B(x,-46.97,z,.106,.025,5.25,white,.46);
    if(i<11)B(x+2.46,-46.91,z+1.49,1.89,.16,.23,concrete,.46)
  }
  marker('WILL CALL    →',180,approach(180,-184),-184,PI*.11);

  // Small sandstone ticket buildings at the road fork.
  const booth=parkRd.reduce((v,p)=>hypot(p[0]+110,p[2]+673)<hypot(v[0]+110,v[2]+673)?p:v);
  const [bx,by,bz]=booth;
  for(let j=0;j<3;j++) {
    const x=bx+j*5,z=bz+14+j*4,h=ground(x,z);
    B(x,h+1.2,z,3.35,3.5,3.14,stone,.75);
    B(x,h+3.1,z,3.97,.39,3.8,concrete,.75);
    B(x-1.11,h+1.65,z-1.18,2.13,1.14,.12,glass,.75);
    block(x,z,3.35,3.14,h-.6,h+3,.75);
  }
  marker('BOX OFFICE   /   WILL CALL',bx+4,by,bz+10,-2.36,4.83);
  point('Box Office',bx,by,bz,bx+5,by+1.7,bz+18,'A cluster of ticket windows below the amphitheatre near the eastern road fork.');
  // Vegetation in loose patches on the sheltered flanks; no trees on the plane
  // of a deck. Small crowns use three crossed cutouts instead of full tree meshes.
  const scrub=mat(0x817148),pine=mat(0x405032);
  function plantable(x,z,r=2.7) {
    if(abs(x)<124&&z>-28&&z<130)return false;
    if(sdist(x,z,165,-172,248,-105)<1||nearest(x,z).dist<r)return false;
    for(const lot of lots)if(lotDistance(x,z,lot)<r)return false;
    return true;
  }
  function grove(x,z,r,count){
    for(let i=0;i<count;i++){
      const a=rnd()*PI*2,d=r*sqrt(rnd()),u=x+d*sin(a),v=z+d*cos(a);
      if(!plantable(u,v)||axial(u,v)>.6)continue;
      const h=ground(u,v);
      const size=1.04+6.9*rnd()**1.6;
      C.tree(u,h-.47,v,size);
    }
  }
  for(const [x,z,r,n] of [[134,-75,81,195],[-139,-107,94,225],[-36,-88,64,200],[76,-79,54,110],
    [180,47,58,112],[-200,51,53,86],[67,150,63,71],[-143,150,83,108],[-321,-48,105,108],
    [252,-166,114,141],[-40,-279,108,325],[226,-245,69,125],[271,108,79,95]])grove(x,z,r,n);
  const plants=new T.Group();
  C.group(plants,()=>{
    for(let i=0;i<2150;i++){
      const x=720*rnd()-360,z=139+rnd()*565;
      const stand=sin(x*.061+sin(z*.017))*cos(z*.026+x*.012)+.44*sin((x-z)*.016);
      if(stand<.08||!plantable(x,z,3.5))continue;
      C.tree(x,ground(x,z)-.5,z,3.7+rnd()*4.4);
    }
    for(let i=0;i<4550;i++){
      const x=rnd()*2300-1130,z=rnd()*1900-1400;
      if(i%3===0&&sin(x*.05+z*.027)<0||!plantable(x,z,3.2)||axial(x,z)>.55)continue;
      C.tree(x,ground(x,z)-.45,z,1.65+1.34*rnd());
    }
  });
  frame((dt,t,cam,state)=>{plants.visible=state.quality>0});
  const boulderGeo=new T.DodecahedronGeometry(1,0),ob=new T.Object3D(),stones=[];
  for(let i=0;i<1280;i++) {
    const x=rnd()*620-310,z=rnd()*465-281;
    if(!plantable(x,z,1.45))continue;
    const size=.22+rnd()**3*1.92;
    ob.position.set(x,ground(x,z)-size*.14,z);
    ob.scale.set(size,size*(.7+rnd()*.52),size*(.6+rnd()));
    ob.rotation.set(.47+rnd()*.17,rnd()*.71,.23+rnd()*.13);
    ob.updateMatrix();
    stones.push(ob.matrix.clone());
  }
  const boulders=new T.InstancedMesh(boulderGeo,sandstone,stones.length);
  stones.forEach((m,i)=>{boulders.setMatrixAt(i,m);boulders.setColorAt(i,new T.Color().setScalar(.51+.52*rnd()))});
  boulders.receiveShadow=true;scene.add(boulders);
  frame((dt,t,cam,state)=>{boulders.count=state.quality===0?112:state.quality===1?min(stones.length,387):stones.length});
  for(const [x,z] of [[-185,61],[214,74],[-121,155],[163,-108]]) {
    const grasses=[];
    for(let i=0;i<450;i++){
      const a=x+rnd()*52-26,b=z+rnd()*52-26;
      if(plantable(a,b,.51))grasses.push([a,ground(a,b),b,sin(a+b),.13+rnd()*.46]);
    }
    detail(x,ground(x,z),z,64,()=>{
      for(const [a,h,b,tilt,sz] of grasses){
        for(const u of [-1,0,1])L([a,h-.04,b],[a+u*sz*.64,h+sz-.05*abs(u),b+sz*tilt*.4],.014,u?scrub:pine,3);
      }
    });
  }
}
