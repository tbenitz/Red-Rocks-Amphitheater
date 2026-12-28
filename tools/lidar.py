"""Fetch the Morrison site subset from the public USGS 3DEP Entwine octree."""
import json,os
os.makedirs("refs",exist_ok=True)
import requests,concurrent.futures as ft
def fetch(a):
 url,filename=a
 if os.path.isfile('refs/'+filename): return
 try:
  m=requests.get(url,timeout=45)
  print(m.status_code,url,len(m.content),flush=True)
  m.raise_for_status()
  with open('refs/'+filename,'wb') as f: f.write(m.content)
 except Exception as e:raise RuntimeError("Could not download "+url) from e
base='https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CO_DRCOG_2_2020/ept-'
fetch(("https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CO_DRCOG_2_2020/ept.json","ept2.json"))
x0,y0,z0,x1,y1,z1=json.load(open('refs/ept2.json'))['bounds']
xc,yc=-11711363.6893,4817472.2961
def intersects(k):
 d,i,j,l=map(int,k.split('-')); w=(x1-x0)/2**d
 return abs(x0+w*(i+.5)-xc)<w*.5+215 and abs(y0+w*(j+.5)-yc)<w*.5+173 and abs(z0+w*(l+.5)-1933)<w*.5+100
def walk(key):
 file='refs/'+key+'.json'
 fetch((base+'hierarchy/'+key+'.json',key+'.json'))
 if not os.path.exists(file):return []
 keys=json.load(open(file))
 tiles=[]
 for k,v in keys.items():
  if not intersects(k):continue
  if v<0:tiles+=walk(k)
  elif int(k.split('-')[0])>=6:tiles.append(k)
 return tiles
tiles=walk('0-0-0-0')
print('Tiles',tiles,flush=True)
with ft.ThreadPoolExecutor(7) as e:list(e.map(fetch,[(base+'data/'+k+'.laz',k+'.laz') for k in tiles]))
import laspy,numpy as np
p=[]
for k in tiles:
 if not os.path.isfile('refs/'+k+'.laz'):continue
 l=laspy.read('refs/'+k+'.laz')
 a=np.array([np.array(l.x)-xc,np.array(l.y)-yc,np.array(l.z)-1932,np.array(l.classification)])
 e,n,y,c=a
 e*=.7697;n*=.7697
 s,t=np.sin(np.deg2rad(15)),np.cos(np.deg2rad(15))
 x=e*s-n*t; z=-e*t-n*s
 p.append(np.array([x,y,z,c]).T[(abs(x)<125)&(z>-90)&(z<170)])
p=np.vstack(p)
print(len(p),p.min(0),p.max(0)); np.save('refs/data.npy',p)
