import {venueMap} from './map.js';
const icons={
 Walk:'M13 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3ZM6 12l1-4 5-2 3 5 4 1m-7-6-2 8 5 3 1 5m-6-8-2 5-4 2',
 Drone:'M3 11 21 3l-8 18-2-8-8-2Z',
 Tour:'M4 6v12a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3ZM10 8l6 4-6 4V8Z',
 Seats:'M4 14h16v4H4zm2 4v3m12-3v3M5 11V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v5',
 Photo:'M2 9a2 2 0 0 1 2-2h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
 muted:'M11 4 6 9H3v6h3l5 5zM16 10l5 5m0-5-5 5',
 audio:'M11 4 6 9H3v6h3l5 5zM15 8q4 4 0 8m3-11q7 7 0 14',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5m-2 7a5 5 0 1 0-10 0 5 5 0 1 0 10 0',
 settings:'M3 6h3m4 0h11M3 18h3m4 0h11M3 12h11m4 0h3M10 6A2 2 0 1 1 6 6a2 2 0 1 1 4 0Zm8 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-8 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 full:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5', down:'M6 9l6 6 6-6', x:'M5 5l14 14M19 5 5 19',
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
 pin:'M19 10c0 5-7 12-7 12s-7-7-7-12a7 7 0 1 1 14 0Zm-4 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'
};
const $=id=>document.getElementById(id);
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
const modes=['Walk','Drone','Tour','Seats','Photo'];
const weather=['Clear','Partly cloudy','Overcast','Rain','Thunderstorm','Light snow','Heavy snow','Fog','Windy'];
const stages=['Empty','Acoustic','Rock band','Electronic','Orchestra','Comedy','Load-in','Teardown'];
const people=['Empty park','Day visitors','Fitness','Tourists','Concert arrival','Full concert','Departure'];
const format=h=>{let t=Math.round(h*60)%1440;return (Math.floor(t/60)%12||12)+':'+String(t%60).padStart(2,'0')+(t>=720?' PM':' AM')};
export function interfaceUI(C,nav,camera,{sounds,capture,gpu,refresh}){
  const S=C.state,body=$('body'),panel=$('panel');
  let key='',tipTimer,scope='Park',mostRecent='',lastPlace=null;
  document.querySelectorAll('[data-ico]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.ico)));
  function note(t,ms=3000){
    clearTimeout(tipTimer);$('tip').textContent=t;tipTimer=setTimeout(()=>$('tip').textContent='',ms)
  }
  function close(){panel.hidden=true;document.body.classList.remove('open');key=''}
  function hide(){let h=$('ui').hidden=!$('ui').hidden;$('show').hidden=!h;$('touch').hidden=h||!matchMedia('(pointer:coarse)').matches}
  function open(k,title){
    key=k;panel.hidden=false;document.body.classList.add('open');panel.classList.toggle('wide',k==='map');
    panel.querySelector('h2').textContent=title;body.replaceChildren();body.scrollTop=0;
  }
  function el(tag,text='',cls='',parent=body){
    const e=document.createElement(tag);e.textContent=text;e.className=cls;parent.append(e);return e
  }
  function button(t,action,parent=body,cls='soft'){
    const e=el('button',t,cls,parent);e.onclick=()=>{e.blur();action()};return e
  }
  function select(t,prop,values,fn){
    const wrap=el('label','','row');el('span',t,'',wrap).style.minWidth='34%';
    const e=el('select','','',wrap);e.id=prop;values.forEach((a,i)=>e.add(new Option(a,i)));
    e.value=S[prop];e.onchange=()=>{S[prop]=Number(e.value);fn?.(S[prop]);refresh()};return e
  }
  function range(t,prop,min,max,step,fmt,fn,src=S){
    const wrap=el('label','','range'),r=el('span','','value',wrap);el('span',t,'',r);
    const output=el('output',fmt(src[prop]),'',r);output.id='out-'+prop;
    const v=el('input','','',wrap);Object.assign(v,{type:'range',id:prop,min,max,step,value:src[prop]});
    v.oninput=()=>{src[prop]=+v.value;output.textContent=fmt(src[prop]);fn?.(+v.value)};return v
  }
  function check(t,prop,fn){
    const line=el('label',t,'row');const c=el('input','','',line);c.type='checkbox';c.checked=S[prop];
    c.onchange=()=>{S[prop]=c.checked;fn?.(c.checked);refresh()}
  }
  function pair(){return el('div','','pair')}
  const heading=t=>el('h3',t),para=t=>el('p',t);
  function choose(p){nav.go(p);close();note(p.name==='Denver skyline'?'Downtown Denver   ·   20.5 km   ·   Scroll to zoom':p.name,2300)}
  function list(pts,number=false){
    const wrap=el('div','','list');
    pts.forEach((p,i)=>{
      const b=button((number?i+1+'   ':'')+p.name,()=>choose(p),wrap,mostRecent===p.name?'active':'');
      if(!number)b.insertAdjacentHTML('afterbegin',icon(p.fly?'Drone':'pin'));
      const q=camera.position,d=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);el('span',d>1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m','',b)
    })
  }
  function locations(){
    open('locations','Explore the park');
    if(lastPlace)para(lastPlace.info);
    const search=el('input');search.placeholder='Find a location';search.type='search';search.setAttribute('aria-label','Find a location');
    const all=C.points;
    const byName=new Map(all.map(p=>[p.name,p]));
    function take(...names){return names.map(name=>{const pt=byName.get(name);byName.delete(name);return pt}).filter(Boolean)}
    const groups=[
      ['Stage & backstage',take('Tunnel entrance','Backstage','Green room','Dressing Room 2','Crew dining','Signature tunnel','Front of house','On stage')],
      ['Trading Post',take('Trading Post','Trading Post shop','Trading Post lawn')],
      ['Upper plaza & visitor center',take('Upper plaza view','Top Plaza','Visitor Center','South elevator','Ship Rock Grille','Row 71 terrace','Red Rocks Museum','Music Alley','Denver skyline')],
      ['Restrooms',take('Visitor restrooms','North women’s restroom','South women’s restroom','North men’s restroom','South men’s restroom','North family room','South family room','North stage restroom','South stage restroom')],
      ['Amphitheatre',take('Amphitheatre','Row 43','North stairs','South stairs','North Concessions','South concessions')],
      ['Park & parking',take('Rock Ridge Tunnel','South lots overlook','Upper South Lot','Lower South Lot 1','Lower South Lot 2')]
    ];
    groups.at(-1)[1].push(...[...byName.values()].filter(p=>!p.fly));
    groups.push(['Aerial views',[...byName.values()].filter(p=>p.fly)]);
    function show(){
      while(search.nextSibling)search.nextSibling.remove();
      for(const [t,pts] of groups){
        const q=search.value.toLowerCase().trim().replace(/^bathrooms?$/,'restroom');
        const a=pts.filter(p=>(p.name+' '+t).toLowerCase().includes(q));
        if(a.length){heading(t);list(a)}
      }
      if(!search.nextSibling)para('No matching stops')
    }show();search.oninput=show
  }
  function map(){
    open('map','Venue map');
    const r=pair();
    for(const name of ['Park','South lots','Venue'])button(name,()=>{scope=name;map()},r,'soft'+(scope===name?' sel':''));
    const canvas=el('canvas');canvas.id='chart';canvas.style.marginTop='12px';
    const pins=venueMap(C,camera,nav,canvas,choose,scope);
    if(scope==='South lots'){
      button('Fly over the south lots',()=>choose(C.points.find(p=>p.name==='South lots overlook')));
      para('Tap a label to visit. The gold route links both lower lots to the Trading Post. The blue arrow shows your view.');list(pins);return
    }
    para('Choose a numbered stop to visit it. The blue arrow shows your view. Positions are approximate.');list(pins,true);
  }
  function conditions(){
    open('conditions','Light & weather');
    range('Local time','hour',0,23.983,.01666667,format);
    const row=pair();for(const [txt,h] of [['Dawn',5.65],['Noon',12.5],['Dusk',20.3],['Night',22.4]])button(txt,()=>{S.hour=h;S.auto=false;conditions()},row);
    heading('Sun path');const d=el('input');d.type='date';d.value=S.date;d.setAttribute('aria-label','Sun position date');d.onchange=()=>{if(d.value)S.date=d.value};
    check('Cycle through the day','auto');heading('Conditions');select('Weather','weather',weather);
    para('The solar angle follows the selected date in Morrison. Clouds and precipitation are simulated.')
  }
  function settings(){
    open('settings','Visit settings');
    heading('On site');select('Stage','stage',stages);select('Visitors','people',people);
    heading('Movement');range('Eye height','height',1.1,2.25,.01,n=>n.toFixed(2)+' m');
    heading('Rendering');select('Quality','quality',['Low','Balanced','High','Ultra','Photography']);
    check('Adaptive resolution','adaptive');
    para((gpu?'WebGPU':'WebGL 2')+' · '+(S.quality===4?'Maximum capture quality.':'Choose Low for faster movement on integrated graphics.'));
    heading('About this reconstruction');
    para('The terrain uses USGS elevation data via Mapzen. The main rock meshes use USGS 3DEP lidar. Roads and lots follow Denver Parks & Recreation maps.');
    para('Interiors, production equipment, stair connections and some paths are estimates. This virtual model is unsuitable for navigation or ticket selection.');
    let link=el('a','View sources and model limits ↗');link.href='https://github.com/tbenitz/Red-Rocks-Amphitheater#readme';link.target='_blank';link.rel='noopener';
  }
  function seats(){
    nav.seat();open('Seats','Seat preview');
    const update=()=>nav.seat();
    range('Row','row',1,70,1,x=>x+' of 70',update);
    range('Position','spot',0,1,.005,x=>Math.abs(x-.5)<.01?'Center':Math.round(Math.abs(x-.5)*200)+'% '+(x<.5?'left':'right'),update);
    const r=pair();for(const n of [1,35,70])button('Row '+n,()=>{S.row=n;seats()},r);
    heading('Production');select('Stage','stage',stages);select('Visitors','people',people);
    para('Drag to look around. Views approximate the bench position. Rows 8–15 wrap around the soundboard.');button('Stand up here',()=>{nav.mode('Walk');close()},body,'primary')
  }
  function tour(){
    open('Tour','Guided tour');
    const labels=['Over the monoliths','South Ramp to Top Plaza','North Walk to Top Plaza','The signature tunnel'];
    if(C.mode!=='Tour')nav.tour(S.tour);
    const drawTour=()=>{tour()};
    for(let i=0;i<labels.length;i++){
      let b=button(labels[i],()=>{nav.tour(i);drawTour()},body,'soft'+(i===S.tour?' sel':''));b.style.marginBottom='7px'
    }
    range('Speed','speed',.45,3,.05,x=>x.toFixed(2)+'×');
    const r=pair();button(nav.paused?'Resume':'Pause',()=>{nav.pause();tour()},r);button('Restart',()=>{nav.tour(S.tour);tour()},r);
    para('Close this panel for an unobstructed view. Press Space to pause. The tunnel tour follows an estimated backstage route.')
  }
  function photo(){
    nav.mode('Photo');open('Photo','Photography');
    range('Field of view','fov',2,95,.5,x=>Math.round(x)+'° · '+Math.round(12/Math.tan(x*Math.PI/360))+' mm');
    range('Exposure','exposure',.38,2,.01,x=>Math.log2(x).toFixed(2)+' EV');
    if(!gpu){
      range('Depth of field','aperture',0,1,.05,pct);
      range('Focus distance','focus',1,200,1,x=>x+' m');
      range('Motion blur','blur',0,1,.05,pct);
    }
    if(gpu){
      para('Additional lens effects are available in WebGL 2. Switching renderers reloads the park.');
      button('Switch to WebGL 2',()=>{location.search='?gl=1'})
    }
    para('Fly with WASD and adjust height with Q / E. Scroll to zoom. The PNG includes only the 3D view.');
    button('Save high-resolution PNG',capture,body,'primary');button('Hide controls  ·  H',hide).style.marginTop='8px'
  }
  const pct=x=>Math.round(x*100)+'%';
  function audio(){
    open('audio','Soundscape');
    const toggle=button(sounds.enabled?'Mute sound':'Enable sound',async()=>{await sounds.toggle();audio()},body,'primary');
    if(!sounds.enabled)para('Start the soundscape to hear the wind, birds and your footsteps. Audio is synthesized on your device.');
    $('sound').innerHTML=icon(sounds.enabled?'audio':'muted');
    heading('Levels');
    for(let [k,t] of Object.entries(sounds.labels))range(t,k,0,1,.01,pct,()=>{},sounds.levels);
    heading('Stage playback');para('Choose local music to hear it from the stage. The file stays on this device.');
    const up=el('input');up.type='file';up.accept='audio/*';up.setAttribute('aria-label','Local stage music');
    up.onchange=async()=>{if(up.files[0]){await sounds.music(up.files[0]);audio()}};
    if(sounds.track){body.append(sounds.track);sounds.track.style.width='100%'}
  }
  function help(){
    open('help','How to explore');
    for(const [k,t] of [['Drag','Look around'],['W A S D','Move'],['Shift','Move faster'],['Q / E','Fly down or up'],['E','Sit or stand while walking'],['Scroll','Change the lens'],['M / L','Map or locations'],['Space','Pause or resume tour'],['F / H','Fullscreen or hide controls'],['Esc','Close panel or show UI']]){
      const r=el('div','','row');el('kbd',k,'',r);el('span',t,'',r)
    }
    para('Choose Walk to land. From high above the park, Walk starts at a nearby stop. Click the Red Rocks logo to return to the opening view.')
  }
  function full(){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>note('Fullscreen is unavailable here'))}
  function sync(){
    for(const b of $('modes').children)b.setAttribute('aria-pressed',b.dataset.kind===C.mode);
    $('lift').hidden=!['Drone','Photo'].includes(C.mode);
  }
  function label(name,pt=null){
    if(!name)return;
    lastPlace=pt;mostRecent=name;$('location').textContent=name;$('kicker').textContent=pt?.fly?'Morrison, Colorado':C.mode==='Tour'?'Guided tour':C.mode==='Seats'?'Seat preview':C.mode==='Drone'?'Drone view':'Red Rocks Park'
  }
  const panels={conditions,settings,locations,map,help,sound:audio};
  const toggle=(id,f)=>key===id?close():f();
  for(let [id,fn] of Object.entries(panels))$(id).onclick=()=>toggle(id==='sound'?'audio':id,fn);
  if(!document.fullscreenEnabled)$('full').hidden=true;
  $('home').onclick=()=>{close();nav.reset();S.fov=61};
  $('full').onclick=full;$('close').onclick=close;$('show').onclick=hide;$('prompt').onclick=()=>nav.takeSeat();
  for(const m of modes){
    const b=button(m,()=>{
      if(m==='Walk'||m==='Drone'){nav.mode(m);close();note(m==='Walk'?'WASD to walk   ·   Shift to move faster   ·   E to sit':'WASD to fly   ·   Q / E to change height')}
      else toggle(m,({Tour:tour,Seats:seats,Photo:photo})[m])
    },$('modes'),'');
    b.dataset.kind=m;b.insertAdjacentHTML('afterbegin',icon(m))
  }
  function signal(type,data){
    if(type==='dismiss')close();
    if(type==='mode'){sync();$('tip').textContent=''}
    if(type==='key'){
      if(data==='escape'){if($('ui').hidden)hide();else close()}
      else if(data==='h')hide();else if(data==='m')toggle('map',map);else if(data==='l')toggle('locations',locations);else if(data==='f')full();else if(data==='?')help();
      if(data===' '&&key==='Tour')tour()
    }
    if(type==='place')label(data.name,data);
    if(type==='label')label(data);
    if(type==='lens'&&key==='Photo'){$('fov').value=S.fov;$('fov').oninput()}
    if(type==='prompt'){
      const t=data&&!$('tip').textContent?data+'   ·   E':'';
      if($('prompt').textContent!==t)$('prompt').textContent=t
    }
    if(type==='tourEnd'){note('Tour complete   ·   Select Walk or Drone to continue');if(key==='Tour')tour()}
  }
  let tickAt=-1;
  function tick(t,room){
    if(t-tickAt<.22&&!S.auto)return;
    tickAt=t;const p=camera.position;
    $('time').textContent=format(S.hour);
    if(key==='conditions'&&S.auto){$('hour').value=S.hour;$('out-hour').textContent=format(S.hour)}
    if(C.mode==='Seats')return;
    let pt,dist=Infinity;
    for(const a of C.points){
      const d=Math.hypot(a.x-p.x,a.y+(a.fly?0:S.height)-p.y,a.z-p.z);
      if(d<dist){pt=a;dist=d}
    }
    const name=dist<5?pt.name:room||((Math.abs(p.x)<43&&p.z>=0&&p.z<=88)?'Amphitheatre':dist<35?pt.name:'Red Rocks Park');
    if(name!==mostRecent)label(name,name===pt.name?pt:null);
  }
  return {note,signal,tick}
}
