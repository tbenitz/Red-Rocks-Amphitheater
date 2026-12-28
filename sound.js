// Browser-generated ambience. No visitors' recordings, voice samples or remote tracks.
export function soundscape(C,cam){
  const labels={air:'Wind',foot:'Footsteps',birds:'Birds',traffic:'Distant traffic',crowd:'Crowd',cafe:'Dining room',rain:'Rain',thunder:'Thunder',vent:'Ventilation',stage:'Stage music'};
  const levels=Object.fromEntries(Object.keys(labels).map(k=>[k,k==='foot'?.6:.38]));
  let ac,master,dry,wet,bus={},loops=[],on=false,audio,nextBird=0,nextStep=0,nextStorm=0,src,stage;
  const rand=Math.random;
  const gain=(dest,val=0)=>{const g=ac.createGain();g.gain.value=val;g.connect(dest);return g};
  function init(){
    ac=new AudioContext();master=gain(ac.destination);dry=gain(master,.85);wet=gain(master,.15);
    const reverb=ac.createConvolver(),impulse=ac.createBuffer(2,Math.floor(ac.sampleRate*1.5),ac.sampleRate);
    for(let i=0;i<2;i++){
      const a=impulse.getChannelData(i);for(let j=0;j<a.length;j++)a[j]=(rand()*2-1)*(1-j/a.length)**4
    }
    reverb.buffer=impulse;wet.connect(reverb);reverb.connect(master);
    for(const k of Object.keys(labels)){bus[k]=gain(dry,levels[k]);bus[k].connect(wet)}
    const noise=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),a=noise.getChannelData(0);
    for(let j=0;j<a.length;j++)a[j]=rand()*2-1;
    function loop(k,f,h,q,base){
      const source=ac.createBufferSource();source.buffer=noise;source.loop=true;
      const filter=ac.createBiquadFilter();filter.type=h;filter.frequency.value=f;filter.Q.value=q;
      const pan=ac.createStereoPanner();const vol=gain(bus[k]);
      source.connect(filter);filter.connect(pan);pan.connect(vol);source.start(0,rand()*3);
      loops.push({k,filter,pan,vol,base})
    }
    loop('air',370,'lowpass',.45,.44);loop('traffic',130,'bandpass',.74,.26);loop('rain',2500,'highpass',.5,.123);
    loop('vent',160,'lowpass',.5,.38);loop('crowd',530,'bandpass',2,.18);loop('cafe',930,'bandpass',2.4,.28);
    src=(k,f,vol,d,time,sweep)=>{
      const g=gain(bus[k],0);g.gain.setValueAtTime(.0001,time);g.gain.linearRampToValueAtTime(vol,time+.013);g.gain.exponentialRampToValueAtTime(.0001,time+d);
      const n=sweep?ac.createOscillator():ac.createBufferSource();
      if(sweep){n.frequency.setValueAtTime(f,time);n.frequency.exponentialRampToValueAtTime(sweep,time+d);n.connect(g)}
      else{n.buffer=noise;const fl=ac.createBiquadFilter();fl.type='lowpass';fl.frequency.value=f;n.connect(fl);fl.connect(g)}
      n.start(time);n.stop(time+d+.05);n.onended=()=>{n.disconnect();g.disconnect()}
    }
    stage=ac.createPanner();stage.setPosition(0,5,-4);stage.refDistance=18;stage.rolloffFactor=.75;stage.connect(bus.stage)
  }
  async function toggle(){
    if(!ac)init();await ac.resume();on=!on;
    master.gain.setTargetAtTime(on?.76:0,ac.currentTime,.08);
    if(!on)audio?.pause()
  }
  async function music(file){
    if(!on)await toggle();
    if(audio){audio.pause();URL.revokeObjectURL(audio.src)}
    audio=new Audio(URL.createObjectURL(file));audio.controls=true;audio.loop=true;
    ac.createMediaElementSource(audio).connect(stage);await audio.play()
  }
  const dir=new C.T.Vector3();
  function tick(dt,t,v,room){
    if(!on)return;
    const a=ac.currentTime,w=C.state.weather,p=cam.position,out=room?.11:1,dist=Math.hypot(p.x,p.z-45);
    const rain=w===3||w===4;
    cam.getWorldDirection(dir);ac.listener.setPosition(p.x,p.y,p.z);ac.listener.setOrientation(dir.x,dir.y,dir.z,0,1,0);
    const passage=room==='Signature tunnel'||room==='Backstage';
    const lounge=room?.startsWith('Dressing Room');
    wet.gain.setTargetAtTime(passage?.68:lounge?.23:room?.44:.08,a,.16);
    for(const k in bus)bus[k].gain.setTargetAtTime(levels[k],a,.08);
    const val={air:out*(w===8||w===4?1.8:.68+.25*sin(t*.41)),traffic:out*(.5+.39*sin(t*.33)),crowd:C.state.people?Math.max(0,1-dist/196)*C.state.people*.21:0,cafe:room==='Ship Rock Grille'?1:room==='Crew dining'?.48:0,rain:rain?out:0,vent:room?1:0};
    if(passage||lounge)val.crowd*=.15;
    for(const l of loops){
      l.vol.gain.setTargetAtTime(l.base*val[l.k],a,.11);
      l.pan.pan.setTargetAtTime(sin(t*.25+l.base*61)*.42,a,.05);
      if(l.k==='crowd'||l.k==='cafe')l.filter.frequency.setTargetAtTime(600+Math.sin(t*4)*120+rand()*210,a,.09)
    }
    if(t>nextBird&&out===1&&!rain&&C.state.hour>5&&C.state.hour<20){
      const hz=2000+rand()*1200;src('birds',hz,.031,.19,a,hz*1.6);src('birds',hz*1.35,.021,.22,a+.17,hz*.9);nextBird=t+4+rand()*9
    }
    if(w===4&&t>nextStorm){src('thunder',112,.91,3.5,a+.34);nextStorm=(Math.floor(t/13)+1)*13+.35}
    if(v>.55&&t>nextStep){
      let f=dist>128?1840:Math.abs(p.x)>22&&p.z<87?840:480;
      src('foot',f,.23,.133,a);src('foot',113,.066,.12,a,59);nextStep=t+Math.max(.23,.85/v)
    }
  }
  const sin=Math.sin;
  return {get enabled(){return on},get track(){return audio},tick,toggle,music,levels,labels}
}
