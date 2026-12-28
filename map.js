// Map the 3D geometry onto a north-up plan in the park's local metre frame.
export function venueMap(C,cam,nav,canvas,choose,closeUp){
  const ctx=canvas.getContext('2d'),root=canvas.getBoundingClientRect();
  const w=root.width,h=root.height;canvas.width=w*2;canvas.height=h*2;ctx.scale(2,2);
  const {abs,max,min,hypot}=Math,angle=15*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const coords=(x,z)=>[x*s-z*c,x*c+z*s];
  const dims=closeUp?[[...coords(0,43),0],[...coords(102,60),0]]:C.routes.filter(r=>r.type==='lot').flatMap(r=>r.points.map(([x,,z])=>coords(x,z)));
  const xs=dims.map(d=>d[0]),ys=dims.map(d=>d[1]);
  const cx=closeUp?-45:(max(...xs)+min(...xs))/2,cy=closeUp?14:(max(...ys)+min(...ys))/2;
  const unit=closeUp?min((w-24)/209,(h-24)/176):min((w-45)/(max(...xs)-min(...xs)),(h-47)/(max(...ys)-min(...ys)));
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
  for(let s of [-1,1])shape([[42*s,0,-5],[65*s,0,8],[84*s,0,91],[56*s,0,107],[44*s,0,79],[42*s,0,-5]],'#d69165',1,'#8f4b34');
  for(let j=1;j<=70;j+=2)shape([0,.25,.5,.75,1].map(u=>C.seat(j,u)),'#ffdcb8',max(.64,unit*1.22));
  shape([[-31,0,88],[31,0,88],[31,0,116],[-31,0,116]],'#d1b495',1,'#776356');
  shape([[-15,0,0],[15,0,0],[15,0,-21],[-15,0,-21]],'#efb486',1,'#965e44');
  const pins=[],labels=[];let index=0;
  function dot(x,y,r,col){ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=col;ctx.fill()}
  ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  const picks=C.points.filter(p=>!p.fly&&(!closeUp?/Lot|Trading Post|Top Plaza|Box Office|Overlook/.test(p.name):!/Lot|terrace|restrooms|Trading|Rock Ridge|Row 43|Music Alley/.test(p.name)));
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
  const dist=closeUp?25:200;
  ctx.fillRect(15,h-14,dist*unit,2);ctx.fillText(dist+' m',15+dist*unit/2,h-24);
  canvas.onpointerdown=e=>{
    const r=canvas.getBoundingClientRect();const x=e.clientX-r.x,y=e.clientY-r.y;
    const closest=pins.sort((a,b)=>hypot(x-a.x,y-a.y)-hypot(x-b.x,y-b.y))[0];
    if(closest&&hypot(x-closest.x,y-closest.y)<21)choose(closest.p)
  };
  return labels
}
