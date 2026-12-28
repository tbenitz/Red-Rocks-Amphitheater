// Unproject the three oblique range images. The east face of Stage Rock has
// its own crop. A masked skirt buries incomplete edges in the terrain.
const clamp=x=>Math.max(0,Math.min(1,x)), {sin,cos,abs,max,min,exp}=Math;
self.onmessage=({data})=>{
  let start=0;
  for(const [name,s,w,h,u0,v0,step,shear] of [['Creation Rock',-1,127,161,31,-30,.94,.36],['Ship Rock',1,129,135,32,0,.90,.4],['Stage Rock',0,89,70,-23,-56,.52,0]]){
    const pos=[],uv=[],rgb=[],idx=[], limits=[];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const n=j*w+i;
      let y=data[start+n]/100, x=u0+i*step-y*shear,z=v0+j*step+(s?y*.23:0),edge=min(i,j,h-j-1,w-i-1);
      if(s){
        const clear=s===1 ? max(42.8,46.1-(z-54)**2*.004) : max(40,44.8-(z-51)**2*.005);
        // Clip into the terrain behind public ways and below the masonry.
        edge=min(edge,(x-clear)*.88,(s>0?z-7:z+20)*.6);
        if(s<0){
          const cutoff=84+z*.42+max(0,z-9)*.81+sin(z*.42)*1.4+cos(x*.61);
          edge=min(edge,(cutoff-x)*.43);
        }
        if(s<0 && z>94)edge=min(edge,(118-z)*.65);
        if(s>0 && z>94)edge=min(edge,(116-z)*.70);
        if(s>0)edge=min(edge,(119+1.8*sin(z*.3)-x)*.43);
        x*=s;
      }else{
        edge=min(edge,(-24-z),19-abs(x)-.22*max(-z-35,0));
      }
      const b=y-z*.578+.55*sin(z*.084+x*.10)+.13*sin(z*.33+x*.26);
      // Long beds, oxidized bands and vertical joints modulate measured relief.
      const br=abs(sin(.376*b+.7*sin(.28*b))),joint=abs(sin(z*.159+y*.061+x*.044+sin(y*.21)*.08));
      const seam=exp(-br*br*142)+.75*exp(-joint*joint*850);
      const grain=sin(x*90+z*31+y*23)*.035+sin(b*6+cos(z*.31))*.05;
      const wrinkle=.31*sin(2*b)+.16*sin(b*3.6)+.13*cos(z*2)+grain-.73*seam;
      const jointDepth=Math.pow(max(0,cos(z*.31-x*.06+sin(y*.3)*.13)),18);
      y-=jointDepth*.65;
      x-=s*wrinkle; y+=wrinkle*.48;
      let tone=(.80+.10*sin(b*1.53)+.11*cos(b*2.98)+grain+.086*sin(z*.67+y*.47))*(1-seam*.39-.18*jointDepth);
      const ochre=.5+.5*sin(b*.48+.45*cos(z*.17));
      if(edge<5.8){
        const t=1-clamp(edge/5.8);
        y-=t*t*(max(y+14,15)+2.4*sin(z*.72+x*.38));
      }
      if(edge<=0)y=min(-13,y);
      pos.push(x,y,z);
      rgb.push(tone*(.82+.14*ochre),tone*(.244+.088*ochre),tone*(.125+.072*ochre));
      if(s)uv.push((z*.82+y*.48+x*.62)/10.3,(y*.84-z*.47+x*.23)/9.2);
      else uv.push(x/7+z*.04,(y-z*.44)/6.3);
      if(i&&j){
        const a=n-w-1, d=n-w, c=n, f=n-1;
        if(s<0)idx.push(a,d,c,a,c,f);else idx.push(a,c,d,a,f,c);
      }
    }
    start+=w*h;
    // Bake a short-radius cavity term, sensitive to rock ledges and joints.
    for(let i=3;i<w-3;i++)for(let j=3;j<h-3;j++){
      const n=(j*w+i)*3;
      let curved=0;
      for(const t of [3,9,3*w,9*w])curved+=pos[n+1]*2-pos[n+1-t]-pos[n+1+t];
      const a=.62+.38*clamp(.70+curved*.077);
      for(let d=0;d<3;d++)rgb[n+d]*=a;
    }
    // Reproject steep facets along their dominant axis. Split only vertices
    // shared by differently projected faces. Keep bed lines continuous.
    const used=new Map(),xyz=[],tex=[],col=[],indices=[];
    for(let k=0;k<idx.length;k+=3){
      const a=idx[k]*3,u=idx[k+1]*3,v=idx[k+2]*3;
      if(pos[a+1]<-10&&pos[u+1]<-10&&pos[v+1]<-10)continue;
      const ax=pos[u]-pos[a],ay=pos[u+1]-pos[a+1],az=pos[u+2]-pos[a+2];
      const bx=pos[v]-pos[a],by=pos[v+1]-pos[a+1],bz=pos[v+2]-pos[a+2];
      const nx=abs(ay*bz-az*by),ny=abs(az*bx-ax*bz),nz=abs(ax*by-ay*bx);
      const face=ny>nx&&ny>nz?1:nz>nx?2:0;
      for(let t=k;t<k+3;t++){
        const n=idx[t]*3,key=n+face;
        if(!used.has(key)){
          used.set(key,xyz.length/3);
          const x=pos[n],y=pos[n+1],z=pos[n+2];
          xyz.push(x,y,z);col.push(rgb[n],rgb[n+1],rgb[n+2]);
          if(face===0)tex.push((z*.87+y*.5)/7.5,(y*.87-z*.5)/7.5);
          else if(face===1)tex.push(x/7.5,z/7.5);
          else tex.push(x/7.5,y/7.5);
        }
        indices.push(used.get(key));
      }
    }
    const arrays=[new Float32Array(xyz),new Float32Array(tex),new Float32Array(col),new Uint16Array(indices)];
    self.postMessage({name,arrays},arrays.map(a=>a.buffer));
  }
  self.close();
};
