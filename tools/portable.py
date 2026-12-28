"""Pack the checked-in static site as a single local HTML document.
Only uses the Python standard library. Run from the repository root.
"""
from pathlib import Path
import sys,re,gzip,json,base64
path=Path(sys.argv[1] if len(sys.argv)>1 else 'Red-Rocks-Offline.html')
entry=Path('index.html').read_text()
entry=entry.replace('<link rel="stylesheet" href="style.css">','<style>'+Path('style.css').read_text()+'</style>')
entry=re.sub('<script type="importmap">.*?</script>','',entry,flags=re.S)
entry=entry[:entry.index("if(location.protocol===")]
files=['main','assets','atmosphere','bowl','campus','denver','denver-data','controls','interface','lens','map','plaza','population','sound','storage','terrain','world']
modules={}
for file in [*(Path(x+'.js') for x in files),*sorted(Path('lib').glob('*.js'))]:
    if file.name=='three.tsl.min.js':continue
    js=file.read_text()
    js=js.replace("new URL('./relief-worker.js', import.meta.url)","window.rrResource('relief-worker.js')")
    js=js.replace("'./assets/'+key+'.jpg'","window.rrResource(key+'.jpg')")
    js=re.sub("'./assets/([a-zA-Z0-9_.-]+)'",r"window.rrResource('\1')",js)
    js=re.sub(r'''(['"])\./(?:lib/)?([\w.-]+\.js)\1''',r"'app/\2'",js)
    modules['app/'+file.name]=js
assets={f.name:base64.b64encode(f.read_bytes()).decode() for f in [*sorted(Path('assets').glob('*')),Path('relief-worker.js')] if f.suffix!='.pipe'}
packet=json.dumps([modules,assets],ensure_ascii=False,separators=(',',':')).encode()
enc=base64.b64encode(gzip.compress(packet,compresslevel=8,mtime=0)).decode()
boot="""(async()=>{
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const blob=(data,type)=>URL.createObjectURL(new Blob([data],{type}));
  const pack=new Blob([bytes('PACK')]).stream().pipeThrough(new DecompressionStream('gzip'));
  const [scripts,files]=await new Response(pack).json();
  const cache={},mime={jpg:'image/jpeg',webp:'image/webp',js:'text/javascript'};
  window.rrResource=k=>cache[k]??=blob(bytes(files[k]),mime[k.split('.').pop()]||'application/octet-stream');
  const imports={};for(let key in scripts)imports[key]=blob(scripts[key],'text/javascript');
  imports.three=imports['app/three.module.min.js'];imports['three/webgpu']=imports['app/three.webgpu.min.js'];
  const map=document.createElement('script');map.type='importmap';map.textContent=JSON.stringify({imports});document.head.append(map);
  const m=await import('app/main.js');await m.start();
})().catch(e=>{console.error(e);failure(e)});
</script></body></html>"""
path.write_text(entry+boot.replace('PACK',enc)+'\n<!--\n'+Path('lib/LICENSE.txt').read_text()+'\n-->\n')
print(path,path.stat().st_size)
