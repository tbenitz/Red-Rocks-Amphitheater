// Red Rocks | public buildings. Distances in metres in the shared bowl frame.
// Survey references, assumptions and intentional simplifications are in plaza.md.
export function plaza(C) {
  const {T,box:B,cyl:Y,beam:L,mat:M}=C, p=Math.PI, {sin,cos,abs,hypot}=Math;
  const U=30.48,F=25.68, A=-47, tau=p*2;
  const tan=M(0xc19a82,'concrete'), sandstone=M(0xba7356,'stone'), trim=M(0xa56850,'concrete'),
    rock=M(0xb15f40,'sandstone'), iron=M(0x343235,'iron'), white=M(0xf3eee2), bronze=M(0xb58951,'iron'),
    glass=M(0xa7d1d4,'',{transparent:true,opacity:.15,roughness:.15,depthWrite:false}),
    oak=M(0xbc7640,'wood'), dark=M(0x59392b,'wood'), copper=M(0xb57342,'iron'), coal=M(0x221c1a), paper=M(0xe8dcc5,'concrete'),
    tile=M(0xffecdb,'tile'), steel=M(0xa8a7a3,'iron'), green=M(0x344734), leather=M(0xa85d30),
    warm=new T.MeshStandardMaterial({color:0xffe2b1,emissive:0xffe3bb,emissiveIntensity:2}),
    shine=new T.MeshStandardMaterial({color:0xd4e2df,metalness:.65,roughness:.13,emissive:0x26393d});
  let seed=617;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const within=(v,a,b)=>v>=a&&v<=b, clamp=t=>Math.max(0,Math.min(1,t));
  // Fit the existing floor plan to the long and short roof axes in the 2020 scan.
  const ca=Math.cos(.68),sa=Math.sin(.68);
  const post=(x,z)=>[218+ca*(x-193)-sa*(z+117),-137+sa*(x-193)+ca*(z+117)];
  const local=(x,z)=>[193+ca*(x-218)+sa*(z+137),-117-sa*(x-218)+ca*(z+137)];
  C.postPosition=post;
  let placingPost=false;
  function hit(x,z,w,d,lo,hi,a=0){
    if(placingPost)C.block(...post(x,z),w,d,lo,hi,a-.68);
    else C.block(x,z,w,d,lo,hi,a);
  }
  const wall=(x,y,z,w,h,d,m=sandstone,a=0)=>{B(x,y+h/2,z,w,h,d,m,a);hit(x,z,w,d,y,y+h,a)};
  const slab=(x,y,z,w,d,m=tan,h=.22)=>B(x,y-h/2,z,w,h,d,m);
  const fence=(x,y,z,u,v,m=iron)=>{
    const n=Math.ceil(hypot(x-u,z-v)/1.65);
    for(let i=0;i<=n;i++) Y(x+(u-x)*i/n,y+.51,z+(v-z)*i/n,.035,.045,1.02,m);
    for(let h of [.25,.69,1.04])L([x,y+h,z],[u,y+h,v],.026,m);
    hit((x+u)/2,(z+v)/2,hypot(x-u,z-v),.08,y,y+1.03,-Math.atan2(v-z,u-x));
  };
  // Shared lettering atlas. Each district packs its own vertex buffer, so a whole
  // exhibition can be culled as a single draw regardless of the number of labels.
  const sheet=document.createElement('canvas');sheet.width=sheet.height=2048;
  const ctx=sheet.getContext('2d'), atlas=new T.CanvasTexture(sheet);
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  const ink=new T.MeshBasicMaterial({map:atlas,side:T.FrontSide}), labels=new Map();
  let ax=3,ay=3,ah=0,pos=[],uv=[],group;
  function art(key,w,h,draw) {
    if(labels.has(key))return labels.get(key);
    if(ax+w>2045){ax=3;ay+=ah+6;ah=0}
    if(ay+h>2045) throw new Error('Plaza lettering exceeds atlas');
    ctx.save();ctx.translate(ax,ay);ctx.beginPath();ctx.rect(-2,-2,w+4,h+4);ctx.clip();
    draw(ctx,w,h);ctx.restore();
    const tile=[ax/2048,1-(ay+h)/2048,w/2048,h/2048];labels.set(key,tile);ax+=w+6;ah=Math.max(ah,h);return tile;
  }
  function panel([u,v,r,s],x,y,z,w,h,a=0,portion=0,part=1) {
    for(let [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
      pos.push(x+(i-.5)*w*cos(a),y+(j-.5)*h,z-(i-.5)*w*sin(a));uv.push(u+(portion+i*part)*r,v+j*s);
    }
  }
  function sign(t,x,y,z,w,h,a=0,bg='#332621',fg='#fff2d6'){
    let H=w/h<4?64:38,W=Math.max(100,Math.min(410,Math.round(w/h*H)));
    const tag=art(t+bg+fg,W,H,(c,w,h)=>{
      c.fillStyle=bg;c.fillRect(-2,-2,w+4,h+4);c.fillStyle=fg;c.font='bold '+Math.floor(h*.6)+'px Arial';
      c.textAlign='center';c.textBaseline='middle';c.fillText(t,w*.5,h*.52,w*.92)
    });
    panel(tag,x,y,z,w,h,a)
  }
  // Soft occlusion immediately under feet, cabinets and benches. One shared
  // texture and one instanced floor draw per building, including at night.
  const blur=document.createElement('canvas');blur.width=blur.height=96;
  const paint=blur.getContext('2d'),gradient=paint.createRadialGradient(48,48,0,48,48,48);
  gradient.addColorStop(0,'rgba(23,12,6,.46)');gradient.addColorStop(.56,'rgba(24,13,8,.31)');gradient.addColorStop(1,'rgba(16,8,3,0)');
  paint.fillStyle=gradient;paint.fillRect(0,0,96,96);
  const shades=[],shadowInk=new T.MeshBasicMaterial({map:new T.CanvasTexture(blur),transparent:true,depthWrite:false}), groundPlane=new T.PlaneGeometry();
  const shade=(...data)=>shades.push(data);
  function district(name,x,y,z,r,build) {
    group=new T.Group();group.name=name;C.scene.add(group);C.group(group,build);
    if(pos.length) {
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      group.add(new T.Mesh(g,ink));pos=[];uv=[];
    }
    if(shades.length){
      const mesh=new T.InstancedMesh(groundPlane,shadowInk,shades.length),matrix=new T.Matrix4();
      shades.forEach(([x,y,z,w,d],i)=>{
        matrix.makeRotationX(-p/2).scale(new T.Vector3(w,d,1)).setPosition(x,y+.028,z);
        mesh.setMatrixAt(i,matrix)
      });
      group.add(mesh);shades.length=0;
    }
    const node=group;
    C.frame((dt,t,cam)=>{let q=cam.position;node.visible=(x-q.x)**2+(y-q.y)**2+(z-q.z)**2<r*r});
  }
  function boulder(x,y,z,w,h,d){
    const geo=new T.IcosahedronGeometry(1,2),v=geo.attributes.position;
    for(let i=0;i<v.count;i++){
      let a=v.getX(i),b=v.getY(i),c=v.getZ(i),f=1+.05*sin(16*b+6*c)+.08*sin(7*a+4*b+3*c);
      v.setXYZ(i,w*(a*f+.23*b),h*(b*f+.12*c),d*c*f);
    }
    geo.computeVertexNormals();const obj=new T.Mesh(geo,rock);obj.position.set(x,y,z);obj.castShadow=obj.receiveShadow=true;group.add(obj);
    shade(x,y,z,w*2.85,d*2.85);hit(x,z,w*1.65,d*1.65,y,y+h);
  }
  function light(x,y,z,h=1.1){
    Y(x,y-h*.5,z,.012,.012,h,iron);Y(x,y-h,z,.07,.22,.18,iron);Y(x,y-h-.095,z,.16,.16,.025,warm);
  }
  function bench(x,y,z){
    for(let i=0;i<5;i++)B(x,y+.49,z+(i-2)*.095,2.12,.045,.085,oak);
    for(let k of [-1,1])B(x+k*.76,y+.225,z,.1,.45,.44,iron);
    if(placingPost){const [u,v]=post(x,z);C.sit(u,y,v,-.68)}else C.sit(x,y,z,0);hit(x,z+.24,2.1,.064,y,y+.48);shade(x,y,z,3.54,1.02);
  }
  function planter(x,y,z,size=3){
    shade(x,y,z,size*1.59,2.81);wall(x,y,z,size,.64,1.65);B(x,y+.63,z,size-.18,.06,1.45,dark);
    for(let i=0;i<22;i++) {
      const dx=x+(rnd()-.5)*(size-.28),dz=z+(rnd()-.5)*1.32;
      for(let k=-1;k<=1;k++)B(dx+k*.09,y+.77+rnd()*.15,dz,.065,.2+rnd()*.42,.04,k?green:bronze,rnd()*p,0,-k*.45);
    }
  }
  function table(x,y,z,patio=false){
    const surface=patio?iron:oak;
    B(x,y+.765,z,1.32,.065,.84,surface);Y(x,y+.38,z,.065,.09,.74,iron);Y(x,y+.034,z,.31,.31,.06,iron);
    shade(x,y,z,2.43,2.61);hit(x,z,1.38,.88,y,y+.80);
    for(let k of [-1,1])for(let j of [-1,1]){
      const X=x+k*.35,Z=z+j*.71;
      B(X,y+.46,Z,.43,.065,.4,patio?steel:green);
      B(X,y+.78,Z+j*.19,.44,.24,.035,surface);
      for(let dx of [-.17,.17]) {
        B(X+dx,y+.425,Z+j*.19,.032,.85,.032,surface);
        B(X+dx,y+.22,Z-j*.16,.032,.44,.032,surface);
      }
      shade(X,y,Z,.9,.88);C.sit(X,y,Z,j===1?0:p);
      if(!patio){
        Y(X,y+.81,z+j*.211,.137,.131,.023,white,18);
        B(X,y+.843,z+j*.211,.192,.035,.074,paper,.2);
        B(X-.165,y+.811,z+j*.211,.014,.013,.196,steel);
        Y(X+.18,y+.87,z+j*.17,.04,.035,.14,shine);
      }
    }
    if(patio){
      Y(x,y+1.24,z,.026,.026,2.48,steel);Y(x,y+2.52,z,.04,1.15,.43,trim,8);
    }else Y(x,y+.885,z,.05,.06,.17,bronze);
  }
  function trash(x,y,z) {
    for(let i=0;i<2;i++) {
      shade(x+i*.67,y,z,1.1,1.09);const m=i?green:iron;Y(x+i*.67,y+.48,z,.295,.29,.96,m,16);Y(x+i*.67,y+.97,z,.25,.32,.12,steel,16);Y(x+i*.67,y+1.04,z,.19,.19,.03,coal,16);
      sign(i?'RECYCLE':'WASTE',x+i*.67,y+.75,z-.3,.4,.135,p)
    }
  }
  // Compact public washrooms. Dimensions and fixture layouts interpreted,
  // including a wide end cubicle and a low basin.
  function washroom(x,y,z,w=8,d=5) {
    const h=3.25,N=z-d/2,S=z+d/2,X=x-w/2,R=x+w/2;
    wall(x,y,N,w,h,.22);for(let side of [X,R])wall(side,y,z,.22,h,d);
    for(let k of [-1,1])wall(x+k*(w+1.8)/4,y,S,(w-1.8)/2,h,.21);
    B(x,y+2.83,S,2,.84,.22,sandstone);sign('RESTROOMS   ♿',x,y+2.8,S+.121,2.68,.46);
    B(x,y+3.31,z,w+.35,.15,d+.32,trim);slab(x,y+.015,z,w-.22,d-.18,tile,.025);
    B(x,y+1.42,N+.13,w-.25,2.82,.045,tile);
    // Staggered porcelain courses and joints at floor level.
    for(let xg=X+.31;xg<R-.12;xg+=.37) {
      B(xg,y+.017,z,.009,.006,d-.22,trim);
      B(xg,y+1.42,N+.155,.007,2.81,.005,steel)
    }
    for(let zg=N+.24;zg<S-.12;zg+=.37)B(x,y+.017,zg,w-.25,.006,.009,trim);
    for(let j=1;j<=15;j++)B(x,y+.177*j,N+.156,w-.26,.009,.004,steel);
    B(x,y+2.74,N+.159,w-.26,.124,.018,leather);
    B(x,y+2.85,N+.16,w-.26,.041,.018,copper);
    B(R-.178,y+2.25,z+.38,.071,.08,d-1.07,warm);
    for(let j=0;j<6;j++)B(x-.084+j*.032,y+.042,z,.016,.008,.173,iron);
    for(let side of [-1,1]) {
      B(x+side*.937,y+1.23,S,.096,2.46,.29,iron);
      B(x+side*.924,y+1.22,S-.67,.083,2.41,1.18,dark);
      L([x+side*.851,y+.82,S-.91],[x+side*.851,y+1.4,S-.91],.018,steel);
      B(x+side*.846,y+1.84,S-1.12,.048,.115,.07,steel)
    }
    for(let k of [-1,1])B(x+k*w*.22,y+3.205,z,1.7,.055,.19,warm);
    const n=w<6.5?2:3;
    let xx=X+.16;
    for(let i=0;i<n;i++){
      const ww=i===0?1.68:1.04,cx=xx+ww*.5,Z=N+.62;
      wall(xx+ww,y+.13,Z+.36,.05,1.86,1.68,iron);
      // Part-open doors let the wide cubicle be walked into.
      B(xx+ww-.11,y+1.065,Z+.64,.05,1.86,.79,steel,-.2);
      B(xx+ww-.219,y+1.12,Z+.94,.056,.157,.12,shine);
      Y(xx+ww,y+.085,Z+1.16,.027,.027,.17,steel);
      B(xx+.14,y+.81,Z+.17,.186,.133,.235,white);
      Y(cx,y+.265,Z,.235,.16,.43,white);Y(cx,y+.47,Z,.245,.225,.055,paper);
      B(cx,y+.63,Z-.26,.47,.47,.21,white);B(cx,y+.89,Z-.25,.49,.055,.22,white);
      if(i===0)L([xx+.16,y+.91,Z-.12],[xx+.16,y+.91,Z+.96],.023,steel);
      xx+=ww;
    }
    const rz=z+.38;
    wall(R-.46,y+.67,rz,.64,.2,d-.94,paper);B(R-.16,y+1.65,rz,.055,1.07,d-.99,shine);
    for(let k of [-.56,.56]){
      Y(R-.51,y+.879,rz+k,.2,.18,.056,white,14);Y(R-.51,y+.91,rz+k,.12,.12,.005,steel,14);
      Y(R-.27,y+.99,rz+k,.026,.026,.24,steel);B(R-.363,y+1.095,rz+k,.19,.035,.038,steel);
    }
    B(R-.26,y+1.24,rz,.19,.29,.16,white);
    B(R-.366,y+1.21,rz,.034,.076,.097,coal);
    for(let i of [-1,1])B(R-.17,y+1.65,rz+i*(d-1)/2,.076,1.14,.042,steel);
    B(X+.21,y+1.23,z+.83,.19,.47,.33,shine);
    B(x,y+.032,z,.21,.015,.21,steel);
    if(w>6.4)for(let i=0;i<2;i++) {
      const xx=R-1.08-.68*i;B(xx,y+.82,N+.26,.41,.74,.23,white);Y(xx,y+.51,N+.41,.22,.17,.29,white)
    }
  }
  function counter(x,y,z,w,name,menu,type=0,back=false) {
    const s=back?-1:1,a=back?p:0,m=[trim,green,bronze,iron][type%4];
    shade(x,y,z,w*1.55,5.2);wall(x,y,z+s*.99,w,1.03,.65,dark);B(x,y+1.05,z+s*.99,w+.12,.095,.76,steel);
    for(let i=-w/2+.08;i<w/2;i+=.17)B(x+i,y+.52,z+s*1.326,.14,.96,.036,oak);
    for(let k of [-1,1]){
      for(let j of [-1,1])B(x+k*(w/2-.08),y+1.48,z+j*1.12,.074,2.94,.074,iron);
      B(x+k*.26*w,y+1.24,z+s*.99,.29,.25,.07,coal,0,-s*.19);
      B(x+k*.26*w,y+1.235,z+s*1.04,.24,.18,.02,shine,0,-s*.19)
    }
    if(type!==4){
      B(x,y+2.94,z,w+.51,.115,3.24,m,0,s*.08);
      B(x,y+2.78,z+s*1.58,w+.49,.32,.082,m);
    }
    B(x,y+2.49,z+s*1.15,w-.34,.48,.075,coal);
    sign(name,x,y+2.49,z+s*1.2,w-.39,.445,a);
    sign(menu,x,y+2.04,z+s*.03,w*.59,.32,a,'#272424','#e6c389');
    B(x,y+.55,z-s*.97,w,1.1,.66,iron);B(x-w*.35,y+1.21,z-s*.92,.81,1.92,.74,coal);
    B(x-w*.35,y+1.25,z-s*.535,.71,1.65,.05,shine);
    for(let i=0;i<4;i++){
      B(x-w*.35,y+.6+i*.34,z-s*.49,.68,.035,.08,steel);
      for(let j=0;j<4;j++)Y(x-w*.35+(j-1.5)*.133,y+.73+i*.34,z-s*.47,.05,.05,.22,[bronze,trim,green,white][(i+type)%4],6)
    }
    for(let i=0;i<4;i++){
      Y(x+i*.117,y+1.27,z+s*.97,.052,.038,.33,white);
      Y(x+.18+i*.16,y+1.4,z-s*.68,.036,.04,.57,copper)
    }
    B(x+.41,y+1.65,z-s*.75,.88,.23,.36,iron);
    B(x,y+2.04,z-s*.04,w*.634,.412,.119,iron);
    for(let k of [-1,1])Y(x+k*w*.28,y+2.54,z,.021,.021,.72,iron);
    for(let j=0;j<2;j++){
      const X=x+w*.31+.27*j;
      B(X,y+1.35,z-s*.97,.224,.52,.53,steel);
      B(X,y+1.48,z-s*.69,.194,.073,.047,j===0?green:trim);
      B(X,y+1.37,z-s*.65,.043,.129,.122,iron)
    }
  }
  // Paired two-flight stairs at the retaining parapet. Sloping floor samples
  // prevent the camera bobbing with each individual riser.
  function terraceStep(q){
    if(q<=0)return 0;if(q<6)return q/12;if(q<7.5)return .5;return .5+clamp((q-7.5)/6)/2;
  }
  let deck=U,wait=0,inLift=false,destination=U;
  const liftMesh=new T.Mesh(new T.BoxGeometry(1.91,.2,2.25),steel);
  liftMesh.position.set(-26.1,U-.1,104.95);C.scene.add(liftMesh);
  C.frame((dt,t,cam)=>{
    const {x,z}=cam.position;
    if(C.mode!=='Walk'||abs(x+26.1)>1.06||!within(z,103.4,106.3)) { wait=0;inLift=false;return }
    if(!inLift) {
      deck=destination=C.feet>28.08?U:F;
      if(z>104.45 && (wait+=dt)>.55){inLift=true;destination=deck===U?F:U}
    }
    deck+=Math.sign(destination-deck)*Math.min(Math.abs(destination-deck),dt*1.16);
    liftMesh.position.y=deck-.1;
  });
  C.floor((x,z,y)=>{
    if(abs(x)>33.1||z<87.88||z>126.1)return null;
    const ax=abs(x);
    if(z>116) {
      if(z<118.65&&ax>16.5&&ax<=30)return U-4.8*terraceStep(30-ax);
      if(z<118.65&&ax>30)return U;
      return F;
    }
    if(within(x,-27.1,-25.1)&&within(z,103.84,106.13))return deck;
    if(within(x,-25.1,-21.15)&&within(z,103.84,109.76)) {
      // Visitors below the top flight can still pass under it.
      if(z>=108.04)return 28.08;
      const k=(z-103.84)/4.2;
      if(x<-23.1)return y<27?F:U-2.4*k;
      return F+2.4*k;
    }
    return y>=U-.65?U:F;
  });
  C.indoor((x,y,z)=>{
    if(abs(x+24)**2+(z-106)**2<21&&y>F&&y<U+4)return 'Visitor Center';
    if(abs(x)<33&&within(z,88,116)&&y>=F-.2&&y<U-.22) {
      if(z<95.6&&abs(x)>24)return 'Visitor Center restrooms';
      if(x>-4&&z>104)return 'Ship Rock Grille';
      return x<-14?'Visitor Center':'Red Rocks Museum';
    }
    if(abs(x)>25&&abs(x)<37&&z<-3&&z>-14&&y>-.2&&y<3)return 'Restrooms';
    if(x>190&&y<A+4){const [u,v]=local(x,z);if(abs(u-193)<8.6&&abs(v+117)<11.65)return 'Trading Post'}
    return null;
  });
  district('Top Plaza • Visitor Center envelope',0,U,103,1450,()=>{
    // Roof split around the entrance tower stair and elevator well.
    slab(0,U,95.92,66,15.84);slab(0,U,112.88,66,6.24);
    slab(-30.05,U,106.8,5.9,5.92);slab(5.925,U,106.8,54.15,5.92);
    slab(-26.1,U,107.945,2,3.63);
    slab(0,F,107,66,38,tan,.6);
    wall(0,F,88.13,66,4.52,.25);
    for(let k of [-1,1]) {
      wall(k*32.86,F,102,.27,4.56,28);
      fence(k*32.8,U,88,k*32.8,k<0?108.8:118.5);
      if(k<0)fence(-32.8,U,115.05,-32.8,118.5);
      // Paired outdoor flights. Retaining parapet and individually capped treads.
      const n=k<0?37:31;
      for(let j=0;j<2;j++){
        const m=j===0?Math.ceil(n/2):Math.floor(n/2),q=j*7.5;
        for(let i=0;i<m;i++){
          const x=k*(30-q-(i+.5)*6/m),y=U-2.4*(j+(i+1)/m);
          B(x,(F+y)/2-.04,117.325,6/m,Math.max(.05,y-F),2.65,sandstone);
          slab(x,y,117.325,6/m+.005,2.65,trim,.09);
          if(i%4===1)Y(x,y+.5,118.54,.038,.038,1,iron);
        }
        L([k*(30-q),U+.99-2.4*j,118.54],[k*(24-q),U+.99-2.4*(j+1),118.54],.04,iron);
        hit(k*(27-q),118.54,6,.1,F,U+1);
      }
      B(k*23.25,F+1.2,117.325,1.5,2.4,2.65,sandstone);
      fence(k*24,F+2.4,118.54,k*22.5,118.54);
      B(k*31.5,F+2.4,117.325,3,4.8,2.65,sandstone);
      fence(k*30,U,118.54,k*32.8,118.54);
      wall(k*16.35,U,115.85,27.3,1.02,.29);B(k*16.35,U+1.04,115.85,27.33,.11,.4,trim);
      wall(k*32.84,F,122.2,.33,1.02,7.6);
      for(let z of [90,96,102,108,114])B(k*32.41,F+2.2,z,.64,4.4,.67,sandstone)
    }
    wall(0,U,115.85,5.4,1.02,.29);
    wall(0,F,125.83,66,1.02,.33);B(0,F+1.08,125.83,66,.12,.44,trim);
    // Lower facade, black mullions, openings onto the west terrace.
    for(let i=0;i<22;i++) {
      const x=-31.5+i*3;
      if(abs(x)>16.5)wall(x,F,115.86,3,4.6,.27);
      else {
        for(let v of [-1.45,1.45])B(x+v,F+2.21,115.87,.085,4.42,.14,iron);
        B(x,F+3.15,115.87,3,.09,.14,iron);
        if(![-13.5,-4.5,4.5,13.5].includes(x))wall(x,F,115.87,2.86,4.46,.042,glass);
        else for(let v of [-1.32,1.32])L([x+v,F+.81,115.77],[x+v,F+1.44,115.77],.027,steel);
      }
    }
    // Circular sandstone lobby. 30 ft outside diameter.
    const cx=-24,cz=106;
    for(let i=0;i<36;i++) {
      const a=i*tau/36;
      if(abs(a-p)<.52)continue;
      wall(cx+4.45*sin(a),U,cz+4.45*cos(a),.805,4.52,.24,sandstone,a);
    }
    Y(cx,U+4.56,cz,4.61,4.61,.18,trim,48);Y(cx,U+4.7,cz,4.28,4.28,.11,iron,48);
    B(cx,U+3.48,cz-4.05,4.3,1.91,.59,sandstone);
    B(cx,U+2.77,cz-4.41,4.65,.54,.17,paper);sign('RED ROCKS VISITOR CENTER',cx,U+2.77,cz-4.506,4.6,.51,p,'#c2ada2','#40302a');
    for(let s of [-1,1]){
      B(cx+s*1.89,U+1.25,cz-4.12,.11,2.5,.24,iron);
      B(cx+s*1.61,U+1.26,cz-4.145,.46,2.37,.075,glass);
      B(cx+s*2.7,U+2.64,cz-3.91,.5,2.22,.08,trim,-s*.42);
    }
    for(let i=0;i<14;i++){
      slab(-24.1,U-2.4*(i+1)/14,103.99+i*.3,2,.302,tan,.23);
      slab(-22.125,F+2.4*(i+1)/14,103.99+i*.3,1.95,.302,tan,.23);
    }
    slab(-23.125,28.08,108.9,3.95,1.72,tan,.23);
    wall(-23.11,F,105.95,.09,5.7,4.2,iron);
    wall(-25.1,F,107.15,.095,5.7,1.96,iron);
    wall(-21.17,F,106.77,.095,5.7,5.91,iron);
    // Entrance to lower flight is open only at museum level.
    fence(-23.11,U,103.84,-21.17,103.84);
    for(let s of [-1,1]){
      const x=s<0?-24.97:-21.28;
      L([x,s<0?U+1:F+1,103.84],[x,29.08,108.04],.043,bronze);
    }
    wall(-23.1,F,109.74,4,2.42,.11,iron);
    for(let x of [-27.09,-25.1])wall(x,F,104.98,.09,7.55,2.3,steel);
    wall(-26.1,F,106.15,1.98,7.55,.08,steel);
    for(let y of [F,U]){
      B(-26.1,y+2.47,103.86,2,.38,.2,iron);
      sign(y===U?'↓   MUSEUM   •   LIFT':'↑   PLAZA   •   LIFT',-26.1,y+2.47,103.745,1.92,.31,p);
      B(-26.1,y+2.64,103.84,1.5,.06,.21,warm)
    }
    fence(-25.02,28.08,109.55,-21.35,109.55);
    B(-24.08,U+1.56,110.19,2.06,.42,.08,iron);
    sign('↓   GRILLE   +   MUSEUM',-24.08,U+1.56,110.14,1.98,.34,p);
    B(-24.08,F+1.09,108.14,1.84,2.18,.1,dark);
    hit(-24.08,108.14,1.84,.1,F,F+2.35);
    for(let k of [-1,1]){
      B(-24+k*1.46,U+1.24,102.16,.078,2.45,.074,iron);
      B(-24+k*1.46,U+1.24,102.7,.047,2.45,1.18,glass);
      B(-24+k*1.46,U+2.47,102.7,.076,.072,1.18,iron);
      B(-24+k*1.46,U+1.24,103.29,.078,2.45,.074,iron);
      L([-24+k*1.383,U+.87,103.16],[-24+k*1.383,U+1.46,103.16],.022,bronze)
    }
    sign('TOP PLAZA   ↑',-22.12,F+2.53,103.74,1.83,.32,p);
    for(let i=-9;i<=9;i++){
      let x=i*3.3;
      if(within(x,-28,-20))continue;
      B(x,U+.004,102,.024,.009,27.8,trim);
    }
    for(let z of [92.9,100.3,112.7]){
      B(0,U+.005,z,65.87,.012,.075,iron);
      for(let i=-30;i<=30;i+=.66) B(i,U+.014,z,.012,.01,.078,steel);
    }
    for(let x of [-14,0,14]) {
      wall(x,U,92.38,9.52,.98,.39);
      B(x,U+1.01,92.38,9.73,.11,.52,trim);
      fence(x-4.65,U+.94,92.38,x+4.65,92.38);
    }
    for(let x of [-29,29,18,-12]){
      const z=x===-29?95.55:110.91;
      planter(x,U,z,4.4);C.tree(x,U+.59,z,3.8);bench(x,U,z-1.65)
    }
    for(let x of [-29.8,-10,10,29.8]){
      Y(x,U+2.81,97,.06,.09,5.62,iron);
      B(x,U+5.64,97,.45,.15,.3,iron);B(x,U+5.55,97,.34,.04,.26,warm);
      trash(x-.33,U,98.2);
    }
    // Concrete drinking fountains and bottle fillers at the plaza edge.
    for(let side of [-1,1]) {
      const x=side*31.75;
      wall(x,U,101.3,.87,1.41,.37,steel);
      B(x,U+1.04,101.06,.62,.64,.16,iron);
      B(x,U+.76,100.84,.75,.14,.64,shine);
      B(x,U+1.23,100.91,.11,.11,.14,steel);
      sign('WATER',x,U+1.59,101.21,.87,.25,p);
      fence(side*26.38,U,88.24,side*32.85,88.24)
    }
    // Portable merchandise canopy. A rack of individually sized hanging shirts.
    for(let k of [-1,1])for(let s of [-1,1])B(29+2.45*k,U+1.41,92.34+s*1.09,.075,2.82,.082,iron);
    B(29,U+2.91,92.32,5.31,.19,2.82,iron);
    B(29,U+1.35,91.28,4.98,2.71,.086,coal);
    wall(29,U,93.23,4.92,.86,.56,iron);
    sign('TOUR MERCHANDISE',29,U+2.74,93.76,4.78,.46);
    for(let i=0;i<6;i++){
      const x=27.04+.78*i,m=[white,green,trim,leather,bronze,tan][i];
      B(x,U+1.77,91.38,.435,.643,.056,m);
      for(let k of [-1,1])B(x+.232*k,U+1.95,91.38,.193,.25,.062,m,0,0,k*.25);
      B(x,U+1.82,91.419,.285,.18,.023,dark)
    }
    // Festoon cables and bulbs, low along the actual plaza.
    for(let x of [-30,-10,10])for(let i=0;i<16;i++){
      const sag=t=>U+5.47-.9*sin(p*t/16);
      L([x+i*1.25,sag(i),97],[x+(i+1)*1.25,sag(i+1),97],.012,coal,5);
      Y(x+i*1.25,sag(i)-.075,97,.032,.06,.14,warm,6)
    }
    counter(-14,U,94.67,5.7,'MARIA EMPANADA','EMPANADAS    •    LIMONADA',0);
    counter(0,U,94.67,6.61,'TOP OF THE ROCK','BURGERS    •    FRIES',1);
    counter(14,U,94.67,5.4,'ROLLING SMOKE','BBQ    •    BRISKET',3);
    counter(-5,U,113.6,4.5,'MAUI WOWI','SMOOTHIES',2,true);
    counter(5,U,113.6,5.22,'WYLY’S','FRIES    •    FUNNEL CAKE',0,true);
    counter(27,U,104.2,6.34,'BEER GARDEN','DRAFT   /   CANS   /   WATER',1,true);
    counter(-23,F,120.78,5.44,'ROW 71 BAR','WHISKEY   •   HIGHBALLS',1);
    for(let x of [-14,-10,0,4,8,15,20,25])table(x,F,122,true);
    boulder(-4,F,121.8,2.31,2.96,2.13);boulder(11.62,F,115.51,1.58,3.04,2.27);
    planter(-29,F,123);planter(30,F,123);bench(-8,F,124.65);
  });
  // Original illustrated field panels, inspired by the park and performance
  // chronology. The images are constructed locally and contain no borrowed art.
  const timeline=[
    ['1927','Denver buys the park','675 acres in the foothills'],
    ['1931','Trading Post','W. R. Rosche’s Pueblo Revival design'],
    ['1935','Work begins','The Civilian Conservation Corps arrives'],
    ['1941','Opening day','The dedication takes place on June 15'],
    ['1964','The Beatles','A British band in the Colorado foothills'],
    ['1973','Denver Landmark','The city recognizes the amphitheatre'],
    ['2003','Visitor Center','Exhibitions open beneath the plaza'],
    ['2011','Music Hall of Fame','Red Rocks is the first inductee']
  ];
  function poster(i){
    const [date,title,desc]=timeline[i];
    return art('poster'+i,198,288,(c,w,h)=>{
      c.fillStyle=['#17413d','#632e21','#815137','#1b2731'][i%4];c.fillRect(-2,-2,w+4,h+4);
      c.fillStyle='#f5d293';c.beginPath();c.arc(i%2?53:141,98,39,0,tau);c.fill();
      for(let j=0;j<4;j++){
        c.fillStyle=['#a8815e','#d8874c','#9a4b33','#40291e'][j];
        c.beginPath();c.moveTo(-2,180);
        for(let s=0;s<=w+4;s+=4)c.lineTo(s-2,108+12*j+15*sin(s/38+.73*i+j*1.4)+7*sin(s/17+j)+rnd()*3);
        c.lineTo(w+2,180);c.fill()
      }
      c.fillStyle='#f5dcaf';c.font='bold 18px sans-serif';c.fillText('RED ROCKS',13,25);
      c.font='bold 46px serif';c.fillText(date,12,226);
      c.font='bold 17px sans-serif';c.fillText(title,13,251,172);
      c.font='12px sans-serif';c.fillText(desc,13,270,172)
    });
  }
  function rack(x,y,z,n=5){
    shade(x,y,z,n*1.49,1.91);wall(x,y,z,n,.26,.79,dark);
    B(x,y+1.04,z,n,1.87,.06,dark);
    for(let i=0;i<4;i++){
      B(x,y+.25+.46*i,z,n,.052,.86,oak);
      for(let j=0;j<n*4-1;j++) {
        let m=[leather,green,white,coal,iron,trim][Math.floor(rnd()*6)];
        const xx=x-n/2+.23+j*.25;
        B(xx,y+.424+.46*i,z,.198,.22+rnd()*.11,.52,m);
        B(xx,y+.433+.46*i,z+.263,.134,.055,.011,paper);
      }
    }
    for(let s of [-1,1])B(x+n*s*.5,y+1,z,.065,2,.86,oak)
  }
  function cabinet(x,y,z){
    shade(x,y,z,3.21,1.43);wall(x,y,z,2.24,.68,.83,dark);B(x,y+1.04,z,2.23,.73,.81,glass);B(x,y+1.42,z,2.25,.054,.84,bronze);
    for(let a of [-1,1])for(let s of [-1,1])B(x+a*1.09,y+1.04,z+s*.38,.037,.74,.035,bronze);
    for(let k=0;k<4;k++) {
      Y(x+(k-1.5)*.49,y+.71,z,.199,.199,.027,coal,24);
      Y(x+(k-1.5)*.49,y+.73,z,.063,.063,.015,k%2?leather:white,14);
      B(x+(k-1.5)*.49,y+.73,z+.26,.25,.038,.073,paper)
    }
  }
  district('Visitor Center • Red Rocks Museum',0,F,102,95,()=>{
    // Circulation axis, visitor amenities and two restroom banks.
    washroom(-28,F,91.32,8,5.7);washroom(28,F,91.32,8,5.7);
    sign('FAMILY   /   ACCESSIBLE',28,F+2.25,94.3,2.12,.26);
    counter(-27.95,F,113.62,6.56,'HUCKLEBERRY ROASTERS','COFFEE   •   ESPRESSO   •   TEA',4,true);
    for(let i=0;i<3;i++) light(-30+i*2,F+4.51,112,1.19);
    bench(-18.3,F,114.31);bench(-9,F,114.31);
    rack(-15,F,105.62,5);rack(-15,F,111.73,5);
    cabinet(-15,F,108.56);
    sign('GIFT SHOP',-15,F+2.5,105.55,3.25,.52,p);
    sign('M U S E U M      →',-23.17,F+3.04,97.2,4.43,.54);
    sign('←   COFFEE     •     LIFT',-22,F+2.94,103.09,4.03,.47,p);
    // Overhead tracks, wall-wash strips and a suspended black acoustic ceiling.
    for(let i=0;i<12;i++){
      const x=-18.6+i*4.34;
      B(x,F+4.34,96.27,.118,.12,15.72,iron);
      for(let z of [89.6,93.7,97.73,102.46]){
        Y(x,F+4.19,z,.091,.107,.29,iron);Y(x,F+4.034,z,.092,.092,.027,warm)
      }
    }
    // History displays curve along the eastern side. Preserve a through route
    // in front of the listening gallery and an opening at each end.
    for(let i=0;i<8;i++){
      const theta=(i-3.5)*.117,x=42*sin(theta),z=88.53+42*(1-cos(theta));
      const a=-theta;
      wall(x,F,z,4.97,3.58,.29,i%2?dark:coal,a);
      let dx=sin(a),dz=cos(a);
      B(x+.19*dx,F+3.31,z+.19*dz,4.9,.074,.071,warm,a);
      panel(poster(i),x+.18*dx,F+1.78,z+.18*dz,1.84,2.68,a);
      for(let s of [-1,1]){
        const xx=x+.17*dx+cos(a)*1.56*s,zz=z+.17*dz-sin(a)*1.56*s;
        B(xx,F+1.785,zz,.89,2.44,.059,copper,a);
        for(let j=0;j<13;j++)B(xx+.05*dx,F+.86+j*.148,zz+.05*dz,.32+rnd()*.44,.041,.02,dark,a)
      }
      if(i===2||i===5)cabinet(x,F,z+2.88);
    }
    for(let s of [-1,1]) {
      wall(s*9.2,F,98.31,13.79,3.52,.33,coal);
      B(9.2*s,F+3.51,98.31,13.9,.13,.49,bronze);
      sign(s<0?'M U S I C   A L L E Y':'R E D   R O C K S   /   H A L L   O F   F A M E',s*9.2,F+2.93,98.49,10,.5);
      for(let j=0;j<5;j++){
        const x=s*(4.13+2.56*j);
        Y(x,F+2.28,99.19,.27,.41,.32,copper,16);Y(x,F+2.11,99.19,.36,.36,.026,warm,16);
        Y(x,F+3.42,99.19,.019,.019,2.12,iron);
        wall(x,F,98.96,.95,.99,.69,iron);
        B(x,F+1.08,98.95,.94,.08,.66,coal,0,.35);
        B(x,F+1.133,98.95,.78,.044,.55,shine,0,.35);
        let i=(j+(s<0?0:3))%8;
        sign(timeline[i][1],x,F+1.75,98.52,1.96,.35);
        B(x,F+1.45,98.54,1.35,.025,.025,copper);
        B(x,F+1.15,98.955,.81,.055,.56,coal,0,.35);
        for(let b=0;b<15;b++){
          const h=.062+.24*(.5+.5*sin(b*2.1+i))*(1-Math.abs(b-7)/9);
          B(x+(b-7)*.044,F+1.19,98.975,.025,.014,h,b%5===1?warm:copper,0,.35);
        }
        for(let s of [-1,1])Y(x+s*.35,F+1.244,98.81,.021,.025,.03,steel);
        panel(poster(i),x,F+1.73,98.12,1.68,2.46,p);
      }
    }
    sign('SOUND CHECK',-9.2,F+3.05,98.13,5.15,.47,p);
    sign('NORTH GALLERY',-20.71,F+3.16,92.38,4.17,.43);
    sign('SOUTH GALLERY',20.71,F+3.16,92.38,4.17,.43);
    bench(-1.8,F,93.86);bench(1.8,F,93.86);
    // Listening room, film screen and upholstered benches.
    wall(31.71,F,104.61,.29,4.25,16.93,dark);
    B(31.49,F+2.12,104.6,.095,3.17,7.11,coal);
    sign('RED ROCKS   /   1941',31.42,F+2.18,104.6,6.58,1.28,-p/2,'#0f1b21','#ffdb96');
    for(let i=0;i<3;i++){
      const x=23+i*2.47;
      B(x,F+.265,104.6,.81,.53,6.5,leather);hit(x-.34,104.6,.15,6.5,F,F+.87);shade(x,F,104.6,1.96,8.4);
      B(x-.34,F+.76,104.6,.15,.69,6.5,dark);
      for(let j=0;j<7;j++)C.sit(x,F,101.9+.91*j,-p/2);
    }
    wall(20.5,F,105,.22,4.54,10.5,dark);
    for(let j=0;j<3;j++) {
      light(23.99+j*2.5,F+4.49,98.74,.54);light(23.99+j*2.5,F+4.49,111.5,.54)
    }
  });

  district('Ship Rock Grille • dining room',6,F,110,92,()=>{
    const floor=M(0xe3b073,'wood');
    slab(6.8,F+.021,109.82,27,11.67,floor,.041);
    for(let i=0;i<49;i++)B(-6.4+i*.55,F+.025,109.87,.011,.011,11.65,oak);
    B(6.8,F+4.47,109.82,27,.175,11.67,coal);
    for(let x=-6;x<=20;x+=2.4){
      B(x,F+4.31,109.75,.14,.21,11.64,iron);
      for(let z=105;z<116;z+=3.44)Y(x,F+4.196,z,.079,.079,.041,warm);
    }
    // Curved tile field and banquette, original pixel mosaic of Creation Rock.
    const mural=art('Mosaic',720,208,(c,w,h)=>{
      for(let yy=-2;yy<h+2;yy+=2)for(let xx=-2;xx<w+2;xx+=2) {
        const a=xx/w,b=yy/h,slope=.088+.745*(a-.227);
        const rockEdge=.194+b*.093+.013*sin(20*b)-.009*sin(37*b);
        const inRock=a>rockEdge&&a<.91-.06*b&&b>slope+.012*sin(a*63)+rnd()*.023;
        const joint=sin((b-slope)*64+.81*sin(a*11));
        const d=rnd()*34-17+(inRock?(joint<-.92?-29:joint>.94?17:0)-28*(sin(a*52-b*3)>.974):0);
        const val=inRock?[169+24*sin((b-slope)*39),92+22*sin((b-slope)*39),62+21*sin((b-slope)*39)]:
          b> .76+.04*sin(a*24)?[139,112,81]:b>.67+.05*sin(a*18)?[95,110,88]:[116+b*82,153+b*41,179+b*22];
        c.fillStyle='rgb('+val.map(t=>Math.round(t+d)).join(',')+')';c.fillRect(xx,yy,2,2)
      }
      c.fillStyle='rgba(20,20,20,.28)';
      for(let i=0;i<w;i+=3)c.fillRect(i,0,.6,h);
      for(let i=0;i<h;i+=3)c.fillRect(0,i,w,.6);
    });
    wall(7.76,F,103.61,16.27,4.42,.3,dark);
    wall(-5.77,F,103.61,5.33,4.42,.3,dark);
    sign('S H I P   R O C K   G R I L L E',9,F+2.96,103.44,9,.63,p,'#4a2c21','#e4bf85');
    sign('GRILLE   →',-5.8,F+2.14,103.435,3.24,.56,p);
    wall(-3.12,F,105.05,1.3,1.09,.73,oak);B(-3.12,F+1.14,105.05,1.48,.088,.77,iron);
    B(-3.12,F+1.34,105.05,.56,.34,.063,coal,0,.28);
    for(let i=0;i<22;i++) {
      const a=(i-10.5)*.041, x=9.4+13.68*sin(a), z=103.96+13.68*(1-cos(a));
      B(x,F+2.17,z,.585,4.32,.18,paper,-a);
      panel(mural,x-.106*sin(a),F+2.38,z+.106*cos(a),.565,2.36,-a,i/22,1/22);
      B(x,F+3.70,z+.16,.587,.065,.18,warm,-a);
      B(x-.25*sin(a),F+.918,z+.25*cos(a),.57,.81,.22,leather,-a);
      B(x-.58*sin(a),F+.398,z+.58*cos(a),.568,.43,.61,leather,-a);
      hit(x,z+.43,.62,1.24,F,F+1.32,-a);
    }
    for(let x of [0,3,6,9,12,15,18]){
      for(let z of [107.55,111.71]){
        table(x,F+.02,z);light(x,F+4.35,z,1.79);
      }
    }
    // Walnut and brass backbar with bottle shelves, mirrored panels and taps.
    wall(-6.56,F,109.42,.31,4.41,7.45,dark);
    B(-6.31,F+2.08,109.42,.085,2.75,7.07,shine);
    for(let s=0;s<3;s++){
      B(-6.16,F+.94+s*.78,109.42,.45,.07,6.97,oak);B(-6.11,F+1.035+s*.78,109.42,.42,.05,6.91,warm);
      for(let j=0;j<26;j++){
        let z=106.24+j*.254,m=[green,copper,leather,coal][j%4];
        Y(-6.12,F+1.22+s*.78,z,.071,.071,.32,m);Y(-6.12,F+1.42+s*.78,z,.034,.041,.105,m);
        Y(-6.12,F+1.21+s*.78,z,.073,.073,.126,paper)
      }
    }
    wall(-4.39,F,109.38,.76,1.05,6.11,dark);B(-4.37,F+1.09,109.38,.976,.105,6.35,white);
    for(let s=0;s<6;s++){
      const z=106.86+s*1.025;
      Y(-3.4,F+.39,z,.036,.08,.78,bronze);
      Y(-3.4,F+.795,z,.219,.222,.083,green,14);
      C.sit(-3.4,F,z,p/2);light(-4.4,F+4.36,z,1.74);
      Y(-4.64,F+1.43,z,.023,.042,.56,steel);B(-4.58,F+1.66,z,.154,.03,.04,steel)
    }
  });
  // The documented passage runs between backstage and FOH only. The side stair
  // and short service corridor are a virtual access route, not a routing claim.
  const runs=[[-4,-4,3,-2.83,8],[3,-2.83,10.35,-.55,14],[10.35,-.55,12,.44,6],[12,.44,18.5,5.75,28]];
  function tunnelY(z){
    for(const [a,u,b,v] of runs)if(z<=b)return u+(v-u)*clamp((z-a)/(b-a));
    return 5.75;
  }
  C.floor((x,z,y)=>{
    if(within(x,-27.68,-25.32)&&within(z,-6.8,.15)&&y<.55)return -4+4*clamp((z+4.8)/4.95);
    if(abs(x)<=1.05&&within(z,-6.8,18.5)&&(z>=12||y<tunnelY(z)+1.38))return tunnelY(z);
    if(within(x,-27.69,1.05)&&within(z,-6.8,-4.8)&&y< -2)return -4;
    if(within(abs(x),24.98,37.1)&&within(z,-15,6.7)&&y>-.88)return 0;
    return null;
  });
  C.indoor((x,y,z)=>{
    if((abs(x)<1.1&&within(z,-6.8,12)&&y<tunnelY(z)+2.32)||
      (within(x,-27.75,.9)&&within(z,-6.9,-4.7)&&y<0)||
      (abs(x+26.5)<1.22&&within(z,-5.8,0)&&y<0))return 'Signature tunnel';
    return null;
  });
  district('Signature tunnel • historical interpretation',-10,0,4,83,()=>{
    const marked=art('handwriting',650,375,(c,w,h)=>{
      let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#483a30');g.addColorStop(.22,'#a28c76');g.addColorStop(.61,'#847565');g.addColorStop(1,'#534a40');
      c.fillStyle=g;c.fillRect(-2,-2,w+4,h+4);
      for(let i=0;i<22000;i++){
        c.fillStyle=rnd()<.52?'rgba(35,26,20,.14)':'rgba(255,219,176,.14)';
        c.fillRect(rnd()*w,rnd()*h,rnd()*3,rnd()*4)
      }
      for(let j=0;j<=8;j++){
        c.fillStyle='rgba(29,21,16,.48)';c.fillRect(0,j*h/8,w,2);
        for(let k=0;k<6;k++)c.fillRect((k+.5*(j%2))*w/6,j*h/8,2,h/8)
      }
      // Original invented flourishes and marks, deliberately not autographs.
      const marks=['★','M O R R I S O N','V I I','SOUND','06 • 15','DENVER','LIVE','’98','RED','CREW','CO','LOUD','AGAIN','♬','’03'];
      for(let i=0;i<155;i++) {
        c.save();c.translate(w*rnd(),h*rnd());c.rotate((rnd()-.5)*.8);
        c.strokeStyle=c.fillStyle=['#2c231c99','#1e1c1cc9','#60415398','#242528aa'][i%4];
        if(i%3===0){c.font='italic bold '+(10+rnd()*14)+'px serif';c.fillText(marks[Math.floor(rnd()*marks.length)],0,0)}
        else{
          c.beginPath();c.moveTo(0,0);
          for(let k=0;k<6;k++)c.bezierCurveTo(k*11-12,34*rnd()-27,k*11+27,rnd()*40-23,k*11+11,rnd()*18-9);
          c.lineTo(-6,rnd()*12+4);c.lineWidth=1+rnd()*1.5;c.stroke()
        }
        c.restore()
      }
      g=c.createRadialGradient(w*.5,83,12,w*.5,135,w*.6);g.addColorStop(0,'#ffa94b40');g.addColorStop(1,'#1f160f77');c.fillStyle=g;c.fillRect(0,0,w,h)
    });
    // Side walls of the stair taper below successive bench decks.
    for(const [a,u,b,v,n] of runs) {
      const dz=(b-a)/n,rise=(v-u)/n;
      for(let i=0;i<n;i++){
        const z=a+(i+.5)*dz,y=u+rise*(i+1);
        slab(0,y,z,2.12,dz+.006,tan,rise+.12);
        if(i%4===0)sign(['CREW   ’06','M O R R I S O N','ROCKS   •   CO'][i%3],0,y-rise/2,z-dz/2-.008,.64,.113,p,'#877562','#362921');
        if(a===12)continue;
        for(let s of [-1,1]){
          B(s*1.094,y+1.04,z,.142,2.62,dz+.008,trim);
          hit(s*1.094,z,.142,dz+.008,y-.29,y+1.38);
          panel(marked,s*1.013,y+1.08,z,dz+.006,2.41,-s*p/2,(s>0?i:5-(i%6))%6/6,1/6);
        }
        B(0,y+2.252,z,2.11,.135,dz+.013,dark);
        if(i%5===1){
          B(0,y+2.11,z,2.10,.095,.105,dark);
          B(.59,y+2.04,z,.47,.062,.08,warm);
          B(-.897,y+1.79,z,.21,.086,.063,steel)
        }
      }
      for(let j=0;j<6;j++) {
        const dy=a===12?.54:1.85-.074*j;
        const x=-.91+.023*(j%3);
        L([x,u+dy,a],[x,v+dy,b],.028,j===2?bronze:coal,6)
      }
      L([.91,u+.94,a],[.91,v+.94,b],.031,steel);
    }
    // Retaining wall between the two levels at the aperture.
    B(0,3.215,12.008,2.12,.402,.086,iron);
    for(let x of [-1.005,1.005])hit(x,15.25,.05,6.5,.26,5.75);
    B(-13.31,-4.06,-5.8,28.7,.12,2.01,tan);
    B(0,-4.06,-4.4,2.14,.12,.81,tan);B(0,-1.72,-4.4,2.14,.15,.82,dark);
    B(-13.31,-1.63,-5.8,28.7,.16,2.05,dark);
    wall(-13.31,-4,-6.84,28.7,2.36,.09,tan);
    wall(-13.165,-4,-4.766,24.09,2.34,.09,tan);
    wall(1.085,-4,-5.4,.11,2.33,2.88,tan);wall(-1.085,-4,-4.4,.11,2.33,.82,tan);
    for(let i=0;i<8;i++) {
      panel(marked,-25.83+3.59*i,-2.84,-6.786,3.59,2.30);
      B(-25.83+3.59*i,-1.78,-5.8,1.56,.08,.118,warm);
      if(i<7)panel(marked,-23.47+3.44*i,-2.84,-4.823,3.44,2.3,p);
    }
    for(let j=0;j<6;j++)L([-26.51,-2.1-.06*j,-6.64],[.66,-2.1-.06*j,-6.64],.024,j===4?bronze:coal);
    for(let i=0;i<22;i++){
      const y=-4+4*(i+1)/22,z=-4.8+(i+.5)*.225;
      slab(-26.5,y,z,2.35,.229,tan,.24)
    }
    B(-26.5,-.24,-4.17,2.4,.46,1.26,trim);
    wall(-27.69,-4,-3.33,.12,4.04,6.98,tan);
    wall(-25.31,-4,-2.325,.12,4.04,4.96,tan);
    for(let k of [-1,1]){
      const x=-26.5+1.165*k;fence(x,0,-3.53,x,.12);
      L([x-.11*k,-3.06,-4.8],[x-.11*k,.94,.15],.036,steel)
    }
    fence(-27.66,0,-3.53,-25.34,-3.53);
    B(-26.49,2.39,.08,2.53,.43,.11,iron);
    for(let x of [-27.64,-25.35])B(x,1.1,.08,.077,2.2,.08,iron);
    sign('SIGNATURE TUNNEL  ↓',-26.49,2.4,.144,2.46,.36,0,'#783918','#fff4ce');
    for(let j=0;j<22;j++)B(-26.5,-4+4*(j+1)/22+.005,-4.8+(j+1)*.225-.02,2.21,.012,.044,bronze);
    for(let x of [-27.64,-25.35])B(x,2.69,.08,.22,.115,.21,warm);
    sign('SOUND BOOTH   →',-26.43,-2.38,-6.753,1.85,.32);
    sign('←   STAGE',-.08,-2.38,-6.753,1.86,.32);
  });
  district('Lower venue • guest services',0,0,-4,460,()=>{
    // North and south platforms. Keep a continuous public crosswalk at z=1.
    slab(31,0,-4.15,12,21.7,tan,.48);
    slab(-32.34,0,-4.15,9.32,21.7,tan,.48);
    slab(-25.16,0,-4.15,.32,21.7,tan,.48);
    slab(-26.5,0,-9.265,2.37,11.47,tan,.47);slab(-26.5,0,3.425,2.37,6.55,tan,.47);
    for(let s of [-1,1]){
      washroom(s*32.31,0,-12.11,7.92,4.99);
      fence(s*36.81,0,-14.75,s*36.81,-2.82);
      fence(s*36.81,0,4.3,s*36.81,6.42);
      trash(s*35,0,5.62);planter(s*31.44,0,5.47,4.4);
      Y(s*35.65,1.96,4.17,.067,.11,3.92,iron);Y(s*35.65,3.93,4.17,.18,.18,.31,warm);
      B(s*32.31,3.74,-12.11,7.95,.74,5.07,sandstone);
      B(s*32.31,4.14,-12.11,8.13,.12,5.21,trim)
    }
    counter(-32.18,0,-3.47,5.35,'NORTH CONCESSIONS','POLIDORI    •    MAUI WOWI',0);
    counter(28.05,0,-3.69,4.03,'6400','SAUSAGE   •   BEER',2);
    counter(34.3,0,-3.69,4.73,'BIRDCALL','CHICKEN    •    TOTS',3);
    for(let x of [25.44,36.7])wall(x,0,-3.79,.33,3.49,3.75);
    B(31,3.29,-3.79,11.54,.41,4.02,sandstone);
    sign('SOUTH RAMP',31,3.3,-1.761,3.54,.36);
    B(31.03,2.46,-2.41,1.82,.49,.086,iron);
    sign('RESTROOMS   ↑',31.03,2.46,-2.357,1.81,.42);
    B(-28.62,2.4,-2.41,1.6,.42,.086,iron);
    sign('RESTROOMS   ↑',-28.62,2.4,-2.357,1.58,.39);
    B(-28.62,2.71,-2.41,.065,.4,.073,iron);
    B(-29.15,2.91,-2.41,1.2,.066,.073,iron);
  });
  C.floor((x,z)=>{
    if(x<190||x>250||z< -170||z> -105)return null;
    const [u,v]=local(x,z);
    return within(u,173,206)&&within(v,-130,-104)?A+.045:null
  });
  placingPost=true;
  district('Trading Post • Pueblo Revival and cactus garden',218,A,-137,1050,()=>{
    const stucco=M(0xbd7655,'concrete');
    slab(193,A+.045,-117,17.1,23.46,tan,.45);
    slab(180.22,A+.045,-117,8.5,3.52,tan,.28);
    slab(203.5,A+.045,-117,4.1,22,oak,.41);
    // Central mission bell, stepped front parapet, projecting vigas.
    for(let k of [-1,1]){
      wall(184.59,A,-117+k*3.15,.3,7.96,3.84,stucco);
      wall(185.92,A,-117+k*8.36,.3,4.83,6.66,stucco);
      wall(193.7,A,-117+k*11.6,15.65,4.88,.25,stucco);
      wall(185.24,A,-117+k*5.08,1.66,5,.25,stucco);
      wall(201.36,A,-117+k*6.52,.28,4.84,9.96,stucco);
      for(let j of [1.95,6.53,9.55]){
        const x=j<5?184.39:185.73,z=-117+j*k;
        B(x,A+1.69,z,.17,1.49,1.03,dark);
        B(x-.1,A+1.69,z,.09,1.27,.82,shine);
        B(x-.15,A+1.69,z,.035,1.28,.056,dark);
        B(x-.14,A+1.58,z,.051,.07,.85,dark);
      }
      for(let j=0;j<11;j++){
        const z=-117+k*(.45+j*1.01);
        L([183.99,A+(j<5?7.31:4.1),z],[186.3,A+(j<5?7.31:4.1),z],.091,dark,12);
      }
      B(184.59,A+8.26,-117+k*2.47,.33,.64,2.91,stucco);
      B(184.59,A+8.84,-117+k*.98,.33,1.96,.73,stucco);
    }
    B(184.59,A+5.27,-117,.31,5.45,2.55,stucco);
    B(184.59,A+9.81,-117,.35,.51,2.67,stucco);
    Y(184.56,A+8.87,-117,.16,.356,.55,bronze,18);Y(184.56,A+9.34,-117,.045,.045,.59,iron);
    Y(184.56,A+8.56,-117,.055,.065,.084,bronze);
    B(184.36,A+6.64,-117,.19,.53,5.89,dark);sign('RED ROCKS TRADING POST',184.25,A+6.64,-117,5.77,.478,-p/2);
    B(184.36,A+4.47,-117,.142,1.65,1.26,dark);B(184.27,A+4.47,-117,.046,1.44,1.05,shine);
    B(183.75,A+2.76,-117,1.79,.12,3.84,oak);
    for(let i=-2;i<=2;i++)L([182.52,A+2.62,-117+i*.77],[184.48,A+2.62,-117+i*.77],.091,dark,12);
    B(193.1,A+4.08,-117,16.51,.27,23.04,oak);
    for(let i=-5;i<=5;i++){
      B(193.5,A+3.85,-117+i*2,15.65,.32,.278,dark);
      for(let x of [190.5,196.5])light(x,A+3.73,-117+i*2,.48)
    }
    B(193,A+6.11,-117,16.6,3.84,10.15,stucco);B(193,A+8.04,-117,16.82,.083,10.19,trim);
    B(201.37,A+3.38,-117,.31,1.42,3.17,stucco);
    B(203.57,A+3.57,-117,4.4,.26,21.81,dark);
    for(let j=-5;j<=5;j++)Y(205.52,A+1.79,-117+j*2,.115,.138,3.57,dark,10);
    for(let s of [-1,1]) {
      fence(205.57,A,-117+s*1.43,205.57,-117+s*10.71,dark);
      for(let i=0;i<17;i++)Y(205.54,A+.54,-117+s*(1.68+i*.54),.031,.031,1.07,dark);
      rack(193,A,-117+s*6.22,7);cabinet(193,A,-117+s*2.04);
      for(let j=0;j<4;j++)panel(poster(j+(s>0?4:0)),187.85+j*3.59,A+1.98,-117+s*11.46,1.85,2.7,s>0?p:0);
      bench(203.24,A,-117+s*3.83);
      for(let z of [8.2,11.22])C.tree(181,A,-117+s*z,4.85);
      planter(180.51,A,-117+s*4.57,4.58);
      for(let i=0;i<6;i++) {
        const x=179.14+rnd()*3,z=-117+s*(4.31+rnd()*.58),h=.27+rnd()*.61;
        Y(x,A+.67+h/2,z,.064,.099,h,green);
        for(let a of [-1,1]){
          L([x,A+.75+h*.36,z],[x+a*.18,A+.75+h*.53,z],.063,green);
          Y(x+a*.17,A+.78+h*.68,z,.047,.069,.24,green)
        }
      }
    }
    sign('RED ROCKS   /   1931',193,A+2.94,-110.69,4.15,.54,p);
    for(let k of [-1,1]){
      B(184.38,A+1.27,-117+1.203*k,.144,2.54,.098,dark);
      B(185,A+1.27,-117+1.218*k,1.21,2.53,.075,dark);
      B(185,A+1.62,-117+1.153*k,.92,1.42,.053,shine);
      L([185.42,A+.9,-117+1.04*k],[185.42,A+1.42,-117+1.04*k],.025,bronze);
    }
    // Rear garden and picnic furniture.
    for(let z of [-125,-110]){
      B(212,A+.783,z,2.41,.095,1.02,oak);
      for(let s of [-1,1]){
        B(212,A+.46,z+s*.84,2.46,.098,.31,oak);
        B(212+s*.84,A+.398,z,.123,.74,1.85,dark);
        const [u,v]=post(212,z+s*.84);C.sit(u,A,v,(s>0?0:p)-.68)
      }
      hit(212,z,2.44,.96,A,A+.91);shade(212,A,z,3.65,2.84);
      C.tree(216,A,z,6.4);C.tree(209,A,z+2.47,5)
    }
  });
  placingPost=false;
  const [ox,oz]=post(0,0);
  group.position.set(ox,0,oz);group.rotation.y=-.68;
  C.point('Top Plaza',-5.64,U,90.98,-5,15.5,28,'The visitor center is beneath this roof. Use the round stair lobby at the north end or follow the outdoor stairs down to the west terrace.');
  C.point('Visitor Center',-24,U,97.15,-24,U+1.53,104,'Enter the round tower and descend the stairs. The lift on the right moves when you stand inside. Interior geometry is estimated.');
  C.point('Red Rocks Museum',-1.4,F,95.62,0,F+1.67,88.5,'An illustrated chronology and original interpretive panels stand in for the rotating collections. Walk through the central aisle to Music Alley.');
  C.point('Music Alley',-13,F,101.84,-8,F+1.58,98.55,'A study of the listening stations and performance displays. The simulated exhibits do not play archive footage.');
  C.point('Ship Rock Grille',2.26,F,113.88,9.33,F+1.77,104.3,'The dining room has a curved mosaic, green chairs, and a sandstone outcrop at the patio. The tile artwork and seating arrangement are interpretations.');
  C.point('Row 71 terrace',-10.57,F,120.41,-23,F+1.75,122,'The lower terrace connects the visitor center to the two outside staircases. The patio layout is approximate.');
  C.point('Visitor restrooms',-28,F,96.96,-28,F+1.31,93.17,'The visitor center has facilities at both ends. Individual fixture layouts are approximate.');
  C.point('North Concessions',-31.91,0,.95,-31.91,1.64,-4.3,'The north entrance serves the stage level. Walk around the stall to reach the restroom.');
  C.point('South concessions',30.83,0,.94,30.91,1.58,-4.25,'Food stands mark the south approach. This is an interpretation of the 6400 and Birdcall locations.');
  C.point('Signature tunnel',0,-4,-4.49,0,-.31,5.74,'The historic backstage passage reaches the sound booth. The public does not normally have access. Its approach and dimensions are estimated. Marks are original drawings.');
  C.point('Tunnel entrance',-26.5,0,4.74,-26.5,.47,.05,'Beside North Concessions, descend the stairs and turn right. At the far end turn right again to climb toward the sound booth. This is a virtual entrance.');
  const [sx,sz]=post(174,-117),[dx,dz]=post(184.6,-117);
  C.point('Trading Post',sx,A+.045,sz,dx,A+3.96,dz,'W. R. Rosche designed the Pueblo Revival Trading Post, which opened in 1931. The souvenir shop, porch and cactus garden are interpretations.');
}
