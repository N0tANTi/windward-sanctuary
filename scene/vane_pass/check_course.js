import * as T from 'three';
import {landscape} from './canyon.js';
import {pose,duration} from './course.js';
import {V} from './ink.js';

// Sample the actual built triangle soup, including the arch masonry and near
// scenery. Index only the part of the world reachable during this flight.
export function checkCourse(){
  const cells=new Map(),land=landscape(),cell=8;
  land.userData.animate(0);land.updateMatrixWorld(true);
  const car=land.getObjectByName('ore-car'),carBox=new T.Box3().setFromObject(car);
  const carAtStart=car.position.clone(),movingBox=new T.Box3(),shift=new T.Vector3();
  land.traverse(o=>{
    if(!o.isMesh)return;
    const a=o.geometry.attributes.position,indices=o.geometry.index,count=indices?.count??a.count;
    for(let i=0;i<count;i+=3){
      const p=[i,i+1,i+2].map(j=>new T.Vector3().fromBufferAttribute(a,indices?indices.getX(j):j).applyMatrix4(o.matrixWorld));
      const box=new T.Box3().setFromPoints(p);
      if(box.max.z< -328||box.min.z>8||box.max.x< -32||box.min.x>32||box.max.y<0||box.min.y>58)continue;
      const tri=new T.Triangle(...p);
      if(tri.getArea()<1e-8)continue;
      const minX=Math.floor(Math.max(-34,box.min.x-2)/cell),maxX=Math.floor(Math.min(34,box.max.x+2)/cell);
      const minZ=Math.floor(Math.max(-330,box.min.z-2)/cell),maxZ=Math.floor(Math.min(9,box.max.z+2)/cell);
      for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++){
        const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(tri);
      }
    }
  });
  const near=V(0,0,0),probe=V(0,0,0),angles=new T.Euler(0,0,0,'YXZ');
  const parts=[V(0,-.50,0),V(0,1.24,0),V(0,0,-2.18),V(0,0,2.45)];
  for(const x of [-4.98,-3,-1.5,1.5,3,4.98])parts.push(V(x,.10,.5));
  let worst={distance:Infinity},gate={distance:Infinity},carClearance=Infinity;
  for(let frame=0;frame<=duration*30;frame++){
    const t=frame/30;
    land.userData.animate(t);
    movingBox.copy(carBox).translate(shift.copy(car.position).sub(carAtStart));
    for(const lateral of [-4.4,0,4.4])for(const lift of [-1.5,0,3.6]){
      for(const roll of [-1,0,1]){
        const a=pose(t,lateral,lift,roll);
        angles.set(a.pitch,a.yaw,a.roll);
        for(const p of parts){
          probe.copy(p).applyEuler(angles);probe.x+=a.x;probe.y+=a.y;probe.z+=a.z;
          carClearance=Math.min(carClearance,movingBox.distanceToPoint(probe));
          const tris=cells.get(Math.floor(probe.x/cell)+','+Math.floor(probe.z/cell))||[];
          for(const tri of tris){
            tri.closestPointToPoint(probe,near);const distance=near.distanceTo(probe);
            if(distance<worst.distance)worst={distance,t,lateral,lift,roll,position:probe.toArray()};
            if(Math.abs(a.s-123)<4&&distance<gate.distance)gate={distance,t,lateral,lift,roll,position:probe.toArray()};
          }
        }
      }
    }
  }
  console.log(JSON.stringify({course:worst,passage:gate,movingCar:carClearance}));
  if(Math.min(worst.distance,carClearance)<.35)throw new Error('A sampled glider point approaches scenery closer than 0.35 world units');
}
