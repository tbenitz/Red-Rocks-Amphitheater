// Red Rocks | public buildings. Distances in metres in the shared bowl frame.
// Survey references, assumptions and intentional simplifications are in plaza.md.
export function plaza(C) {
  const {T,box:B,cyl:Y,beam:L,mat:M}=C, p=Math.PI, {sin,cos,abs,hypot}=Math;
  const U=30.48,F=25.68, A=-46.28, tau=p*2;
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
      wall(xx+ww,y+.13,Z+.36,.06,2.1,1.68,ash);
      B(xx+ww,y+1.17,Z+1.19,.071,2.31,.074,iron);
      B(cx,y+2.29,Z+1.19,ww,.081,.079,iron);
      // Part-open doors let the wide cubicle be walked into.
      B(xx+ww-.11,y+1.135,Z+.64,.05,2.03,.79,ash,-.2);
      for(let m=0;m<7;m++)B(xx+ww-.11,y+.25+m*.285,Z+.64,.055,.013,.797,leather,-.2);
      B(xx+.118,y+.65,Z+.86,.12,.56,.28,iron);
      B(cx,y+.97,Z-.25,.138,.17,.04,steel);
      B(xx+ww-.219,y+1.12,Z+.94,.056,.157,.12,shine);
      Y(xx+ww,y+.085,Z+1.16,.027,.027,.17,steel);
      B(xx+.14,y+.81,Z+.17,.186,.133,.235,white);
      Y(cx,y+.265,Z,.235,.16,.43,white);Y(cx,y+.47,Z,.245,.225,.055,paper);
      B(cx,y+.63,Z-.26,.47,.47,.21,white);B(cx,y+.89,Z-.25,.49,.055,.22,white);
      if(i===0)L([xx+.16,y+.91,Z-.12],[xx+.16,y+.91,Z+.96],.023,steel);
      xx+=ww;
    }
    const rz=z+.38;
    wall(R-.46,y+.67,rz,.64,.2,d-.94,paper);B(R-.16,y+1.65,rz,.055,1.07,d-.99,mirror);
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
  // Visitor Center. Paired, inward-facing rows off the gallery, with separate
  // wash zones, wider end cubicles and a single-occupancy changing room.
  // Horizontal veneer staves and flush seams, repeated across the cubicles.
  const veneer=document.createElement('canvas');veneer.width=veneer.height=512;
  const brush=veneer.getContext('2d');
  for(let j=0;j<8;j++){
    brush.fillStyle=['#bd885b','#cf9867','#c38e5e','#ca9464'][j%4];brush.fillRect(0,j*64,512,64);
    for(let i=0;i<95;i++){
      const y=j*64+((i*53)%63),a=sin(i*78+j);
      brush.strokeStyle=a>0?'#3c241212':'#fff3d220';
      brush.beginPath();brush.moveTo(0,y);brush.bezierCurveTo(153,y+a*5,387,y-3*a,512,y);brush.stroke()
    }
    brush.fillStyle='#724328';brush.fillRect(0,j*64,512,1)
  }
  const planks=new T.CanvasTexture(veneer);planks.colorSpace=T.SRGBColorSpace;planks.anisotropy=4;
  const ash=new T.MeshStandardMaterial({map:planks,roughness:.58}),
    porcelain=M(0xf5f2ed,'',{roughness:.23}),quartz=M(0xdfd7c5,'',{roughness:.39}),
    grout=M(0x8b827a),floorTile=M(0xaaa599,'concrete',{normalScale:new T.Vector2(.08,.08)}),
    enamel=M(0xf0e6d9),mirror=M(0x9fb5bb,'',{metalness:.49,roughness:.14,emissive:0x1a2122});
  function visitorBath(s){
    const Z=88.42,end=96.44,Y0=F,west=s<0?-32.48:18.41;
    const grey=M(0x414446,'iron'),linen=M(0xd6c2ad);
    const cabin=(a,b,z,w=1.04,wide=false)=>{
      const side=Math.sign(b-a),cx=a+side*.43;
      shade(cx,Y0,z,1.3,1.03);
      B(a+side*.167,F+.38,z,.23,.38,.46,porcelain);
      Y(cx,F+.316,z,.212,.141,.258,porcelain,14);
      Y(cx,F+.445,z,.232,.218,.092,porcelain,18);
      Y(cx,F+.498,z,.187,.173,.008,iron,16);
      B(a+side*.16,F+.81,z,.096,.46,.075,steel);
      B(a+side*.177,F+1.06,z,.156,.147,.151,steel);
      B(cx,F+.76,z+w/2-.102,.256,.231,.15,coal);
      if(wide){
        L([a+side*.17,F+.93,z-w/2+.125],[a+side*1.44,F+.93,z-w/2+.125],.023,steel,10);
        L([a+side*.126,F+.93,z-.63],[a+side*.126,F+.93,z+.71],.023,steel,10)
      }
      for(const d of [-1,1]){
        wall((a+b)/2,F+.1,z+d*w/2,abs(b-a),2.21,.038,ash);
        Y(b,F+1.173,z+d*(w/2-.025),.041,.042,2.34,iron,8);
      }
      const open=wide||z>93.15,angle=open?-side*1.24:0;
      const span=w-.114,xx=b-side*(open?.469:0)*span,zz=z-(open?.316:0)*span;
      B(xx,F+1.223,zz,.053,2.17,span,ash,angle);
      hit(xx,zz,.053,span,F+.1,F+2.3,angle);
      for(let j=0;j<8;j++)B(xx,F+.204+j*.291,zz,.057,.008,span,leather,angle);
      B(xx+side*.047*cos(angle)+sin(angle)*span*.34,F+1.14,zz-side*.047*sin(angle)+cos(angle)*span*.34,.064,.157,.073,steel,angle);
      B(b,F+2.36,z,.073,.12,w,grey)
    };
    function basin(x,z,w,count){
      wall(x,F+.726,z,w,.152,.598,quartz);
      B(x,F+.431,z-.19,w,.59,.151,grey);
      B(x,F+1.71,z-.256,w,1.278,.061,mirror);
      for(let i=0;i<count;i++){
        const u=x+((i+.5)/count-.5)*w;
        Y(u,F+.812,z+.022,.212,.197,.031,porcelain,22);
        Y(u,F+.83,z+.022,.152,.162,.018,steel,22);
        Y(u,F+.844,z+.022,.027,.028,.012,iron);
        L([u,F+.81,z-.172],[u,F+1.076,z-.172],.021,steel,10);
        L([u,F+1.076,z-.172],[u,F+1.059,z-.005],.022,steel,10);
        B(u+.31,F+1.279,z-.161,.149,.264,.155,white);
        B(u+.31,F+1.211,z-.08,.033,.073,.008,iron);
        B(u-w/count*.5,F+1.707,z-.213,.026,1.32,.045,steel)
      }
      B(x,F+2.407,z-.19,w,.07,.108,warm)
    }
    slab(west+7,F+.017,92.47,14.05,8.14,floorTile,.042);
    B(west+7,F+3.187,92.46,14.13,.145,8.26,enamel);
    for(let i=0;i<24;i++)B(west+.07+i*.605,F+.019,92.45,.007,.005,8,grout);
    for(let i=0;i<14;i++)B(west+7,F+.019,88.49+i*.603,14,.005,.007,grout);
    wall(west+7,F,Z,14,3.26,.147,linen);
    for(let j=0;j<17;j++)B(west+7,F+.148*j+.13,Z+.08,13.92,.006,.009,grout);
    for(let j=0;j<23;j++)B(west+.3+.6*j,F+1.27,Z+.081,.006,2.4,.01,grout);
    B(west+7,F+.13,Z+.078,14,.26,.017,grey);
    B(west+7,F+2.55,Z+.08,14,.114,.018,copper);
    B(west+3.49,F+2.85,Z+.086,1.37,.252,.051,grey);
    for(let j=-3;j<=3;j++)B(west+3.49,F+2.85+j*.029,Z+.116,1.31,.011,.014,steel);
    const split=west+6.92,change=west+11.26;
    for(const x of [west,split,change,west+14.05]){
      wall(x,F,92.46,.148,3.34,8.08,enamel);
      B(x,F+.087,92.43,.167,.17,8.01,grey)
    }
    // The two main entrances open to the south or north lobby.
    const door1=west+3.66,door2=west+9.13,door3=west+12.65;
    for(const [a,b,c,t] of [[west,split,door1,'WOMEN'],[split,change,door2,'MEN'],[change,west+14.05,door3,'FAMILY']]){
      for(const [u,v] of [[a,c-.779],[c+.779,b]])wall((u+v)/2,F,end,v-u,3.31,.16,sandstone);
      B(c,F+2.843,end,1.58,.958,.16,sandstone);
      B(c,F+2.671,end+.082,1.85,.45,.057,iron);
      sign(t,c,F+2.67,end+.118,1.788,.41,0,'#332722','#ffedd2');
      for(const k of [-1,1])B(c+k*.766,F+1.19,end,.067,2.38,.244,grey);
      for(const z of [89.43,91.24,93.05,94.86]){
        B(c,F+3.105,z,1.31,.051,.228,iron);
        B(c,F+3.077,z,1.22,.026,.146,warm);
        if(z===91.24)for(let q=-3;q<=3;q++)B(c+.833,F+3.11,z+q*.047,.382,.048,.018,grey)
      }
      for(let h of [.21,1.43,2.66])B(c+.734,F+h,end+.069,.019,.145,.11,bronze)
    }
    for(let i=0;i<5;i++){
      const z=i===0?89.43:90.42+(i-.5)*1.02,w=i===0?1.81:1.02;
      cabin(west+.09,west+1.92,z,w,!i);
      cabin(split-.08,split-1.83,z,w,!i)
    }
    // Opposing vanity and toilet runs, separate urinals and privacy fins.
    cabin(split+.08,split+1.74,89.42,1.78,true);
    for(let i=0;i<3;i++)cabin(split+.08,split+1.74,90.875+i*1.07,1.07);
    for(let i=0;i<4;i++){
      const x=change-.29,z=89.17+i*1.02;
      B(x,F+.824,z,.33,.718,.425,porcelain);
      Y(x-.127,F+.54,z,.221,.138,.26,porcelain,15);
      B(x,F+1.27,z,.15,.15,.157,steel);
      B(x-.052,F+.969,z+.511,.785,1.43,.045,ash)
    }
    for(const [x,z,w,n] of [[west+1.429,94.94,2.53,3],[split-1.183,94.94,2.15,2],[split+.836,94.19,1.49,2],[change-.836,94.19,1.49,2]]){
      wall(x,F,z-.36,w,2.66,.12,linen);basin(x,z,w,n)
    }
    const family=change+1.391;
    wall(family,F,92.18,2.78,3.26,.122,linen);
    basin(family+.61,92.61,1.193,1);
    Y(family-.69,F+.324,92.79,.239,.179,.426,porcelain,16);
    Y(family-.69,F+.52,92.79,.252,.252,.089,porcelain,16);
    B(family-.71,F+.831,92.38,.432,.5,.235,porcelain);
    L([change+.18,F+.9,92.43],[change+.18,F+.9,93.84],.026,steel);
    B(change+.246,F+1.06,94.55,.32,.137,1.16,quartz);
    B(change+.29,F+1.48,94.55,.13,.706,1.16,white);
    B(family+.56,F+2.51,92.347,1.21,.084,.067,warm);
    for(let i=0;i<10;i++)B(family,F+.22*i+.11,92.251,2.58,.009,.01,grout);
    B(family-.69,F+1.175,92.286,.173,.164,.046,steel);
    sign('CHANGE',change+.363,F+1.49,94.55,.68,.153,p/2);
    B(family+1.081,F+1.33,94.9,.26,.482,.36,steel);
    sign('WATER',west+5.93,F+1.995,96.545,1.185,.216);
    for(let k=0;k<2;k++){
      const x=west+5.29+.73*k,y=F+.797+.125*k;
      B(x,F+.59,96.65,.624,1.18,.25,steel);
      B(x,y,96.84,.665,.125,.55,shine);
      B(x,y+.079,96.937,.121,.073,.091,steel);
      if(k) {
        B(x,F+1.346,96.62,.606,.891,.186,steel);
        B(x,F+1.35,96.723,.49,.582,.027,coal);
        B(x,F+1.604,96.771,.14,.081,.11,steel)
      }
    }
    C.point(s<0?'North women’s restroom':'South women’s restroom',door1,F,95.98,door1,F+1.26,90.13,'Paired stall banks and a separate wash area. Door locations and finishes are reconstructed.');
    C.point(s<0?'North men’s restroom':'South men’s restroom',door2,F,95.87,door2,F+1.26,90.42,'The vanity, toilet partitions and screened urinals are based on the permit drawing, with some layout adjustments.');
    C.point(s<0?'North family room':'South family room',door3,F,95.92,family,F+1.24,92.84,'A single-occupancy room with grab rails and a changing surface. Clearances are approximate.')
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
  const second=liftMesh.clone();second.position.set(25,U-.1,111.54);C.scene.add(second);
  let southDeck=U,goal=U,delay=0;
  C.frame((dt,t,cam)=>{
    const {x,z}=cam.position;
    if(C.mode==='Walk'&&abs(x-25)<1.08&&within(z,110.38,113.22)){
      if(delay===0)goal=southDeck=C.feet>28.08?U:F;
      const elapsed=delay;
      if(z<112.28)delay+=dt;
      if(elapsed<=.55&&delay>.55)goal=southDeck>28.08?F:U;
      southDeck+=Math.sign(goal-southDeck)*Math.min(abs(goal-southDeck),dt*1.16);
      second.position.y=southDeck-.1
    }else delay=0;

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
    if(within(x,24,26)&&within(z,110.42,112.67))return southDeck;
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
      if(z<96.54&&abs(x)>18.4)return 'Visitor Center restrooms';
      if(x>-4&&z>104)return 'Ship Rock Grille';
      return x<-14?'Visitor Center':'Red Rocks Museum';
    }
    if(abs(x)>25&&abs(x)<37&&z<-3&&z>-14&&y>-.2&&y<3)return 'Restrooms';
    if(x>190&&y<A+4){const [u,v]=local(x,z);if(abs(u-193)<8.6&&abs(v+117)<11.65)return 'Trading Post'}
    return null;
  });
  district('Top Plaza • Visitor Center envelope',0,U,103,1450,()=>{
    // Roof split around the entrance tower stair and elevator well.
    slab(0,U,95.92,66,15.84);slab(-4.5,U,112.88,57,6.24);slab(29.5,U,112.88,7,6.24);
    slab(25,U,110.09,2,.66);slab(25,U,114.336,2,3.33);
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
    B(cx,U+2.65,cz-4.41,4.22,.427,.21,tan);sign('R E D   R O C K S   V I S I T O R   C E N T E R',cx,U+2.65,cz-4.524,4.15,.38,p,'#cfb79b','#55473f');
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
    // South access to the galleries, aligned with the lower lift lobby.
    for(const x of [23.91,26.09])wall(x,F,111.56,.18,8.05,2.61,sandstone);
    wall(25,F,110.28,2.24,8.05,.18,sandstone);
    for(let y of [F,U]){
      B(25,y+2.62,112.78,2.34,.64,.24,steel);
      B(25,y+2.29,112.76,1.91,.034,.2,warm);
      B(26.11,y+1.21,112.915,.108,.32,.079,steel);
      sign(y===U?'↓   SOUTH GALLERY':'↑   TOP PLAZA',25,y+2.63,112.914,2.18,.31)
    }
    B(25,U+3.21,111.54,2.65,.28,2.92,trim);
    // Light stone paving bands, concrete joint grid and iron drainage slots.
    const band=M(0xe4c9ae,'concrete',{normalScale:new T.Vector2(.17,.17)});
    for(let i=-2;i<=2;i++) {
      const x=i*10.01;
      const a=i*.079;
      B(x,U+.011,101.97,1.49,.019,27.52,band,a);
      for(let s of [-1,1])B(x+s*.78*cos(a),U+.014,101.97-s*.78*sin(a),.052,.021,27.5,trim,a);
    }
    for(let j=0;j<9;j++){
      const z=89.36+3.03*j;
      const gap=z>101&&z<111;
      B(gap?6:0,U+.009,z,gap?53.74:65.7,.013,.018,grout)
    }
    // Patio roof and open slats span two dining terraces on each side of the rock.
    for(const x of [-9.45,5.25]){
      for(let k of [-1,1])for(let t of [-1,1]){
        const u=x+5.14*k,z=120.54+3.63*t;
        wall(u,F,z,.143,4.07,.143,iron);
        B(u,F+.19,z,.316,.383,.308,trim)
      }
      for(let k of [-1,1]){
        B(x,F+4.08,120.54+3.65*k,10.61,.235,.18,iron);
        B(x+5.17*k,F+4.08,120.54,.142,.24,7.39,iron)
      }
      for(let i=0;i<43;i++)B(x-5.04+i*.24,F+4.14,120.54,.111,.128,7.31,iron,0,0,.23);
      for(let i=-2;i<=2;i++){
        B(x+2.1*i,F+3.95,120.5,.11,.192,7.23,iron);
        B(x+2.1*i,F+3.842,120.5,.08,.033,1.45,warm)
      }
    }
    // Dark plaza kiosk frames, slatted eaves and open service shelving.
    for(let x of [-14,0,14]){
      for(let s of [-1,1]){
        B(x+3.135*s,U+1.41,94.67,.132,2.82,3.07,iron);
        for(let i=0;i<11;i++)B(x+3.23*s,U+.171+i*.238,94.67,.069,.182,2.92,oak)
      }
      B(x,U+3.115,94.67,6.89,.204,3.56,iron);
      B(x,U+2.79,96.34,6.77,.102,.187,iron);
      B(x,U+2.7,96.25,6.36,.034,.09,warm);
      for(let i=-7;i<=7;i++)B(x+.426*i,U+3.26,94.66,.08,.085,3.61,iron);
    }
    // Sandstone belt courses, pale lintel, narrow hanging banners and uplights.
    for(let j=0;j<11;j++){
      const y=U+.333+j*.386;
      for(let i=0;i<36;i++){
        const a=i*tau/36;
        if(abs(a-p)<.52)continue;
        B(cx+4.58*sin(a),y,cz+4.58*cos(a),.812,.035,.046,trim,a)
      }
    }
    for(let i=0;i<3;i++){
      const a=2.67+i*.47;
      const x=cx+4.51*sin(a),z=cz+4.51*cos(a);
      B(x,U+4.94,z,.094,.86,.096,iron);
      B(x,U+5.36,z,.656,.4,.16,iron,a);
      B(x+.095*sin(a),U+5.37,z+.095*cos(a),.593,.342,.063,warm,a)
    }
    for(let s of [-1,1]){
      const x=cx+3.05*s,z=cz-3.855;
      B(x,U+3.81,z,.65,1.81,.074,M(0x97293d),-s*.25);
      for(const t of [-1,1])B(x,U+3.81+.91*t,z,.756,.062,.096,iron);
      sign('RED',x,U+4.26,z-.044,.535,.25,p-s*.25,'#982e3c');
      sign('ROCKS',x,U+3.94,z-.044,.585,.225,p-s*.25,'#982e3c');
      for(let i=0;i<3;i++)B(x,U+3.27+i*.09,z-.057,.37,.036,.018,paper,-s*.25)
    }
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
    visitorBath(-1);visitorBath(1);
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
    if(abs(x+19.45)<1.36&&within(z,-13.15,-5.47))return -4*clamp((-6.72-z)/6.4);
    if(abs(x)<=1.06&&within(z,-5.66,18.5)&&(z>=12||y<tunnelY(z)+1.38))return tunnelY(z);
    if(y< -1.8&&((within(x,-20.8,-15.5)&&within(z,-15.05,-12.9))||(abs(x)<15.86&&within(z,-21,-4.37-.017*x*x))))return -4;
    if(within(abs(x),24.98,37.1)&&within(z,-15,6.7)&&y>-.88)return 0;
    return null;
  });
  C.indoor((x,y,z)=>{
    if(abs(x)<1.1&&within(z,-5.66,12)&&y<tunnelY(z)+2.32)return 'Signature tunnel';
    if(abs(x+19.45)<1.38&&within(z,-14.99,-5.5)&&y<2.36)return 'Backstage';
    if(y<0&&within(z,-21,-4.37)&&within(x,-20.85,15.88)){
      if(z< -15.05)return x< -5.55?'Dressing Room 1':x<4.1?'Dressing Room 2':'Crew dining';
      return z< -11?'Backstage':'Signature tunnel'
    }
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
    // A side-stage doorway and enclosed flight descend to the backstage level.
    // Room arrangement follows the relationship in Denver's 2022 BOH diagram,
    // which is labelled NTS. The flight and corridor lengths are estimates.
    const D=-4, X=-19.45;
    for(const side of [-1,1]){
      wall(side*1.086,D,-4.29,.14,2.47,.69,tan);
      panel(marked,side*1.009,-2.89,-4.29,.68,2.24,-side*p/2);
    }
    B(0,-1.71,-4.24,2.17,.14,.63,iron);
    const plaster=M(0xd8bfa0,'',{roughness:.94}), runner=M(0x57514c,'ground'), enamel=M(0x763e32,'iron');
    const open=(a,b,z,m=plaster,h=3.12)=>wall((a+b)/2,D,z,b-a,h,.16,m);
    const label=(t,x,y,z,w=1.6,a=0)=>sign(t,x,y,z,w,.255,a,'#573629','#ffedd2');

    B(X,3.85,-5.69,3.29,4.35,.22,sandstone);
    for(const s of [-1,1]){
      wall(X+s*1.39,D,s===1?-9.28:-10.4,.22,9.96,s===1?7.44:9.68,sandstone);
      B(X+s*1.13,1.17,-5.56,.29,2.34,.22,iron);
      B(X+s*.963,1.12,-6.07,.087,2.24,1,enamel);
      L([X+s*.882,.8,-6.01],[X+s*.882,1.31,-6.01],.025,bronze);
      L([X+s*1.15,.91,-6.72],[X+s*1.15,-3.09,-13.12],.04,steel);
    }
    B(X,2.65,-5.61,2.63,.76,.26,iron);
    label('BACKSTAGE',X,2.66,-5.474,2.05);
    B(X,2.32,-5.45,1.55,.055,.086,warm);
    B(X,2.44,-10.26,2.68,.17,9.4,iron);
    slab(X,0,-6.14,2.65,1.15,tan);
    for(let i=0;i<24;i++){
      const z=-6.72-(i+.5)*6.4/24,h=-4*(i+1)/24;
      slab(X,h,z,2.61,6.4/24+.006,tan,.24);
      B(X,h+.004,z+.092,2.55,.009,.04,bronze)
    }
    for(let k=0;k<3;k++)B(X,2.32,-7-k*3,1.1,.066,.19,warm);
    slab(-2.52,D,-14.01,36.55,2.01,tan);
    slab(0,D,-12.7,31.5,16.55,tan);
    B(0,-.77,-12.8,31.54,.18,16.49,plaster);
    B(-17.34,-.77,-14,3.33,.18,2.14,plaster);

    open(-20.84,-11.64,-15.05);open(-9.86,-1.9,-15.05);
    open(-.24,7.33,-15.05);open(9.04,15.83,-15.05);
    open(-18.13,-15.5,-12.98);open(-15.83,15.83,-20.89);
    wall(15.77,D,-14,.16,3.16,2.2,plaster);
    for(const x of [-15.77,-5.55,4.11,15.77])wall(x,D,-17.96,.16,3.16,5.94,plaster);
    for(const [x,t] of [[-10.75,'DRESSING ROOM  1'],[-1.07,'DRESSING ROOM  2'],[8.18,'CREW DINING']]){
      B(x,-1.39,-15.05,1.93,.92,.16,plaster);
      for(const s of [-1,1])B(x+s*.794,-2.88,-15.03,.092,2.25,.22,dark);
      B(x+.71,-2.89,-15.62,.08,2.19,1.1,enamel);
      label(t,x,-1.55,-14.95,1.84)
    }
    label('SOUND BOOTH   →',X,-2.28,-14.958,2.12);
    // Sweeping former pit corridor, centered on the surviving under-seat stair.
    const arc=x=>-5.66-.017*x*x;
    for(let k=-15;k<15;k++){
      const a=arc(k),b=arc(k+1),rot=-Math.atan2(b-a,1);
      for(const off of [-1.16,1.16]){
        if((off>0&&k>=-1&&k<1)||(off<0&&(k< -12||k>=12)))continue;
        const z=(a+b)*.5+off;
        wall(k+.5,D,z,hypot(1,b-a)+.014,2.89,.14,tan,rot);
        if(off>0){
          panel(marked,k+.5,-2.75,z-.083,hypot(1,b-a)+.004,2.49,p+rot,(k+15)%5/5,1/5);
          for(let j=0;j<4;j++)L([k,-1.8-j*.065,a+.97],[k+1,-1.8-j*.065,b+.97],.024,j===2?bronze:iron)
        }
      }
      if(k%4===0)B(k,-1.46,a,1.38,.081,.153,warm,rot);
    }
    for(const s of [-1,1]){
      wall(s*15.76,D,-9.07,.16,3.16,8,plaster);
      open(s<0?-15.8:14.9,s<0?-14.9:15.8,-8.25);
      wall(s*12,D,-11.07,.15,3.1,3.57,plaster);
      B(s*14.21,-1.47,-9.59,1.23,.091,.22,warm);
      B(s*14.4,-1.35,-8.41,1.35,.34,.06,iron);
      label('TUNNEL',s*14.4,-1.35,-8.448,1.16,p)
    }
    open(-12,12,-12.88);
    for(let k=-4;k<=4;k++){
      B(k*3.26,-1.08,-14.03,1.68,.105,.29,warm);
      for(let j=0;j<3;j++)L([k*3.26-1.63,-1.12,-13.25-j*.12],[k*3.26+1.63,-1.12,-13.25-j*.12],.049,iron);
      if(k%2===0){
        B(k*3,-2.39,-12.977,1.64,1.13,.064,dark);
        panel(poster(Math.abs(k)),k*3,-2.39,-13.017,.73,1.03,p)
      }
    }
    // Lounge furniture and rock intrusions based on the venue guide, p. 23.
    const hide=M(0x292425,'',{roughness:.53}),linen=M(0xa38063,'ground');
    function sofa(x,z,m){
      shade(x,D,z,3.46,1.66);B(x,D+.24,z,2.85,.35,.9,m);
      for(let j=-1;j<=1;j++){
        B(x+j*.82,D+.46,z+.058,.805,.169,.71,m);
        B(x+j*.82,D+.75,z-.32,.806,.596,.235,m,0,-.098);
        B(x+j*.82,D+.996,z-.315,.796,.083,.18,m);
        C.sit(x+j*.82,D,z+.15,p)
      }
      for(let s of [-1,1])B(x+1.325*s,D+.59,z,.206,.42,.904,m);
      hit(x,z-.34,2.86,.24,D,D+.89);
    }
    for(const x of [-10.64,-.72]){
      slab(x,D+.031,-18,x< -5?9.95:9.51,5.67,runner,.045);
      sofa(x+1.12,-20.27,x< -5?hide:linen);
      B(x+1.23,-3.89,-20.74,6.74,.19,.06,dark);
      B(x+1.23,-1.21,-20.56,6.74,.25,.43,dark);
      for(let j=0;j<3;j++){
        const u=x-.32+j*1.41;
        B(u,-2.09,-20.73,.96,1.18,.082,dark);
        panel(poster(j+(x< -5?1:4)),u,-2.09,-20.678,.82,1.06);
        Y(u,-1.39,-20.48,.062,.064,.119,warm,10)
      }
      B(x+.85,D+.538,-18.51,.44,.024,.304,paper,.17);
      for(let i=0;i<2;i++)Y(x+1.42+i*.16,D+.62,-18.47,.046,.044,.2,green);
      Y(x-.96,D+.347,-18.75,.395,.398,.56,leather,24);shade(x-.96,D,-18.75,1.5,1.48);
      B(x+3.61,D+.82,-15.57,1.57,.1,.78,dark);
      B(x+3.61,D+1.69,-15.25,1.44,1.3,.05,shine);
      for(let j=0;j<6;j++)B(x+3.03+j*.235,D+2.46,-15.31,.095,.115,.144,warm);

      B(x+.93,D+.47,-18.47,1.81,.104,.94,oak);shade(x+.93,D,-18.47,2.83,1.72);
      hit(x+.93,-18.47,1.8,.95,D,D+.49);
      for(const s of [-1,1])B(x+.93+s*.76,D+.22,-18.47,.106,.44,.74,dark);
      for(let j=-2;j<=2;j++)B(x+j*1.97,-1,-18,.17,.28,5.78,dark);
      for(const z of [-16.2,-19.07])for(let j=-1;j<=1;j++)light(x+j*2,-1.09,z,.25);
      const u=x+4.46;
      B(u,-2.41,-18.02,.16,1.24,2.01,coal);
      B(u-.086,-2.41,-18.02,.014,1.1,1.89,shine);
      B(u-.14,-3.46,-18.02,.55,1.04,2.86,oak);
      B(u-.42,-3.23,-18.02,.073,.23,1.52,iron);
      for(let j=0;j<4;j++)Y(u-.2,-2.822,-17.12-j*.14,.045,.04,.197,glass,8);
      boulder(x-3.58,D,-19.49,1.72,2.25,1.5);boulder(x-3.82,D,-17.8,1.35,1.01,1.22)
    }
    boulder(-12.92,D,-20.14,1.47,1.19,1.1);
    for(let i=0;i<3;i++){
      const x=6.39+i*3.36;
      table(x,D,-18.03);light(x,-.89,-18.03,.81);
      B(x,-3.52,-20.44,3.31,.96,.71,oak);B(x,-3.008,-20.44,3.32,.079,.76,paper);
      panel(poster(i+2),x,-1.93,-20.79,.91,1.37)
    }
    label('STAGE',0,-2.39,-6.719,1.22);
  });
  district('Lower venue • guest services',0,0,-4,460,()=>{
    // North and south platforms. Keep a continuous public crosswalk at z=1.
    slab(31,0,-4.15,12,21.7,tan,.48);
    slab(-32.34,0,-4.15,9.32,21.7,tan,.48);
    slab(-25.16,0,-4.15,.32,21.7,tan,.48);
    slab(-26.5,0,-4.15,2.38,21.7,tan,.47);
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
  C.floor((x,z,y)=>{
    if(x<190||x>255||z< -171||z> -99)return null;
    const [u,v]=local(x,z);
    if(!within(v,-128.64,-105.36))return null;
    if(u<184.45&&abs(v+117)>1.79)return null;
    if(u<174)return null;
    if(u<181.49)return A-.675+.72*clamp((u-180.04)/1.44);
    if(u<205.77&&!(u>201.48&&y<A-1.2))return A+.045;
    if(u>=205.77&&u<211.69&&abs(v+110.62)<1.35)return A+.045-3.46*clamp((u-205.77)/5.92);
    return u<219?A-3.415:null;
  });
  placingPost=true;
  district('Trading Post • Pueblo Revival and cactus garden',218,A,-137,1050,()=>{
    const stucco=M(0xc97850,'concrete',{normalScale:new T.Vector2(.19,.19)}),
      navy=M(0x2f4f74),sage=M(0x879466),bloom=M(0xe6ba61),enamelFlag=M(0xb42c22);
    slab(193,A+.045,-117,17.1,23.46,tan,.45);
    // Front court at road grade. The store sits above a daylight basement.
    const G=A-.72,H=A-3.42;
    slab(178.23,G+.028,-117,6.56,3.12,tan,.18);
    slab(183,A+.045,-117,2.98,3.69,sandstone,.88);
    for(let i=0;i<4;i++){
      const y=G+.045+.18*(i+1);
      slab(180.23+i*.36,y,-117,.37,3.31,trim,.21);
      B(180.065+i*.36,y+.007,-117,.033,.01,3.24,bronze)
    }
    for(let s of [-1,1]){
      const z=-117+s*1.48;
      L([179.53,G+.86,z],[180,G+.86,z],.037,bronze);
      L([180,G+.86,z],[181.44,A+.86,z],.037,bronze);
      L([181.44,A+.86,z],[183.52,A+.86,z],.037,bronze);
      for(let x of [179.54,181.46,183.51])Y(x,(x<180?G:A)+.44,z,.033,.033,.88,bronze);
      // Low flagstone-edged native beds, mixed grasses, yucca and flowering shrubs.
      for(let i=0;i<17;i++){
        const x=175+i*.54,v=-117+s*(2.44+.3*sin(i*.53));
        B(x,G+.16,v,.525,.31,.34,sandstone,.14*cos(i*.5));
        B(x,G+.333,v,.54,.054,.39,trim,.14*cos(i*.5));
        for(let j=0;j<2;j++){
          const u=x+rnd()*.39,b=v+s*(.5+rnd()*2.65),size=.18+rnd()*.56;
          shade(u,G,b,1.09,1.04);
          for(let k=0;k<9;k++){
            const a=k*2.4,dx=cos(a)*size,dz=sin(a)*size;
            L([u,G+.06,b],[u+dx*.61,G+.17+size*rnd(),b+dz*.61],size*.092,k%2?green:sage,5);
            if(i%3===0)Y(u+dx*.61,G+.27+size*.51,b+dz*.61,.057,.024,.094,bloom,6)
          }
        }
      }
      C.tree(181.9,G,-117+s*7.6,7.1);C.tree(177.73,G,-117+s*10.81,5.6);
      for(let j of [2.01,8.21]){
        const u=j<4?184.14:185.46,v=-117+s*j;
        B(u,A+2.46,v,.36,.18,1.44,dark);
        B(u,A+.94,v,.41,.125,1.27,trim);
        for(let h of [1.29,1.81,2.16])B(u+.06,A+h,v,.045,.047,1.02,dark)
      }
      B(184.27,A+1.25,-117+s*3.94,.118,.37,.43,bronze);
      B(182.88,A+1.31,-117+s*1.29,.158,2.61,.166,dark);
      L([182.89,A+2.07,-117+s*1.29],[183.55,A+2.62,-117+s*1.29],.092,dark);
      B(184.33,A+2.62,-117+s*2,.24,.24,1.57,dark);
    }
    Y(178.55,G+4.28,-110.22,.032,.066,8.56,steel);
    Y(178.55,G+8.58,-110.22,.083,.083,.116,bronze);
    for(let i=0;i<16;i++){
      const z=-110.2+i*.099,dx=.125*sin(i*.53);
      for(let j=0;j<13;j++)B(178.55+dx,G+8.42-j*.068-i*.012,z,.019,.071,.111,i<7&&j<7?navy:j%2?paper:enamelFlag,-.52*cos(i*.53))
    }
    // Mission parapet with a rounded, stepped crest and open bell niche.
    const silhouette=new T.Shape();
    silhouette.moveTo(-5.09,7.93);
    silhouette.lineTo(-5.09,8.64);silhouette.quadraticCurveTo(-4.67,8.87,-4.2,8.64);
    silhouette.lineTo(-4.09,8.32);silhouette.lineTo(-2.72,8.32);
    silhouette.quadraticCurveTo(-2.45,8.99,-1.75,9.02);
    silhouette.quadraticCurveTo(-1.45,9.42,-1.04,9.46);
    silhouette.bezierCurveTo(-.65,10.45,.65,10.45,1.04,9.46);
    silhouette.quadraticCurveTo(1.45,9.42,1.75,9.02);
    silhouette.quadraticCurveTo(2.45,8.99,2.72,8.32);
    silhouette.lineTo(4.09,8.32);silhouette.lineTo(4.2,8.64);
    silhouette.quadraticCurveTo(4.67,8.87,5.09,8.64);silhouette.lineTo(5.09,7.93);silhouette.closePath();
    const hole=new T.Path();hole.moveTo(-.53,8.24);hole.lineTo(.53,8.24);hole.lineTo(.53,9.43);hole.lineTo(-.53,9.43);hole.closePath();silhouette.holes.push(hole);
    const crest=new T.Mesh(new T.ExtrudeGeometry(silhouette,{depth:.27,bevelSegments:3,bevelThickness:.046,bevelSize:.046}),stucco);
    crest.position.set(184.72,A,-117);crest.rotation.y=-p/2;crest.castShadow=crest.receiveShadow=true;group.add(crest);
    B(184.35,A+7.95,-117,.175,.16,1.32,dark);
    B(184.18,A+4.53,-117,.061,.043,1.13,dark);
    B(184.18,A+4.53,-117,.061,1.43,.043,dark);
    // Random-bond flagstone, latillas and round ponderosa log beams.
    const fs=document.createElement('canvas');fs.width=fs.height=512;
    const fc=fs.getContext('2d');fc.fillStyle='#c5aa91';fc.fillRect(0,0,512,512);
    for(let j=0;j<7;j++)for(let i=-1;i<=7;i++){
      const x=(i+.5*(j%2))*512/7,y=j*512/7,t=512/7;
      fc.fillStyle=['#996951','#ae7c62','#93644e','#a57457','#876352'][Math.floor(rnd()*5)];
      fc.beginPath();for(const [u,v] of [[3,8],[9,2],[t-6,2],[t-1,10],[t-2,t-6],[t-12,t-1],[7,t-2],[1,t-10]])fc.lineTo(x+u+rnd()*2,y+v+rnd()*2);
      fc.closePath();fc.fill()
    }
    const tex=new T.CanvasTexture(fs);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(5,7);
    slab(193,A+.048,-117,16.85,22.98,new T.MeshStandardMaterial({map:tex}),.012);
    for(let i=0;i<165;i++)L([185.1+i*.097,A+3.921,-128.45],[185.1+i*.097,A+3.921,-105.55],.052,i%3?oak:dark,6);
    for(let i=-5;i<=5;i++){
      L([184.87,A+3.77,-117+i*2.03],[201.4,A+3.77,-117+i*2.03],.164,dark,12);
      for(let x of [187.4,192.3,198.62])light(x,A+3.68,-117+i*2.03,.48)
    }
    // Both porch levels, thick log supports and carved knee braces.
    wall(193,H,-117,16.97,A-H,23.28,stucco);
    slab(204,H+.03,-117,5.52,22,trim,.28);
    for(let j=-4;j<=4;j++){
      const z=-117+j*2.57;
      for(let h of [H,A]){
        if((j===2||j===3)&&h===A)continue;
        if(h===H)Y(205.54,h+1.69,z,.141,.154,3.42,dark,14);
        B(205.54,h+3.19,z,.38,.22,1.07,oak);
        for(let k of [-1,1])L([205.54,h+2.69,z],[205.54,h+3.27,z+.58*k],.092,dark,7)
      }
      if(j%2===0){
        B(201.55,H+1.48,z,.144,1.81,1.42,dark);B(201.64,H+1.48,z,.079,1.67,1.24,shine);
        B(201.69,H+1.48,z,.034,1.67,.07,dark)
      }
    }
    for(let i=0;i<45;i++)L([201.45,A+3.37,-127.8+i*.49],[206.2,A+3.37,-127.8+i*.49],.089,oak,10);
    for(let i=0;i<20;i++){
      const x=205.77+(i+.5)*.296,y=A+.045-(i+1)*3.46/20;
      slab(x,y,-110.62,.303,2.74,oak,.16);
      for(let s of [-1,1])Y(x,y+.46,-110.62+s*1.29,.041,.041,.92,oak);
    }
    for(let s of [-1,1]){
      const z=-110.62+s*1.29;
      L([205.63,A+.98,z],[211.68,H+.98,z],.061,dark);
      hit(208.65,z,6,.085,H,A+1.02);
      fence(201.49,A,-117+s*10.84,205.69,-117+s*10.84,dark)
    }
    for(const [a,b] of [[-127.71,-111.96],[-109.27,-106.29]]){
      fence(205.57,A,a,205.57,b,dark);
      for(let z=a;z<b;z+=.265)Y(205.54,A+.556,z,.031,.031,1.06,oak,7);
      B(205.57,A+1.086,(a+b)/2,.156,.082,b-a,oak)
    }
    for(let i=-2;i<=2;i++){
      const z=-117+2.03*i;
      B(201.52,A+5.79,z,.143,1.89,1.23,dark);
      B(201.609,A+5.8,z,.046,1.68,1.063,shine);
      B(201.653,A+5.8,z,.056,1.72,.077,dark);
      B(201.654,A+6.12,z,.058,.061,1.09,dark)
    }
    for(let i=-4;i<=4;i++){
      const z=-117+i*2.54;
      B(205.53,A+3.241,z,.446,.225,.692,dark);
      if(i===2||i===3)continue;
      Y(205.53,A+1.71,z,.15,.155,3.371,oak,12)
    }
    for(let i=0;i<36;i++){
      const z=-127.58+i*.595,dy=.25*sin(i/4.5*p);
      L([205.92,A+3.21+dy,z],[205.92,A+3.21+.25*sin((i+1)/4.5*p),z+.595],.016,iron,6);
      Y(205.92,A+3.124+dy,z,.033,.062,.138,warm,8)
    }
    for(const z of [-119.52,-114.48]){
      B(201.6,H+1.269,z,.186,2.52,1.45,dark);
      B(201.71,H+1.61,z,.051,1.32,1.162,shine);
      B(201.744,H+1.61,z,.062,1.33,.039,dark);
      B(201.744,H+1.61,z,.062,.039,1.167,dark);
      B(201.752,H+1.01,z+.48,.102,.254,.052,bronze)
    }
    // Rear gift counter, garment rails, postcard shelves, sale bins and folded shirts.
    for(const s of [-1,1]){
      const z=-117+s*8.87;
      for(let i=0;i<4;i++){
        const x=188+i*3.47;
        B(x,A+1.05,z,2.48,.089,.81,oak);
        B(x,A+.53,z,2.35,1,.71,dark);shade(x,A,z,3.61,1.58);
        hit(x,z,2.47,.82,A,A+1.15);
        for(let j=0;j<5;j++)for(let k=0;k<3+i%2;k++)B(x-.92+.46*j,A+1.145+k*.066,z,.404,.064,.59,[paper,green,navy,sage,enamelFlag][(j+i)%5]);
      }
      for(let j=0;j<8;j++){
        const x=186.95+j*1.91;
        for(let i=0;i<3;i++)B(x,A+1.31+i*.49,-117+s*11.25,1.91,.066,.43,oak);
        for(let i=0;i<4;i++)Y(x-.58+i*.37,A+1.48,-117+s*11.18,.084,.094,.257,[paper,sage,green,trim][i],10)
      }
    }
    counter(198.84,A,-110.9,4.01,'TRADING POST','GIFTS    •    PRINTS',4,true);

    slab(203.5,A+.045,-117,4.1,22,oak,.41);
    // Central mission bell, stepped front parapet, projecting vigas.
    for(let k of [-1,1]){
      wall(184.59,A,-117+k*3.15,.3,7.96,3.84,stucco);
      wall(185.92,A,-117+k*8.36,.3,4.83,6.66,stucco);
      wall(193.7,A,-117+k*11.6,15.65,4.88,.25,stucco);
      wall(185.24,A,-117+k*5.08,1.66,5,.25,stucco);
      wall(201.36,A,-117+k*6.52,.28,4.84,9.96,stucco);
      for(let j of [2.01,8.21]){
        const x=j<5?184.39:185.73,z=-117+j*k;
        B(x,A+1.69,z,.17,1.49,1.03,dark);
        B(x-.1,A+1.69,z,.09,1.27,.82,shine);
        B(x-.15,A+1.69,z,.035,1.28,.056,dark);
        B(x-.14,A+1.58,z,.051,.07,.85,dark);
      }
      for(let j=5;j<11;j++){
        const z=-117+k*(.45+j*1.01);
        L([185.41,A+4.1,z],[186.3,A+4.1,z],.091,dark,12);
      }
      for(let j=0;j<13;j++)L([185.6+j*1.21,A+7.27,-117+k*4.79],[185.6+j*1.21,A+7.27,-117+k*5.41],.113,dark,10)
    }
    B(184.59,A+5.27,-117,.31,5.45,2.55,stucco);
    Y(184.56,A+8.87,-117,.16,.356,.55,bronze,18);Y(184.56,A+9.34,-117,.045,.045,.59,iron);
    Y(184.56,A+8.56,-117,.055,.065,.084,bronze);
    B(184.36,A+6.64,-117,.19,.53,5.89,dark);sign('RED ROCKS TRADING POST',184.25,A+6.64,-117,5.77,.478,-p/2);
    B(184.36,A+4.47,-117,.142,1.65,1.26,dark);B(184.27,A+4.47,-117,.046,1.44,1.05,shine);
    B(183.75,A+2.76,-117,1.79,.12,3.84,oak);
    for(let i=-2;i<=2;i++)L([182.52,A+2.62,-117+i*.77],[184.48,A+2.62,-117+i*.77],.091,dark,12);
    B(193.1,A+4.08,-117,16.51,.27,23.04,oak);
    B(193,A+6.11,-117,16.6,3.84,10.15,stucco);B(193,A+8.04,-117,16.82,.083,10.19,trim);
    B(201.37,A+3.38,-117,.31,1.42,3.17,stucco);
    B(203.57,A+3.57,-117,4.4,.26,21.81,dark);

    for(let s of [-1,1]) {
      // Garment stands face the central aisle, with hanging shirts and folded stock.
      for(let x of [188.5,197.62]){
        const z=-117+s*3.5;
        for(let side of [-1,1])Y(x+side*1.21,A+.938,z,.033,.037,1.77,iron);
        L([x-1.21,A+1.821,z],[x+1.21,A+1.821,z],.035,iron);
        for(let i=0;i<12;i++){
          const u=x-1.05+i*.191,m=[paper,navy,enamelFlag,sage,dark][(i+Math.round(x))%5];
          B(u,A+1.293,z,.093,.674,.48,m,.24);
          for(let side of [-1,1])B(u,A+1.464,z+side*.242,.131,.272,.205,m,.24,side*.43);
          L([u,A+1.63,z],[u,A+1.821,z],.011,steel,5)
        }
        hit(x,z,2.54,.67,A,A+1.91);shade(x,A,z,3.66,1.36)
      }
      rack(193,A,-117+s*6.22,7);cabinet(193,A,-117+s*2.04);
      for(let j=0;j<4;j++)panel(poster(j+(s>0?4:0)),187.85+j*3.59,A+1.98,-117+s*11.46,1.85,2.7,s>0?p:0);
      bench(203.24,A,s>0?-108.16:-120.83);
    }
    sign('RED ROCKS   /   1931',193,A+2.94,-110.69,4.15,.54,p);
    for(let k of [-1,1]){
      B(184.38,A+1.27,-117+1.203*k,.144,2.54,.098,dark);
      B(185,A+1.27,-117+1.218*k,1.21,2.53,.075,dark);
      B(185,A+1.62,-117+1.153*k,.92,1.42,.053,shine);
      L([185.42,A+.9,-117+1.04*k],[185.42,A+1.42,-117+1.04*k],.025,bronze);
    }
    slab(212,H+.005,-117,14.7,23.26,M(0x79924a,'grass'),.24);
    for(let s of [-1,1]){
      wall(211.57,H,-117+11.57*s,15.61,1.07,.31,sandstone);
      B(211.57,H+1.095,-117+11.57*s,15.76,.113,.38,trim)
    }
    // Rear garden and picnic furniture.
    for(let z of [-125,-107.65]){
      B(212,H+.783,z,2.41,.095,1.02,oak);
      for(let s of [-1,1]){
        B(212,H+.46,z+s*.84,2.46,.098,.31,oak);
        B(212+s*.84,H+.398,z,.123,.74,1.85,dark);
        const [u,v]=post(212,z+s*.84);C.sit(u,H,v,(s>0?0:p)-.68)
      }
      hit(212,z,2.44,.96,H,H+.91);shade(212,H,z,3.65,2.84);
      C.tree(216,H,z,6.4);C.tree(209,H,z+2.47,5)
    }
  });
  placingPost=false;
  const [ox,oz]=post(0,0);
  group.position.set(ox,0,oz);group.rotation.y=-.68;
  C.point('Upper plaza view',-19.29,U,100.96,8,U+1.29,99.25,'Look south across the plaza toward Ship Rock. The round Visitor Center entrance is to the north.');
  C.point('South elevator',25,U,114.88,25,U+1.4,110.6,'Enter the lift to descend to the south gallery. Its motion and position are estimated.');
  C.point('North stage restroom',-32.31,0,-8.35,-31.5,1.28,-12.93,'A lower facility by North Concessions.');
  C.point('South stage restroom',32.31,0,-8.35,33,1.28,-12.93,'A lower facility by the South Ramp.');
  C.point('Top Plaza',-5.64,U,90.98,-5,15.5,28,'The visitor center is beneath this roof. Use the round stair lobby at the north end or follow the outdoor stairs down to the west terrace.');
  C.point('Visitor Center',-23.25,U,95.85,-23.98,U+2.17,104,'Enter the round tower and descend the stairs. The lift on the right moves when you stand inside. Interior geometry is estimated.');
  C.point('Red Rocks Museum',-1.4,F,95.62,0,F+1.67,88.5,'An illustrated chronology and original interpretive panels stand in for the rotating collections. Walk through the central aisle to Music Alley.');
  C.point('Music Alley',-13,F,101.84,-8,F+1.58,98.55,'A study of the listening stations and performance displays. The simulated exhibits do not play archive footage.');
  C.point('Ship Rock Grille',2.26,F,113.88,9.33,F+1.77,104.3,'The dining room has a curved mosaic, green chairs, and a sandstone outcrop at the patio. The tile artwork and seating arrangement are interpretations.');
  C.point('Row 71 terrace',-10.57,F,120.41,-23,F+1.75,122,'The lower terrace connects the visitor center to the two outside staircases. The patio layout is approximate.');
  C.point('Visitor restrooms',-25.71,F,100.32,-25.4,F+1.69,93.17,'The visitor center has facilities at both ends. Individual fixture layouts are approximate.');
  C.point('North Concessions',-31.91,0,.95,-31.91,1.64,-4.3,'The north entrance serves the stage level. Walk around the stall to reach the restroom.');
  C.point('South concessions',30.83,0,.94,30.91,1.58,-4.25,'Food stands mark the south approach. This is an interpretation of the 6400 and Birdcall locations.');
  C.point('Signature tunnel',0,-4,-4.49,0,-.31,5.74,'The historic backstage passage reaches the sound booth. The public does not normally have access. Its approach and dimensions are estimated. Marks are original drawings.');
  C.point('Tunnel entrance',-19.45,0,-3.07,-19.45,1.18,-6.85,'The side-stage doorway leads down to the backstage rooms. Turn left at the foot of the stairs, then left along the curved passage to the sound booth. This route is estimated.');
  C.point('Green room',-10.74,-4,-15.94,-11.35,-2.68,-19.7,'Dressing Room 1 beneath the stage. The rock, sofas, coffee table and TV are based on dressing room photographs. The precise floor plan is estimated.');
  C.point('Backstage',-18.94,-4,-14.03,-8.88,-2.6,-14,'The corridor connects the under-stage rooms, crew dining and the curved passage to the sound booth. The upper restaurant is in the Visitor Center.');
  C.point('Dressing Room 2',-.97,-4,-16.02,-1.34,-2.65,-19.6,'The adjacent lounge has a second rock outcrop. Room relationships and furnishings are interpreted.');
  C.point('Crew dining',8.22,-4,-15.85,10.09,-2.89,-18.79,'This is the modeled backstage dining area. Ship Rock Grille is upstairs at the opposite end of the amphitheatre.');
  const [sx,sz]=post(174,-117),[dx,dz]=post(184.6,-117);
  function visitPost(name,u,v,y,a,b,h,info){
    const [x,z]=post(u,v),[dx,dz]=post(a,b);
    C.point(name,x,y,z,dx,h,dz,info)
  }
  visitPost('Trading Post shop',186,-117,A+.045,195,-120,A+1.52,'Walk the central aisle under the log ceiling, then step onto the covered porch.');
  visitPost('Trading Post lawn',217.6,-117.1,A-3.415,201,-117,A+.92,'The rear porch overlooks the lawn. The garden, porch stairs and merchandise are interpretations.');
  C.point('Trading Post',sx,A-.675,sz,dx,A+3.78,dz,'W. R. Rosche designed the Pueblo Revival Trading Post, which opened in 1931. The souvenir shop, porch and cactus garden are interpretations.');
}
