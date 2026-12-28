import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve('.');
const srv=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname;
    const file=resolve('.'+(path==='/'?'/index.html':path));
    if(!file.startsWith(root+sep))throw Error();
    const types={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.jpg':'image/jpeg'};
    res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');
    res.end(await readFile(file));
  }catch{res.writeHead(404);res.end()}
});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:824,height:548}});
  const issues=[];
  page.on('pageerror',e=>issues.push(e.stack));
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,900))});
  page.on('response',r=>{if(!r.ok())issues.push(r.status()+' '+r.url())});
  await page.goto('http://127.0.0.1:'+srv.address().port+'/?gl=1&manual&inspect',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.pp&&document.querySelector('#load').hidden||document.querySelector('#load button'),null,{timeout:120000});
  assert.deepEqual(issues,[]);
  const checks=await page.evaluate(async()=>{
    const {C,nav,state,camera}=window.pp;
    const report=(await import('../tests/campus.mjs')).testCampus(C);
    const plaza=(await import('../tests/plaza.mjs')).testPlaza(C);
    const failures=[];let seats=0,stairs=0;
    const check=(p,key)=>{const [x,y,z]=p,level=C.ground(x,z,y);
      if(C.hits(x,y,z)||Math.abs(level-y)>.68||!Number.isFinite(level))failures.push([key,x,y,z,level])
    };
    for(let i=1;i<=70;i++){
      for(let u of [.03,.14,.32,.5,.68,.86,.97]){check(C.seat(i,u),'row '+i);seats++}
      for(let s of [-1,1])for(let n=0;n<4;n++){check(C.aisle(i+n/4,s),'stair '+i);stairs++}
    }
    for(const pt of C.points){if(!pt.fly)check([pt.x,pt.y,pt.z],pt.name);nav.go(pt)}
    for(let k=0;k<4;k++){
      nav.tour(k);for(let j=0;j<20;j++)nav.step(.06);
      if(!Number.isFinite(camera.position.x))failures.push('tour '+k)
    }
    for(let k=0;k<8;k++){
      state.stage=k;state.people=k%7;
      for(const fn of C.frames)fn(.016,k,camera,state)
    }
    state.people=0;nav.reset();
    return {report,plaza,seats,stairs,stops:C.points.length,failures}
  });
  console.log(JSON.stringify(checks));assert.deepEqual(checks.failures,[]);assert.ok(checks.report.passed);
  await page.evaluate(async()=>{
    const click=k=>document.querySelector(k).click();
    for(const id of ['conditions','settings','help','locations','map','sound']){
      click('#'+id);if(document.querySelector('#panel').hidden)throw Error('Panel '+id);
      click('#close')
    }
    for(const k of ['Seats','Tour','Photo','Walk','Drone'])click('[data-kind="'+k+'"]');
    click('#home');const {state,nav,camera,C}=pp;
    click('#map');
    const south=[...document.querySelectorAll('#body button')].find(b=>b.textContent==='South lots');
    south.click();
    const names=[...document.querySelectorAll('#body .list button')].map(b=>b.textContent);
    for(const a of ['Upper South Lot','Lower South Lot 1','Lower South Lot 2','Trading Post','South Ramp']){
      if(!names.some(n=>n.startsWith(a)))throw Error('Missing south label '+a)
    }
    click('#close');
    const before=state.fov,visit=name=>nav.go(C.points.find(p=>p.name===name));
    visit('Denver skyline');
    const distance=Math.hypot(nav.last.u-camera.position.x,nav.last.w-camera.position.z);
    if(state.fov!==5||distance<20000||distance>21000||camera.far<distance)throw Error('Downtown view');
    const city=pp.scene.getObjectByName('Downtown Denver • 2020 USGS 3DEP');
    city.geometry.computeBoundingBox();
    const box=city.geometry.boundingBox;
    if(box.max.y< -160||box.max.y> -134||box.max.z> -18500||box.min.z< -21800)throw Error('City bounds');
    visit('Tunnel entrance');
    if(state.fov!==before)throw Error('Telephoto lens did not reset');
    nav.keys.add('KeyW');for(let i=0;i<298;i++)nav.step(.016);nav.keys.clear();
    if(camera.position.z> -12.45||camera.position.y> -1.5)throw Error('Tunnel stairs');
    click('#home');
    visit('South elevator');
    const advance=n=>{for(let i=0;i<n;i++){nav.step(.016);for(const fn of C.frames)fn(.016,i*.016,camera,state)}};
    nav.keys.add('KeyW');advance(92);nav.keys.clear();advance(350);
    if(Math.abs(C.feet-25.68)>.05)throw Error('South lift down '+C.feet);
    nav.keys.add('KeyS');advance(81);nav.keys.clear();advance(40);
    nav.keys.add('KeyW');advance(80);nav.keys.clear();advance(350);
    if(Math.abs(C.feet-30.48)>.05)throw Error('South lift return '+C.feet);
    click('#home');
    const start=camera.position.clone();nav.keys.add('KeyW');for(let i=0;i<15;i++)nav.step(.015);nav.keys.clear();
    if(camera.position.distanceTo(start)<.5)throw Error('No motion');
    click('[data-kind="Seats"]');let input=document.querySelector('#row');input.value=70;input.oninput();
    if(state.row!==70||C.mode!=='Seats')throw Error('Seat selection');
    state.quality=0;state.stage=2;state.weather=6;state.aperture=.3;
    pp.draw(performance.now());
    // Force shader compilation and completion in headless mode.
    const gl=pp.renderer.getContext();gl.finish();
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error');
  });
  assert.deepEqual(issues,[]);console.log('Navigation, scene modes, panels and WebGL rendering passed.');
}finally{await browser.close();srv.close()}
