"""Headless OpenGL. The positive screen Y direction is down, including readback."""
from pathlib import Path
from bisect import bisect_right
import moderngl as gl
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from ink import six
import nature
import plates
from motion import CUTS, SHOTS, camera, animate, smooth

HERE=Path(__file__).resolve().parent
FULL="""#version 330
out vec2 uv;
void main(){
    uv=vec2((gl_VertexID&1)*2,(gl_VertexID>>1)*2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
}"""
OBJ="""#version 330
in vec2 uv; in float light;
uniform sampler2D art;
uniform float blur;
out vec4 frag;
void main(){
    vec4 c=texture(art,uv,blur);
    frag=vec4(c.rgb*light,c.a);
}"""
ADD="""#version 330
in vec2 uv; uniform sampler2D src;
uniform float weight;
out vec4 frag;
void main(){frag=texture(src,uv)*weight;}
"""


def distance():
    a=np.arange(840)+.5
    p=np.stack(np.meshgrid(a,a),-1)*1000/len(a)
    curve=six(np.linspace(0,1,2500))
    d,_=cKDTree(curve).query(p,workers=6)
    return d[...,None].astype('f')


def grain():
    rng=np.random.default_rng(145)
    fine=rng.normal(size=(1700,1700)).astype('f')
    fibre=gaussian_filter(fine,(1.2,6),mode='wrap')+gaussian_filter(fine,(5,1.1),mode='wrap')
    cloud=gaussian_filter(fine,53,mode='wrap')
    return np.stack([np.clip(128+v/v.std()*42,0,255) for v in (fine,fibre,cloud)],2).astype('u1')


class Renderer:
    shots=SHOTS
    cuts=CUTS
    camera=staticmethod(camera)
    animate=staticmethod(animate)
    finish_shader='finish.frag'
    labels=dict(garden='stems',leaves='stems',bloom='stems',flight='')

    def __init__(self,size):
        self.ctx=g=gl.create_standalone_context()
        print(g.info['GL_RENDERER'],flush=True)
        read=lambda file:(HERE/file).read_text()
        self.page=g.program(vertex_shader=FULL,fragment_shader=read('page.frag'))
        self.obj=g.program(vertex_shader=read('object.vert'),fragment_shader=OBJ)
        self.add=g.program(vertex_shader=FULL,fragment_shader=ADD)
        self.finish=g.program(vertex_shader=FULL,fragment_shader=read(self.finish_shader))
        self.full={p:g.vertex_array(p,[]) for p in [self.page,self.add,self.finish]}
        self.mesh=[self.grid(1),self.grid(24),self.grid(12)]
        self.page['field']=1
        self.finish['stock']=2
        self.field=self.texture(distance(),False)
        self.stock=self.texture(grain())
        self.stock.repeat_x=self.stock.repeat_y=True
        self.field.use(1)
        self.stock.use(2)
        self.cache={}
        self.targets=[]
        for dtype in ['f1','f2','f1']:
            tex=g.texture((size,size),4,dtype=dtype)
            tex.repeat_x=tex.repeat_y=False
            self.targets.append(g.framebuffer([tex]))

    def grid(self,n):
        a=np.linspace(0,1,n+1)
        pts=np.stack(np.meshgrid(a,a),-1).astype('f')
        ids=(np.arange((n+1)**2).reshape(n+1,n+1)[:-1,:-1,None]+
             [0,1,n+2,0,n+2,n+1]).astype('i4')
        return self.ctx.vertex_array(self.obj,[(self.ctx.buffer(pts),'2f','pos')],
                                     self.ctx.buffer(ids))

    def texture(self,a,mips=True):
        h,w,d=a.shape
        if d==4:
            # Premultiplied mipmaps avoid dark fringes at fine antennae and petals.
            a=a.copy()
            a[:,:,:3]=((a[:,:,:3].astype('uint16')*a[:,:,3:]+127)//255).astype('u1')
        t=self.ctx.texture((w,h),d,a.tobytes(),dtype='f1' if mips else 'f4')
        t.repeat_x=t.repeat_y=False
        if mips:t.build_mipmaps()
        return t

    def art(self,name):
        if name not in self.cache:
            if name[-1].isdigit():
                a=dict(wing=nature.wing,body=nature.body,pet=nature.tissue,
                       heart=nature.stamens,dial=plates.dial)[name[:-1]](int(name[-1]))
            else:
                a=plates.hand() if name=='hand' else plates.plate(name)
            self.cache[name]=self.texture(a)
        self.cache[name].use(0)

    def draw(self,name,xy,a,w,kind=0,joint=(0,0,0),blur=0):
        if max(abs(xy[0]-self.cx),abs(xy[1]-self.cy))>self.rad+w*.75:return
        self.art(name)
        self.obj['pose']=(*xy,a,w)
        self.obj['joint']=joint
        self.obj['kind']=kind
        self.obj['blur']=blur
        self.mesh[kind].render()

    def layer(self,shot,j):
        loc,z,a=self.camera(shot,j)
        self.cx,self.cy=loc
        self.rad=710/z
        for p in [self.page,self.obj]:
            p['center']=loc
            p['zoom']=z
            p['theta']=a
        item=shot[2]
        label=self.labels.get(item,item)
        plate=bool(label)
        if plate:self.art(label)
        self.page['printed']=plate
        self.page['style']=shot[1]
        self.page['t']=j/24
        self.ctx.disable(gl.BLEND)
        self.full[self.page].render(vertices=3)
        self.ctx.enable(gl.BLEND)
        self.ctx.blend_func=gl.ONE,gl.ONE_MINUS_SRC_ALPHA
        self.animate(self.draw,shot,j)

    def frame(self,i,proof=False):
        shot=self.shots[bisect_right(self.cuts,i)-1]
        single,acc,dest=self.targets
        # Sample the shutter only within a shot. The previous page never ghosts.
        n=1 if proof else (10 if 370<=i<401 or i<16 or i>=486 else
                           5 if shot[2]=='flight' or 354<=i<=418 else 2)
        acc.clear()
        self.add['weight']=1/n
        for k in range(n):
            single.use()
            j=i+(.45*((k+.5)/n-.30) if n>1 else 0)
            self.layer(shot,max(shot[0],j))
            acc.use()
            self.ctx.blend_func=gl.ONE,gl.ONE
            single.color_attachments[0].use(0)
            self.full[self.add].render(vertices=3)
        dest.use()
        self.ctx.disable(gl.BLEND)
        self.finish['zoom']=self.camera(shot,i)[1]
        self.finish['soft']=.007*smooth((i-377)/6)*(1-smooth((i-384)/7))
        self.finish['cover']=float(shot[2]=='title')
        self.finish['idx']=i
        acc.color_attachments[0].use(0)
        self.full[self.finish].render(vertices=3)
        return dest.read(components=3,alignment=1)
