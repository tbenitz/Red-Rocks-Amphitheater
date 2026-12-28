// Run after build, with the lidar collision grid and vendor spaces attached.
// The 0.67 m discontinuity threshold matches navigation.move(). Walk every
// centerline with the previous foot level, exercising overlapping floors.
export function testCampus(C) {
  const failures=[];
  let checks=0, routes=0;
  const check=(value,problem)=>{checks++;if(!value)failures.push(problem)};
  function walk(name,path) {
    routes++;
    if(!path||path.length<2){failures.push(name+' is missing');return}
    let floor=path[0][1],failed=false;
    for(let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])*10));
      for(let j=i===1?0:1;j<=n;j++) {
        const x=a[0]+(b[0]-a[0])*j/n,z=a[2]+(b[2]-a[2])*j/n;
        const h=C.ground(x,z,floor),hit=C.hits(x,h,z);
        checks++;
        if(!failed&&(!Number.isFinite(h)||Math.abs(h-floor)>.67||hit)) {
          failures.push({name,x,z,previous:floor,h,hit});
          failed=true;
        }
        floor=h;
      }
    }
  }
  const lots=C.routes.filter(r=>r.type==='lot');
  check(lots.length===7,'Expected seven lot outlines');
  const arrivals=['Upper North Lot','Lower North Lot','Upper South Lot','Lower South Lot 1',
    'Lower South Lot 2','Top Circle Lot','Jurassic Lot'];
  for(const name of arrivals) {
    const lot=lots.find(r=>r.name===name),p=C.points.find(a=>a.name===name);
    check(lot&&lot.points.length>7,name+' has no detailed outline');
    check(p&&Math.abs(p.y-C.ground(p.x,p.z,p.y))<.25&&!C.hits(p.x,p.y,p.z),name+' has a blocked arrival');
  }
  for(const r of C.routes)if(r.type!=='lot')walk(r.name,r.points);
  // Exercise the complete route from each lower arrival through the front
  // door to the porch. Crossing the road and joining the trail matter here.
  const lower=C.routes.find(r=>r.name==='Lower South trail').points;
  const post=C.routes.find(r=>r.name==='Trading Post connection').points;
  for(const [id,x0] of [[1,319.6375],[2,429.5]]){
    const p=C.points.find(pt=>pt.name==='Lower South Lot '+id);
    const i=lower.findIndex(q=>Math.abs(q[0]-x0)<.01);
    const [x,z]=C.postPosition(205,-117);
    const route=[[p.x,p.y,p.z],...lower.slice(i),...post.slice(1),[x,-46.235,z]];
    check(i>=0,'Missing trail junction for Lower South '+id);
    walk('Lower South '+id+' to shop',route);
    walk('Shop to Lower South '+id,route.reverse())
  }
  for(const [key,name] of [['south','Upper South Lot'],['north','Upper North Lot'],['top','Top Circle Lot']]) {
    const p=C.points.find(a=>a.name===name),tour=C.campusTours[key];
    if(!p||!tour){failures.push(name+' to venue path missing');continue}
    const path=[[p.x,p.y,p.z],...tour];
    walk(key+' approach',path);
    walk(key+' return',path.slice().reverse());
    const [x,y,z]=path.at(-1);
    check(Math.abs(C.ground(x,z,y)-y)<.2,name+' does not meet venue');
  }
  // Continuous connection from each approach up the full stair, then
  // across the rear terrace into the entrance tower, and back down again.
  for(const s of [-1,1]){
    const route=[...C.campusTours[s<0?'north':'south'],
      ...Array.from({length:70},(_,i)=>C.aisle(i+1,s)),
      [s*21,30.48,88],[s*14,30.48,90.5],[0,30.48,90.5],[-24,30.48,90.5],[-24,30.48,97]];
    walk(s<0?'North to tower':'South to tower',route);
    walk(s<0?'Tower to north':'Tower to south',route.reverse());
  }
  return {passed:failures.length===0,checks,routes,failures};
}
