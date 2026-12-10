import * as T from 'three';
import {rgb} from './material.js';
import {seed} from './course.js';

export function tiledRoof(batch,x,y,z,w,d){
  const random=seed(177+Math.round(w*16+d*81+Math.abs(x+z)*11));
  const h=w*.32,wx=w*.56,dz=d*.56,ridge=dz*.62;
  const P=(a,b,c)=>new T.Vector3(a+x,b+y,c+z);
  const eaves=[P(-wx,0,-dz),P(wx,0,-dz),P(wx,0,dz),P(-wx,0,dz)];
  const top=[P(0,h,-ridge),P(0,h,-ridge),P(0,h,ridge),P(0,h,ridge)];
  const positions=[],colors=[];
  function face(a,b,c,color){
    positions.push(...a.toArray(),...b.toArray(),...c.toArray());
    for(let k=0;k<3;k++)colors.push(color.r,color.g,color.b);
  }
  const glaze=[0x426c63,0x527c68,0x608771,0x6d9075,0x497668,0x658474].map(rgb);
  const port=(a,b,c,e,u,v)=>a.clone().lerp(b,u).lerp(c.clone().lerp(e,u),v);
  for(let side=0;side<4;side++){
    const next=(side+1)%4,a=eaves[side],b=eaves[next],c=top[side],e=top[next];
    const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if(normal.y<0)normal.negate();
    const n=Math.ceil(a.distanceTo(b)/.47),rows=Math.max(5,Math.round(h/.33));
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
      const u=i/n,v=j/rows;
      const bl=port(a,b,c,e,u,v),br=port(a,b,c,e,(i+1)/n,v);
      const tl=port(a,b,c,e,u,(j+1)/rows),tr=port(a,b,c,e,(i+1)/n,(j+1)/rows);
      const edge=bl.clone().lerp(br,.47).addScaledVector(normal,.089);
      const peak=tl.clone().lerp(tr,.47).addScaledVector(normal,.036);
      const color=glaze[Math.floor(random()*glaze.length)].clone().multiplyScalar(.91+random()*.10);
      face(bl,tl,peak,color);face(bl,peak,edge,color);
      color.multiplyScalar(1.045);face(edge,peak,tr,color);face(edge,tr,br,color);
      if(j>0){const under=color.clone().multiplyScalar(.65);face(bl,edge,edge.clone().addScaledVector(normal,-.07),under);face(edge,br,br.clone().addScaledVector(normal,-.07),under);}
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  // Correct winding on the outward faces of the hip roof.
  const normals=geo.attributes.normal;
  for(let i=0;i<normals.count;i++){if(normals.getY(i)<0)normals.setXYZ(i,-normals.getX(i),-normals.getY(i),-normals.getZ(i));}
  batch.parts.push(geo);
  batch.box(x,y-.04,z,wx*2+.10,.19,dz*2+.10,0xb7915f);
  batch.box(x,y+h+.025,z,.19,.20,ridge*2+.28,0x83977a);
}
