"""Recover gamepad drift and the two shin angles from the registered actor layer."""
import subprocess as sp
import cv2
import numpy as np


def motion(folder):
    w,h=659,387
    args=['ffmpeg','-v','error','-i',str(folder/'character.mov'),'-vf',f'scale={w}:{h}',
          '-threads','2','-f','rawvideo','-pix_fmt','bgra','-']
    frames=[]
    template=None
    with sp.Popen(args,stdout=sp.PIPE) as proc:
        while raw:=proc.stdout.read(w*h*4):
            img=np.frombuffer(raw,np.uint8).reshape(h,w,4)
            b,g,r,a=cv2.split(img.astype(np.int16))
            skin=(r>138)&(b>118)&(r-g>7)&(b-g>1)&(b-g<45)&(r-b<51)&(a>180)
            angles=[]
            for y in range(342,402,3):
                row=skin[y-194,748-396:1040-396]
                # Ignore isolated pixels on printed magazine covers.
                edges=np.where(np.diff(np.r_[False,row,False]))[0].reshape(-1,2)
                runs=[(l+748,q+748) for l,q in edges if q-l>8]
                if runs:
                    lx,r0=runs[0]; l1,rx=runs[-1]
                    left=lx+min(10,(r0-lx)/2)
                    right=rx-min(10,(rx-l1)/2)
                    angles.append([np.arctan2(left-858,451-y),np.arctan2(right-884,473-y)])
            angles=np.median(angles,axis=0) if angles else (frames[-1][:2] if frames else [0,0])
            gray=cv2.cvtColor(img[:,:,:3],cv2.COLOR_BGR2GRAY)
            # Features of the controller do not depend on the outline of the sleeve.
            if template is None:template=gray[261:285,35:66].copy()
            roi=gray[239:319,:115]
            _,quality,_,(px,py)=cv2.minMaxLoc(cv2.matchTemplate(roi,template,cv2.TM_CCOEFF_NORMED))
            dx,dy=(px-35,py+239-261) if quality>.42 else (frames[-1][2:4] if frames else (0,0))
            flash=np.percentile(g[247:294,28:90][a[247:294,28:90]>200],78)
            frames.append([*angles,dx,dy,flash])
        if proc.wait()!=0 or len(frames)!=401:raise ValueError('Expected a complete 401-frame performance.')
    arr=np.array(frames)
    for i in range(5):
        med=np.median(np.lib.stride_tricks.sliding_window_view(np.pad(arr[:,i],(2,2),mode='edge'),5),axis=1)
        arr[:,i]=np.convolve(np.pad(med,(2,2),mode='edge'),[.08,.2,.44,.2,.08],'valid')
    arr[:,0:2]=np.clip(arr[:,0:2],-.75,.96)
    arr[:,2:4]=np.clip(arr[:,2:4],[-35,-14],[24,16])
    arr[:,4]=np.clip((arr[:,4]-197)/33,0,1)
    return arr
