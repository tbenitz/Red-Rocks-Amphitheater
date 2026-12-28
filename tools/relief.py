"""Rebuild the oblique range maps from the USGS EPT point subset (tools/lidar.py).
Coordinates saved as signed centimetres to preserve fine structure, not survey accuracy."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
x,y,z,c=np.load('refs/data.npy').T
x-=5; z-=24; y-=1.15
out=[]
for name,side,u0,u1,v0,v1,step,shear in [('Creation',-1,31,150,-30,121,.94,.36),('Ship',1,32,148,0,121,.90,.4),('Stage',0,-23,23,-56,-20,.52,0)]:
 u=(x*side+y*shear if side else x)
 v=z-(y*.23 if side else 0)
 keep=(u>u0-5)&(u<u1+6)&(v>v0-6)&(v<v1+5)&(c<7)
 if side:keep&=x*side>34
 else:keep&=(z<-26)&(z>-54)&(y<13.4)
 tree=cKDTree(np.array([u[keep],v[keep]]).T)
 Y=y[keep]
 vv,uu=np.mgrid[v0:v1:step,u0:u1:step]
 dd,ix=tree.query(np.stack([uu,vv],axis=2),7)
 weights=1/(dd**2+.1)
 h=(Y[ix]*weights).sum(2)/weights.sum(2)
 h=gaussian_filter(h,.54)
 print(name,uu.shape,h.min(),h.max(),h.size)
 out.append(np.rint(h.ravel()*100).astype('<i2'))
np.concatenate(out).tofile('assets/relief.bin')
