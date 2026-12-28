import {GLTFLoader} from './lib/GLTFLoader.js';
import {rangeMap,terrainCache} from './storage.js';
export async function landmarks(C){
  const {T,scene}=C;
  const saved=await terrainCache();
  const rock=C.mat(0xfff0e6,'sandstone',{vertexColors:true,side:T.DoubleSide,roughness:.94});
  rock.normalScale.set(1.26,1.26);
  function attach({name,arrays:[pos,uv,col,idx]}){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(pos,3));
      g.setAttribute('uv',new T.BufferAttribute(uv,2));
      g.setAttribute('color',new T.BufferAttribute(col,3));
      g.setIndex(new T.BufferAttribute(idx,1));g.computeVertexNormals();
      const obj=new T.Mesh(g,rock);obj.name=name;obj.castShadow=obj.receiveShadow=true;scene.add(obj);
      // Rasterize only steep high points into a 1 m pedestrian exclusion grid.
      const walls=new Set();
      for(let n=0;n<pos.length;n+=3){
        let x=Math.floor(pos[n]),z=Math.floor(pos[n+2]);
        if(pos[n+1]>Math.max(.36*z,0)+1.9 && (Math.abs(x)>41 || z<-24)){
          const k=65536*x+z;
          if(!walls.has(k)){C.block(x+.5,z+.5,1,1,-35,pos[n+1]);walls.add(k)}
        }
      }
  }
  if(saved?.length===3&&saved.every(m=>m.arrays?.length===4)){saved.forEach(attach);return}
  const data=await rangeMap();
  const worker=new Worker(new URL('./relief-worker.js', import.meta.url));
  return new Promise((resolve,reject)=>{
    const chunks=[];
    worker.onerror=reject;
    worker.onmessage=({data:piece})=>{
      try{
        attach(piece);chunks.push(piece);
        if(chunks.length===3){terrainCache(chunks);resolve()}
      }catch(e){reject(e)}
    };
    worker.postMessage(new Int16Array(data),[data]);
  });
}
export async function lanterns(C){
  const a=await new GLTFLoader().loadAsync('./assets/sconce.glb');
  a.scene.traverse(m=>{if(m.name==='diffuser'){m.material.emissive.set(0xffbb75);m.material.emissiveIntensity=2}});
  for(const s of [-1,1]){
    const g=a.scene.clone();g.position.set(s*22,2.1,1);
    g.name='BOB · Copper lantern';C.scene.add(g);
    C.box(s*22,1.36,.68,.6,2.72,.61,C.mat(0xab6751,'stone'));
    C.box(s*22,2.74,.68,.72,.12,.7,C.mat(0xc0896b,'stone'));
    C.block(s*22,.68,.61,.62,0,2.8);
  }
}
