// Readers can run without persistent storage, including in restricted previews.
// Cache the measured range maps under the dataset revision, never user audio.
const revision='rr-drcog2-2020-03';
export async function rangeMap(){
  const valid=b=>b instanceof ArrayBuffer&&b.byteLength===88184;
  let directory;
  try{
    directory=await navigator.storage.getDirectory();
    const f=await (await directory.getFileHandle(revision+'.bin')).getFile();
    const data=await f.arrayBuffer();
    if(valid(data))return data
  }catch{}
  const r=await fetch('./assets/relief.bin');if(!r.ok)throw Error('Elevation data could not be loaded');
  const data=await r.arrayBuffer();
  if(!valid(data))throw Error('Incomplete elevation data');
  if(directory){
    const copy=data.slice(0);
    (async()=>{const f=await directory.getFileHandle(revision+'.bin',{create:true});const w=await f.createWritable();await w.write(copy);await w.close()})().catch(()=>{})
  }
  return data
}
const db=new Promise((resolve)=>{
  try{
    const r=indexedDB.open('red-rocks-site',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('models');
    r.onsuccess=()=>resolve(r.result);r.onerror=r.onblocked=()=>resolve(null);
  }catch{resolve(null)}
});
export async function terrainCache(value){
  let store=await Promise.race([db,new Promise(r=>setTimeout(()=>r(null),350))]);
  if(!store)return;
  try{
    const tx=store.transaction('models',value?'readwrite':'readonly');
    const obj=tx.objectStore('models');
    if(value){obj.put(value,revision+'-mesh6');return}
    return await new Promise(resolve=>{
      const read=obj.get(revision+'-mesh6');read.onerror=()=>resolve(null);
      read.onsuccess=()=>resolve(read.result);tx.onabort=()=>resolve(null)
    })
  }catch{}
}
