// Map the 3D geometry onto a north-up plan in the park's local metre frame.
export function venueMap(C,cam,nav,canvas,choose,scope){
  const closeUp=scope==='Venue',south=scope==='South lots';
  const ctx=canvas.getContext('2d'),root=canvas.getBoundingClientRect();
  const w=root.width,h=root.height;canvas.width=w*2;canvas.height=h*2;ctx.scale(2,2);
  const {abs,max,min,hypot}=Math,angle=15*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const coords=(x,z)=>[x*s-z*c,x*c+z*s];
  const dims=closeUp?[[...coords(0,43),0],[...coords(102,60),0]]:C.routes.filter(r=>r.type==='lot'&&(!south||r.name.includes('South'))).flatMap(r=>r.points.map(([x,,z])=>coords(x,z)));
  if(south)dims.push(coords(87,-4),coords(215,-139));
  const xs=dims.map(d=>d[0]),ys=dims.map(d=>d[1]);
  const cx=closeUp?-45:(max(...xs)+min(...xs))/2,cy=closeUp?14:(max(...ys)+min(...ys))/2;
  const unit=closeUp?min((w-24)/209,(h-24)/176):min((w-(south?66:45))/(max(...xs)-min(...xs)),(h-(south?68:47))/(max(...ys)-min(...ys)));
  const project=(x,z)=>{const [a,b]=coords(x,z);return [w*.5+(a-cx)*unit,h*.5+(b-cy)*unit]};
  ctx.fillStyle='#333931';ctx.fillRect(0,0,w,h);
  // Hypsometric tint from the rendered elevation field.
  for(let i=0;i<w;i+=4)for(let j=0;j<h;j+=4){
    let e=cx+(i-w/2)/unit,n=cy+(j-h/2)/unit;
    let t=C.terrain(s*e+c*n,-c*e+s*n);
    ctx.fillStyle='hsla(72,18%,'+max(9,min(40,18+t*.068))+'%,.77)';
    ctx.fillRect(i,j,4,4)
  }
  function shape(points,stroke,width,fill){
    ctx.beginPath();for(const [x,,z] of points)ctx.lineTo(...project(x,z));
    if(fill){ctx.fillStyle=fill;ctx.fill()}ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()
  }
  for(const r of C.routes)if(r.type!=='lot')shape(r.points,r.type==='road'?'#918c7b':'#cebea0',r.type==='road'?max(1.8,unit*4):max(.8,unit*1.4));
  for(const r of C.routes)if(r.type==='lot')shape(r.points,'#e2b68d',1.15,'#b47950');
  if(south)for(const r of C.routes)if(['Lower South trail','Trading Post connection','South Ramp'].includes(r.name))shape(r.points,'#ffce73',2.5);
  shape([[184,-129],[202,-129],[202,-105],[184,-105],[184,-129]].map(([u,v])=>{const [x,z]=C.postPosition(u,v);return [x,0,z]}),'#fff1bb',1.5,'#cb7146');
  for(let s of [-1,1])shape([[42*s,0,-5],[65*s,0,8],[84*s,0,91],[56*s,0,107],[44*s,0,79],[42*s,0,-5]],'#d69165',1,'#8f4b34');
  for(let j=1;j<=70;j+=2)shape([0,.25,.5,.75,1].map(u=>C.seat(j,u)),'#ffdcb8',max(.64,unit*1.22));
  shape([[-31,0,88],[31,0,88],[31,0,116],[-31,0,116]],'#d1b495',1,'#776356');
  shape([[-15,0,0],[15,0,0],[15,0,-21],[-15,0,-21]],'#efb486',1,'#965e44');
  const pins=[],labels=[];let index=0;
  function dot(x,y,r,col){ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=col;ctx.fill()}
  ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  if(south)for(const [name,text,u,v] of [
    ['Upper South Lot','Upper South',313,155],['Lower South Lot 1','Lower South 1',377,-302],
    ['Lower South Lot 2','Lower South 2',535,-390],['Trading Post','Trading Post',218,-137],['South Ramp','South Ramp',144,17]
  ]){
    const p=C.points.find(a=>a.name===name),[x0,y0]=project(u,v),r=ctx.measureText(text).width*.5+6;
    let x=min(w-r-4,max(r+4,x0)),y=y0-14;
    while(pins.some(a=>abs(x-a.x)<r+a.r+3&&abs(y-a.y)<24))y+=24;
    ctx.fillStyle='#261e19';ctx.beginPath();ctx.roundRect(x-r,y-10,r*2,20,5);ctx.fill();
    ctx.fillStyle='#ffe1ad';ctx.fillText(text,x,y+.5);dot(x0,y0,2.4,'#ffcf79');
    pins.push({p,x,y,r});labels.push(p)
  }
  const picks=south?[]:C.points.filter(p=>!p.fly&&(!closeUp?/Lot|^Trading Post$|Top Plaza|Box Office|Overlook|Rock Ridge/.test(p.name):/^(Tunnel entrance|North Concessions|South concessions|On stage|Front of house|North stairs|South stairs|Top Plaza|Visitor Center|South elevator|Ship Rock Grille|Red Rocks Museum|Denver skyline)$/.test(p.name)));
  for(const p of picks){
    let [x,y]=project(p.x,p.z);
    if(x<0||x>w||y<0||y>h)continue;
    for(let k=0;k<16&&pins.some(a=>hypot(x-a.x,y-a.y)<22);k++){
      const [x0,y0]=project(p.x,p.z);
      x=x0+Math.cos(k*2.4)*(23+1.6*k);y=y0+Math.sin(k*2.4)*(23+1.6*k)
    }
    pins.push({p,x,y});dot(x,y,11,'#261e19');dot(x,y,9.4,'#fbdaba');
    ctx.fillStyle='#2d251e';ctx.fillText(++index,x,y);
    labels.push(p)
  }
  const [a,b]=project(cam.position.x,cam.position.z);
  if(a>0&&a<w&&b>0&&b<h){
    ctx.save();ctx.translate(a,b);ctx.rotate(nav.yaw+Math.PI*.417);
    ctx.fillStyle='#6de1ee';ctx.strokeStyle='#151f23';ctx.lineWidth=1.55;
    ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(7,8);ctx.lineTo(0,4);ctx.lineTo(-7,8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
  }
  ctx.fillStyle='#fff5e8';ctx.fillText('N',w-20,18);
  const dist=closeUp?25:south?100:200;
  ctx.fillRect(15,h-14,dist*unit,2);ctx.fillText(dist+' m',15+dist*unit/2,h-24);
  canvas.onpointerdown=e=>{
    const r=canvas.getBoundingClientRect();const x=e.clientX-r.x,y=e.clientY-r.y;
    const tag=pins.find(a=>a.r&&abs(x-a.x)<=a.r&&abs(y-a.y)<12);
    if(tag){choose(tag.p);return}
    const closest=pins.sort((a,b)=>hypot(x-a.x,y-a.y)-hypot(x-b.x,y-b.y))[0];
    if(closest&&hypot(x-closest.x,y-closest.y)<21)choose(closest.p)
  };
  return labels
}
