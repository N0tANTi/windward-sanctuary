import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rgb} from './material.js';
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,14,10);
export const boxGeo=cube,ballGeo=sphere;
export function tint(g,hex){
  const c=rgb(hex),a=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3){a[i]=c.r;a[i+1]=c.g;a[i+2]=c.b;}
  g.setAttribute('color',new T.BufferAttribute(a,3));return g;
}
export class Batch {
  parts=[];
  put(source,x,y,z,sx,sy,sz,col,rx=0,ry=0,rz=0){
    const g=source.index?source.toNonIndexed():source.clone();
    g.deleteAttribute('uv');
    const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
    g.applyMatrix4(m);this.parts.push(tint(g,col));return this;
  }
  box(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){return this.put(cube,x,y,z,w,h,d,c,rx,ry,rz);}
  ball(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){return this.put(sphere,x,y,z,w,h,d,c,rx,ry,rz);}
  mesh(material){const g=mergeGeometries(this.parts);this.parts.forEach(p=>p.dispose());this.parts=[];return new T.Mesh(g,material);}
}
export function prism(points,depth,bevel=0){
  const shape=new T.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:12});g.translate(0,0,-depth/2);return g;
}
export function tapered(start,end,r1,r2,sides=9){
  const a=new T.Vector3(...start),b=new T.Vector3(...end),dir=b.clone().sub(a);
  const g=new T.CylinderGeometry(r2,r1,dir.length(),sides);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
  const mid=a.add(b).multiplyScalar(.5);return g.translate(mid.x,mid.y,mid.z);
}
