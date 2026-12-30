"""Pressure projection and passive scalar transport, pixel units per timestep."""
import cv2 as cv, numpy as np, sys
from pathlib import Path
cv.setNumThreads(2)
out=Path('.work/frames/fluid')
out.mkdir(exist_ok=True,parents=True)
h,w=352,628
y,x=np.mgrid[0:h,0:w].astype('f')
u,v,p,c=[np.zeros_like(x) for _ in range(4)]
def gauss(x,y,r):
    return np.exp(-(x*x+y*y)/(r*r))
def advect(d,a,b):
    return cv.remap(d,a,b,cv.INTER_LINEAR,borderMode=cv.BORDER_REPLICATE)
def dx(z):return cv.Sobel(z,-1,1,0,ksize=1,scale=.5)
def dy(z):return cv.Sobel(z,-1,0,1,ksize=1,scale=.5)
def solve():
    global u,v,p,c
    u[:,[0,-1]]=0
    v[[0,-1]]=0
    div=dx(u)+dy(v)
    p*=.6
    for _ in range(27):
        p=(cv.boxFilter(p,-1,(3,3),normalize=False)-p-3*div)*.125
    u-=dx(p)
    v-=dy(p)
    limit=np.maximum(1,np.sqrt(u*u+v*v)/8)
    u/=limit;v/=limit
    a=x-u;b=y-v
    u=advect(u,a,b)*.974
    v=advect(v,a,b)*.974
    c0=advect(c,a,b)
    # MacCormack error compensation with local limiter
    c=np.clip(c0+.41*(c-advect(c0,x+u,y+v)),cv.erode(c,None),cv.dilate(c,None))
for i in range(144 if 'pilot' not in sys.argv else 39):
    t=i/30
    drive=np.clip((3.12-t)*3,0,1)
    if i>5:
        for center,vel,r in [(130,1.6,34),(235,2.55,40),(357,2.2,36),(469,1.9,36)]:
            jet=center+16*np.sin(t*5+center)
            g=gauss(x-jet,y-43,r)
            v+=drive*vel*.31*g
            u+=drive*.38*np.sin(center+t*6)*g
        for j in range(14):
            a=x-55-j*39-21*np.sin(j+t*2)
            b=y-55-37*(j%4)-24*np.cos(t*3+j)
            g=gauss(a,b,18+(j%3)*11)*(.006*(-1)**j)*drive
            u+=g*b
            v-=g*a
        curl=dx(v)-dy(u)
        nx,ny=dx(abs(curl)),dy(abs(curl))
        strength=.125*curl/np.sqrt(nx*nx+ny*ny+.000001)
        u+=strength*ny
        v+=.14*c*drive-strength*nx
        c=np.maximum(c,np.clip((16+max(0,i-6)*.21-y)*.4,0,1)*np.clip((i-5)*28-abs(x-241),0,1)*drive)
        solve()
        if t>3.18:u*=.94;v*=.94
    np.stack([c,u,v],axis=2).astype('f').tofile(out/('%03d.bin'%i))
