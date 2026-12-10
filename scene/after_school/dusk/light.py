"""A continuous dusk grade; all plates use the same screen-space illumination."""
import cv2
import numpy as np


class Dusk:
    def __init__(self,w,h,x=0,y=0,character=False):
        yy,xx=np.ogrid[y:y+h,x:x+w]
        xx=xx.astype('f')/2560;yy=yy.astype('f')/1440
        sunset=np.exp(-((xx-.94)/.57)**2-((yy+.04)/.63)**2)
        bounce=np.exp(-((xx-.24)/.37)**2-((yy-.46)/.58)**2)
        if character:
            self.tint=np.stack((9+4*bounce,2+4*bounce,2+5*sunset),axis=-1)
            exposure=.94+.02*sunset+.018*bounce
            saturation=.94
        else:
            self.tint=np.stack((11+6*bounce-4*sunset,1+4*bounce+4*sunset,2+13*sunset),axis=-1)
            exposure=.82+.095*sunset+.035*bounce
            saturation=.84
        self.exposure=exposure[:,:,None]
        self.matrix=np.tile(np.float32([.0722,.7152,.2126]),(3,1))*(1-saturation)+np.eye(3,dtype='f')*saturation
        self.character=character

    def apply(self,bgr,flash=0):
        a=cv2.transform(bgr.astype('f'),self.matrix)
        a*=self.exposure
        a+=self.tint
        if not self.character:
            # Pull the brick-red floor toward muted rose, leaving neutral paper alone.
            warm=np.clip((bgr[:,:,2].astype('f')-bgr[:,:,0]-20)/125,0,1)
            a[:,:,0]+=warm*12
            a[:,:,2]-=warm*10
        elif flash>0:
            a+=np.array([6,10,5],np.float32)*flash
        return np.clip(a+.5,0,255).astype(np.uint8)
