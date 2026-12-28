// Runs inside the browser with the live scene context. Samples the pedestrian
// surface in short segments, including each change of elevation beneath a deck.
export function testPlaza(C) {
  const paths=[
    ['Tower stairs',30.48,25.68,[[-24,97],[-24,108.82],[-22.07,108.82],[-22.07,101.7]]],
    ['North terrace stair',30.48,25.68,[[-31.66,113.9],[-31.66,117.5],[-14,117.5],[-13.5,114.52]]],
    ['South terrace stair',30.48,25.68,[[31.68,113.9],[31.68,117.5],[14,117.5],[13.5,114.52]]],
    ['Signature tunnel',0,5.75,[[-26.5,1],[-26.5,-5.68],[0,-5.68],[0,19.25]]],
    ['Museum to patio',25.68,25.68,[[-21.77,102],[-1.92,102],[-1.92,109.6],[4.5,109.6],[4.5,117.9]]],
    ['North entrance',0,.38,[[-36.7,1],[-23.65,1]]],
    ['South entrance',0,.38,[[36.7,1],[23.65,1]]],
    ['Visitor restroom',25.68,25.68,[[-22.07,103.75],[-22.07,101],[-28,101],[-28,92.85]]],
    ['North concessions to restroom',0,0,[[-28.62,.95],[-28.62,-7],[-32.31,-7],[-32.31,-11.41]]],
    ['South concessions to restroom',0,0,[[31.03,.95],[31.03,-6.8],[32.31,-6.8],[32.31,-11.41]]],
    ['Trading Post to porch',-46.955,-47,[C.postPosition(174,-117),C.postPosition(206.6,-117)]]
  ];
  let samples=0;
  function check(name,x,y,z,old) {
    if(!Number.isFinite(y)||Math.abs(y-old)>.67||C.hits(x,y,z))
      throw new Error(name+' blocked at '+[x,y,z].map(n=>n.toFixed(3)).join(', ')+' from elevation '+old);
    samples++;
  }
  function walk(name,y,target,path){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],n=Math.ceil(Math.hypot(u-x,v-z)/.08);
      for(let j=0;j<=n;j++){
        const a=x+(u-x)*j/n,b=z+(v-z)*j/n,h=C.ground(a,b,y);
        check(name,a,h,b,y);
        y=h;
      }
    }
    if(Math.abs(y-target)>.15)throw new Error(name+' ended at elevation '+y+' instead of '+target)
  }
  for(const [name,a,b,xy] of paths){
    walk(name,a,b,xy);
    walk(name+' return',b,a,xy.slice().reverse());
  }
  const names=['Top Plaza','Visitor Center','Red Rocks Museum','Music Alley','Ship Rock Grille',
    'Row 71 terrace','Visitor restrooms','North Concessions','South concessions','Signature tunnel','Tunnel entrance','Trading Post'];
  for(const name of names){
    const stop=C.points.find(p=>p.name===name);
    if(!stop)throw new Error('Missing stop '+name);
    const {x,y,z}=stop;
    check(name,x,C.ground(x,z,y),z,y);
  }
  for(const s of C.seats)check('Seat clearance',s.x,C.ground(s.x,s.z,s.y),s.z,s.y);
  return {directions:paths.length*2,stops:names.length,seats:C.seats.length,samples};
}
