"""Small triangle rasterizer front end for the index-free OpenGL laboratory meshes."""
from functools import lru_cache
from pathlib import Path

import moderngl
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from archive import desk, room

HERE=Path(__file__).resolve().parent
BOX=np.array([(x,y,z) for z in (-.5,.5) for x,y in
              ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))])
BOX_FACES=((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))


def unit(v):
    return v / np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1.e-9)


@lru_cache(maxsize=24)
def circle(n):
    a=np.arange(n)*2*np.pi/n
    return np.cos(a)[:,None],np.sin(a)[:,None]


class Geometry:
    def __init__(self):
        self.parts=[]
        self.pivot=(0,0,0)
        self.legends=Image.new("L",(1024,1024))
        self.font=ImageFont.truetype("simhei.ttf",50)
        self.rows={}

    def triangles(self,positions,normals,material,uv=None):
        xyz=np.asarray(positions).reshape(-1,3)
        vertices=np.empty((len(xyz),12),dtype="f")
        vertices[:,:3]=xyz
        vertices[:,3:6]=np.asarray(normals).reshape(-1,3)
        vertices[:,6]=material
        vertices[:,7:10]=self.pivot
        vertices[:,10:]=(-1,-1) if uv is None else uv
        self.parts.append(vertices)

    def surface(self,verts,faces,mat):
        xyz=np.asarray(verts)
        idx=[(face[0],face[k],face[k+1]) for face in faces for k in range(1,len(face)-1)]
        points=xyz[idx,:]
        n=unit(np.cross(points[:,1]-points[:,0],points[:,2]-points[:,0]))
        self.triangles(points,np.repeat(n,3,axis=0),mat)

    def box(self,mid,size,mat):
        if min(size)<.035:
            self.surface(BOX*size+mid,BOX_FACES,mat)
            return
        half=np.array(size)/2
        bevel=min(.014,min(size)*.09)
        core=half-bevel
        cells=np.array([(4*j+i,4*j+i+1,4*j+i+5,4*j+i,4*j+i+5,4*j+i+4)
                        for j in range(3) for i in range(3)]).ravel()
        for axis in range(3):
            a,b=(axis+1)%3,(axis+2)%3
            u,v=np.meshgrid([-half[a],-core[a],core[a],half[a]],[-half[b],-core[b],core[b],half[b]])
            for side in (-1,1):
                p=np.empty((16,3))
                p[:,axis]=side*half[axis]
                p[:,a],p[:,b]=u.ravel(),v.ravel()
                nearest=np.clip(p,-core,core)
                norm=unit(p-nearest)
                self.triangles((nearest+norm*bevel+mid)[cells],norm[cells],mat)

    def ellipsoid(self,mid,radii,mat):
        phi,theta=np.meshgrid(np.linspace(-np.pi/2,np.pi/2,15),np.linspace(0,2*np.pi,39))
        sphere=np.stack((np.cos(theta)*np.cos(phi),np.sin(theta)*np.cos(phi),np.sin(phi)),axis=-1).reshape(-1,3)
        idx=np.array([(i,i+1,i+16,i,i+16,i+15) for i in range(len(sphere)-16) if (i+1)%15]).ravel()
        self.triangles((sphere*radii+mid)[idx],unit(sphere/np.array(radii))[idx],mat)

    def rod(self,a,b,r,mat,sides=24):
        a,b=np.asarray(a),np.asarray(b)
        axis=unit(b-a)
        u=unit(np.cross(axis,(0,0,1) if abs(axis[2])<.9 else (0,1,0)))
        v=np.cross(axis,u)
        c,s=circle(sides)
        norm=c*u+s*v
        rings=np.vstack((a+r*norm,b+r*norm))
        j=np.arange(sides)
        k=(j+1)%sides
        idx=np.column_stack((j,k,k+sides,j,k+sides,j+sides)).ravel()
        self.triangles(rings[idx],norm[idx%sides],mat)
        for center,end in [(a,-1),(b,1)]:
            points=np.stack((np.broadcast_to(center,norm.shape),center+r*norm,center+r*norm[k]),axis=1)
            self.triangles(points,np.broadcast_to(end*axis,points.shape),mat)

    def caption(self,words,xyz,size,ink=2):
        if words not in self.rows:
            row=len(self.rows)*64
            assert row+64<=1024
            ImageDraw.Draw(self.legends).text((1,row+3),words,font=self.font,fill=255,anchor="lt")
            self.rows[words]=(row,int(self.font.getlength(words))+3)
        row,w=self.rows[words]
        x,y,z=xyz
        h=size
        pts=np.array([(x,y,z+h),(x+w/64*h,y,z+h),(x+w/64*h,y,z),(x,y,z)])
        ids=[0,2,1,0,3,2]
        uv=np.array([(0,row),(w,row),(w,row+64),(0,row+64)])/1024
        self.triangles(pts[ids],[(0,-1,0)]*6,ink,uv[ids])


def camera(pos,target,lens):
    forward=unit(target-pos)
    side=unit(np.cross(forward,(0,0,1)))
    up=np.cross(side,forward)
    view=np.eye(4)
    view[:3,:3]=np.stack((side,up,-forward))
    view[:3,3]=-view[:3,:3]@pos
    near,far=.035,40.
    scale=2*lens/36.
    proj=np.array([[scale,0,0,0],[0,scale*4/3,0,0],[0,0,-(far+near)/(far-near),
                   -2*near*far/(far-near)],[0,0,-1,0]])
    return np.ascontiguousarray((proj@view).T,dtype="f")


class Laboratory:
    def __init__(self,gl,size):
        self.gl=gl
        self.prog=gl.program(vertex_shader=(HERE/"lab.vert").read_text(),
                             fragment_shader=(HERE/"lab.frag").read_text())
        self.prog["legends"]=3
        self.prog["shadowMap"]=5
        self.shadow_program=gl.program(vertex_shader=(HERE/"lab.vert").read_text(),
                                      fragment_shader="#version 330\nvoid main(){}")
        self.shadow=gl.depth_texture((1536,1152))
        self.shadow.compare_func=""
        self.shadow.repeat_x=self.shadow.repeat_y=False
        self.shadow_target=gl.framebuffer(depth_attachment=self.shadow)
        self.views={}
        for construct in (room,desk):
            mesh=Geometry()
            cameras=construct(mesh)
            buf=gl.buffer(np.concatenate(mesh.parts).tobytes())
            vao=gl.vertex_array(self.prog,[(buf,"3f 3f 1f 3f 2f","pos","normal","slot","pivot","texcoord")])
            shadow_vao=gl.vertex_array(self.shadow_program,[(buf,"3f 16x 3f 8x","pos","pivot")])
            ink=gl.texture(mesh.legends.size,1,mesh.legends.tobytes())
            ink.build_mipmaps()
            lamp=np.array((-2.35,-3.05,3.42) if construct==room else (-1.3,-2.1,2.42))
            focus=np.array((-.10,.75,.47) if construct==room else (0.,-.15,.4))
            light_matrix=camera(lamp,focus,15. if construct==room else 22.)
            for name,pos,target,lens in cameras:
                self.views[name]=(vao,shadow_vao,ink,np.array(pos),np.array(target),lens,lamp,light_matrix)
        self.color=gl.texture(size,3)
        self.depth=gl.depth_texture(size)
        self.depth.compare_func=""
        self.target=gl.framebuffer([self.color],self.depth)

    def draw(self,name,t,age):
        vao,shadow_vao,ink,pos,target,lens,lamp,light_matrix=self.views[name]
        ink.use(3)
        drift=np.array([.009*np.sin(t*.7),-.016*age,.005*np.cos(t*.5)])
        eye=pos+drift
        self.prog["viewProj"].write(camera(eye,target,lens))
        self.prog["eye"]=tuple(eye)
        self.prog["time"]=t
        self.prog["lamp"]=tuple(lamp)
        self.prog["lightProj"].write(light_matrix)
        self.shadow_program["time"]=t
        self.shadow_program["viewProj"].write(light_matrix)
        self.gl.enable(moderngl.DEPTH_TEST)
        self.shadow_target.use()
        self.shadow_target.clear(depth=1)
        shadow_vao.render()
        self.shadow.use(5)
        self.target.use()
        self.target.clear(.024,.039,.042,depth=1)
        vao.render()
        self.gl.disable(moderngl.DEPTH_TEST)
