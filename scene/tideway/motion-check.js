import * as T from 'three';
import {ride,cameraAt,sea} from './course.js';

// Collect the architecture, headlands and reef that can cross the camera-to-rider segment.
function corridor(meshes){
  const bins=new Map(),a=new T.Vector3(),b=a.clone(),c=a.clone();
  for(const mesh of meshes){
    if(!['stone','reef','cliff','landmark'].includes(mesh.material?.name))continue;
    const g=mesh.geometry,p=g.attributes.position,index=g.index;
    for(let i=0;i<(index?.count??p.count);i+=3){
      a.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
      b.fromBufferAttribute(p,index?index.getX(i+1):i+1).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(p,index?index.getX(i+2):i+2).applyMatrix4(mesh.matrixWorld);
      if(Math.max(a.z,b.z,c.z)<-5||Math.min(a.z,b.z,c.z)>28||Math.min(a.y,b.y,c.y)>9||Math.max(a.y,b.y,c.y)<-2)continue;
      const triangle=new T.Triangle(a.clone(),b.clone(),c.clone());
      for(let k=Math.floor(Math.min(a.x,b.x,c.x)/5);k<=Math.floor(Math.max(a.x,b.x,c.x)/5);k++){
        if(!bins.has(k))bins.set(k,[]);bins.get(k).push(triangle);
      }
    }
  }
  return bins;
}

export function checkMotion(cam,meshes,rider){
  const bins=corridor(meshes),ray=new T.Ray(),point=new T.Vector3(),hit=point.clone(),ndc=point.clone();
  const blocked=[];
  let maxX=0,maxY=0,travel=0,old=null,maxRelease=0,groundError=0,headAboveWater=Infinity;
  for(let i=0;i<915;i++){
    const t=i/60,r=ride(t);cameraAt(T,cam,t);cam.updateMatrixWorld();rider(t);
    const gap=rider.clearance();
    if(r.u===0)groundError=Math.max(groundError,...gap.map(Math.abs));
    maxRelease=Math.max(maxRelease,Math.min(...gap));
    if(old)travel+=Math.hypot(r.x-old.x,r.z-old.z);old=r;
    for(const height of [.23,1.34]){
      point.set(r.x,r.y+height,r.z);ndc.copy(point).project(cam);maxX=Math.max(maxX,Math.abs(ndc.x));maxY=Math.max(maxY,Math.abs(ndc.y));
      ray.origin.copy(cam.position);ray.direction.copy(point).sub(cam.position);const length=ray.direction.length();ray.direction.normalize();
      let occluded=false;
      for(let k=Math.floor(Math.min(cam.position.x,r.x)/5);k<=Math.floor(Math.max(cam.position.x,r.x)/5)&&!occluded;k++){
        for(const tri of bins.get(k)||[]){
          if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit)&&hit.distanceTo(cam.position)<length-.10){occluded=true;break;}
        }
      }
      if(occluded)blocked.push(t);
      if(height>1)for(let j=1;j<20;j++){
        const sample=ray.at(length*j/20,hit);headAboveWater=Math.min(headAboveWater,sample.y-sea(sample.x,sample.z,t));
      }
    }
  }
  return {maxX,maxY,blocked,travel,maxRelease,groundError,headAboveWater};
}
