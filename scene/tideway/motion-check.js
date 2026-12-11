import * as T from 'three';
import {ride,cameraAt,sea} from './course.js';
import jumps from './jumps.json' with {type:'json'};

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
  const blocked=[],focus=[];
  const landings=jumps.map(()=>({lowestHip:Infinity,deepestRail:Infinity,clearRail:-Infinity}));
  const turnDepth=[Infinity,Infinity];
  let maxX=0,maxY=0,travel=0,old=null,maxRelease=0,groundError=0,headAboveWater=Infinity,minKnee=Infinity;
  for(let i=0;i<915;i++){
    const t=i/60,r=ride(t);cameraAt(T,cam,t);cam.updateMatrixWorld();rider(t);
    const gap=rider.clearance();
    const pose=rider.contactPose(t);
    ndc.set(r.x,r.y+.55,r.z).project(cam);
    focus.push([.5+.5*ndc.x,.5-.5*ndc.y]);
    jumps.forEach(({landing},j)=>{
      const dt=t-landing,log=landings[j];
      if(dt>=-.025&&dt<.40){
        if(pose.hip<log.lowestHip){log.lowestHip=pose.hip;log.hipTime=dt;}
        if(Math.min(...pose.railHeights)<log.deepestRail){
          log.deepestRail=Math.min(...pose.railHeights);log.clearRail=Math.max(...pose.railHeights);log.railTime=dt;
        }
      }
      if(Math.abs(dt+.12)<1/120)log.approachHip=pose.hip;
      if(Math.abs(dt-.86)<1/120)log.exitHip=pose.hip;
    });
    if(t>7&&t<10.4)for(let side=0;side<2;side++)turnDepth[side]=Math.min(turnDepth[side],pose.railHeights[side]);
    if(r.u===0){
      groundError=Math.max(groundError,...gap.map(Math.abs));minKnee=Math.min(minKnee,pose.kneeHeight);
    }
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
  return {maxX,maxY,blocked,travel,maxRelease,groundError,headAboveWater,minKnee,landings,turnDepth,focus};
}
