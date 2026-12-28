import {HDRLoader} from './lib/HDRLoader.js';
const {PI,sin,cos,sqrt,atan2,max,min,abs,exp}=Math,rad=PI/180,clamp=t=>max(0,min(1,t));
export function solar(date,h){
  // NOAA fractional-year approximation, longitude correction to Mountain clock.
  const d=new Date(date+'T12:00Z'),yr=d.getUTCFullYear(),n=(+d-Date.UTC(yr,0,1))/86400000;
  const g=2*PI/365*(n+(h-12)/24);
  const dec=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g);
  const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g));
  const m=new Date(Date.UTC(yr,2,8)),f=new Date(Date.UTC(yr,10,1));
  m.setUTCDate(8+(7-m.getUTCDay())%7);f.setUTCDate(1+(7-f.getUTCDay())%7);
  const a=rad*(15*(h-12-Number(d>=m&&d<f))-.2052+eq/4),lat=39.66554*rad;
  const e=-sin(a)*cos(dec),north=cos(lat)*sin(dec)-sin(lat)*cos(a)*cos(dec),y=sin(lat)*sin(dec)+cos(lat)*cos(a)*cos(dec);
  return [.258819*e-.965926*north,y,-.965926*e-.258819*north];
}
export function atmosphere(C,renderer,camera,gpu){
  const {T,scene,state}=C;
  const sun=new T.DirectionalLight(0xffeed6,3),hemi=new T.HemisphereLight(0xe3ecff,0xc79a79,1.04);
  sun.shadow.camera.near=.5;sun.shadow.camera.far=730;sun.shadow.normalBias=.062;sun.shadow.bias=-.00013;
  sun.shadow.radius=1;scene.add(hemi,sun,sun.target);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  const skyMap=new T.TextureLoader().load('./assets/sky.jpg');skyMap.colorSpace=T.SRGBColorSpace;
  const sky=new T.Mesh(new T.SphereGeometry(4800,48,24),new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,fog:false,depthWrite:false,toneMapped:false}));
  sky.renderOrder=-100;sky.scale.x=-1;sky.material.side=T.BackSide;scene.add(sky);
  const skybox=new T.Color();
  if(!gpu)sky.material.onBeforeCompile=shader=>{
    shader.uniforms.horizon={value:skybox};
    shader.fragmentShader='uniform vec3 horizon;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.rgb=mix(horizon,diffuseColor.rgb,smoothstep(.485,.572,vMapUv.y));
    `)
  };
  scene.background=skybox;scene.fog=new T.FogExp2(0xbcc7cd,.00051);
  new HDRLoader().load('./assets/skylight.hdr',m=>{m.mapping=T.EquirectangularReflectionMapping;scene.environment=m});
  const roomLight=new T.PointLight(0xffdfad,0,17,1.62);
  const fill=new T.PointLight(0xff9663,0,110,1.5);fill.position.set(0,26,42);
  const key=new T.PointLight(0xffcca0,0,48,1.45);key.position.set(0,10,0);scene.add(roomLight,fill,key);
  const stars=[],rain=[],rng=()=>Math.random()-.5;
  for(let i=0;i<2000;i++)stars.push(rng()*2100,Math.random()*910,rng()*2100);
  const pts=(a,c,size)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));const o=new T.Points(g,new T.PointsMaterial({color:c,size,transparent:true,opacity:.7,depthWrite:false,fog:false}));scene.add(o);return o};
  const nightSky=pts(stars,0xfffaff,1.1);
  for(let i=0;i<2800;i++)rain.push(rng()*37,rng()*25,rng()*37);
  const weather=pts(rain,0xd8deef,.04);
  // All tree canopies share one quad. Bend its top edge without moving
  // the base, regardless of the distance from the scene origin.
  let leaf;
  function wind(time,w){
    if(!leaf)scene.traverse(m=>{if(m.isInstancedMesh&&m.name.endsWith(' · leaf'))leaf=m.geometry.attributes.position});
    if(!leaf)return;
    const strength=w===8?.053:w===4?.036:.005;
    const dx=strength*(sin(time*1.71)+.4*sin(time*3.72));
    leaf.setX(0,-.5+dx);leaf.setX(1,.5+dx);leaf.needsUpdate=true;
  }
  const flakes=weather.geometry.attributes.position;
  const coating={value:new T.Vector3()},patched=new WeakSet(),nodes=new WeakMap();
  function surfaces(){
    scene.traverse(obj=>{
      let m=obj.material;
      if(gpu&&nodes.has(m)){obj.material=nodes.get(m);return}
      if(gpu&&obj.isMesh&&obj.geometry?.attributes?.position&&!obj.geometry.attributes.normal)obj.geometry.computeVertexNormals();
      if(!m||!m.isMeshStandardMaterial||patched.has(m))return;
      patched.add(m);
      if(gpu){
        // Native nodes retain standard shading, instance colours and normal maps.
        const N=T.TSL;
        if(!N||!m.userData.kind)return;
        const k=N.uniform(coating.value);
        const wet=N.mul(k.y,.34).oneMinus();
        const coat=N.smoothstep(.40,.93,N.normalWorld.y).mul(k.x);
        let node=renderer.library.fromMaterial(m);
        node.colorNode=N.mix(N.materialColor.mul(wet),N.vec4(.96,.97,1,1),coat);
        node.roughnessNode=N.materialRoughness.mul(N.float(1).sub(k.y.mul(.64)));
        nodes.set(m,node);patched.add(node);obj.material=node;return
      }
      m.onBeforeCompile=shader=>{
        shader.uniforms.climate=coating;
        // Physical-size UVs for repeated architectural modules.
        shader.vertexShader='varying vec3 groundP;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          #include <project_vertex>
          groundP=(vec4(mvPosition.xyz,1.0)*viewMatrix).xyz+cameraPosition;
        `).replace('#include <uv_vertex>',`
          #include <uv_vertex>
          #if defined(USE_INSTANCING) && defined(USE_MAP) && defined(USE_NORMALMAP)
            vec3 dim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
            vec2 ps=abs(normal.x)>.9?dim.zy:(abs(normal.y)>.9?dim.xz:dim.xy);
            vMapUv=uv*max(vec2(.17),ps*.5);
            vNormalMapUv=vMapUv;
            #ifdef USE_ROUGHNESSMAP
              vRoughnessMapUv=vMapUv;
            #endif
          #endif
        `);
        shader.fragmentShader='varying vec3 groundP;uniform vec3 climate;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          float upness=normalize(normal*mat3(viewMatrix)).y;
          float patchiness=.5+.24*sin(groundP.x*.7+sin(groundP.z*1.3))+.25*cos(1.44*groundP.z+.22*groundP.x);
          float inside = (abs(groundP.x)<33. && groundP.z>88. && groundP.z<116. && groundP.y<30.29) || (abs(groundP.x)<8. && groundP.y<-.1 && abs(groundP.z)<20.)?1.:0.;
          float wet=climate.y*(1.-inside);
          float pond=smoothstep(.62,.84,patchiness)*smoothstep(.92,.99,upness)*wet;
          roughnessFactor=mix(roughnessFactor*(1.-.46*wet),.09,pond);
          diffuseColor.rgb*=1.-wet*.35-pond*.11;
          float snow=climate.x*smoothstep(.24,.93,upness+.23*patchiness)*(1.-inside);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.935,.99),snow);
          vec3 p=groundP;
          float ridge=exp(-abs(abs(p.x)-50.)*.038-max(0.,p.y-19.)*.032)*(.58+.42*cos(.274*p.z));
          float path=exp(-abs(abs(p.x)-34.)*.18)*(.62+.38*cos(1.18*p.z))*exp(-abs(p.y-p.z*.34)*.16);
          totalEmissiveRadiance+=climate.z*diffuseColor.rgb*(vec3(1.,.43,.22)*ridge+vec3(2.1,1.56,.86)*path);
        `)
      };
      m.needsUpdate=true;
    })
  }
  let lastQuality=-1,old='',center=new T.Vector3(0,0,44),sunDir=new T.Vector3();
  function shadow(){renderer.shadowMap.needsUpdate=true;sun.shadow.needsUpdate=true}
  function light(dt,time,room){
    let {hour,date,quality:q,weather:w}=state;
    let indoor=!!room;wind(time,w);
    const rain=w===3||w===4,snow=w===5||w===6,fog=w===7,cloud=[0,.24,.8,.9,.99,.74,.89,.76,.12][w];
    const dir=solar(date,hour),alt=dir[1],day=clamp((alt+.105)*5.5),gold=exp(-((alt-.055)**2)*44),night=1-day;
    const flash=w===4&&time%13<.17?1:0;
    if(q!==lastQuality){
      const res=[512,1536,2048,3072,4096][q];
      if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
      sun.shadow.mapSize.set(res,res);sun.castShadow=q>0;
      sun.shadow.autoUpdate=false;renderer.shadowMap.autoUpdate=false;
      lastQuality=q;shadow()
    }
    if(old!==date+hour+w||center.distanceTo(camera.position)>184){
      old=date+hour+w;
      if(center.distanceTo(camera.position)>184)center.set(Math.round(camera.position.x/70)*70,Math.round(camera.position.y/30)*30,Math.round(camera.position.z/70)*70);
      const span=148;
      Object.assign(sun.shadow.camera,{left:-span,right:span,bottom:-span,top:span});sun.shadow.camera.updateProjectionMatrix();
      sunDir.set(...dir);sunDir.y=max(.045,sunDir.y);sun.position.copy(center).addScaledVector(sunDir.normalize(),325);
      sun.target.position.copy(center);sun.target.updateMatrixWorld();shadow()
    }
    const a=atan2(dir[0],dir[2]);
    sky.position.copy(camera.position);sky.rotation.y=a+2.12;
    nightSky.position.copy(camera.position);nightSky.visible=night>.15&&!indoor;nightSky.material.opacity=night*(1-cloud)*.87;
    skybox.setRGB(.011+day*.51+gold*.42,.018+day*.63+gold*.13,.05+day*.76-gold*.19);
    sky.material.color.setRGB(.009+day*(1.18-cloud*.39)+gold*.66,.016+day*(1.13-cloud*.4)-gold*.15,.047+day*(1.14-cloud*.42)-gold*.38);
    for(const k of ['r','g','b'])sky.material.color[k]=max(.004,sky.material.color[k]);
    scene.fog.color.copy(skybox);scene.fog.density=(fog?.015:w===6?.0067:w<2||w===8?.000205+cloud**2*.00063:.00042+cloud**2*.0016)*(.75+.25*day);
    C.horizon?.(day,w);
    if(w>=2&&w!==8)sky.visible=false;else sky.visible=true;
    sun.color.setRGB(1,.925-.46*gold,.805-.61*gold);sun.intensity=3.12*day*(1-.92*cloud)*clamp(alt*5+.23)+flash*4;
    hemi.intensity=.18+(.87+.44*cloud)*day+flash*2;
    scene.environmentIntensity=.07+day*.53;
    coating.value.set(snow?(w===5?.56:.95):0,rain?.97:0,night);
    key.intensity=17+night*217+(state.stage===3?95:0);key.color.setHex(state.stage===3?0xa589ff:0xffbc89);
    fill.intensity=night*340;roomLight.position.copy(camera.position);roomLight.position.y+=.78;
    roomLight.intensity+=(Number(indoor)*12-roomLight.intensity)*min(dt*7,1);
    renderer.toneMappingExposure=state.exposure*(1.08+night*.14+roomLight.intensity*.027);
    weather.visible=(rain||snow)&&!indoor;
    if(weather.visible){
      const n=w===5||w===3?1250:2800;
      weather.geometry.setDrawRange(0,n);weather.position.copy(camera.position);weather.material.size=snow?.087:.033;
      for(let i=0;i<n;i++){
        let k=i*3;flakes.array[k+1]-=dt*(rain?17:1.65+i%5*.13);flakes.array[k]+=dt*(rain?2.7:.58+.55*sin(i+time));
        if(flakes.array[k+1]<-12.5)flakes.array[k+1]+=25;
        if(flakes.array[k]>18.5)flakes.array[k]-=37;
      }
      flakes.needsUpdate=true
    }
  }
  return {light,shadow,surfaces}
}
