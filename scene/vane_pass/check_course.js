import * as T from 'three';
import {landscape} from './canyon.js';
import {pose,duration,cameraStation,frameFlight,takeAt,shutterTimes} from './course.js';
import {V} from './ink.js';
import {joints,bendPoint} from './wingbeat.js';
import {beacon,flightShots,gates,volleys} from './encounters.js';

// Sample the actual built triangle soup, including the arch masonry and near
// scenery. Index only the part of the world reachable during this flight.
export function checkCourse(){
  const cells=new Map(),land=landscape(),cell=8;
  land.userData.animate(0);land.updateMatrixWorld(true);
  const car=land.getObjectByName('ore-car'),carBox=new T.Box3().setFromObject(car);
  const carAtStart=car.position.clone(),movingBox=new T.Box3(),shift=new T.Vector3();
  const barges=[0,1,2].map(i=>{
    const ship=land.getObjectByName('barge-'+i);
    const bounds=new T.Box3();
    ship.children.forEach(child=>{child.geometry.computeBoundingBox();bounds.union(child.geometry.boundingBox);});
    return {ship,bounds,inverse:new T.Matrix4()};
  });
  let cameraBarge=Infinity,gliderBarge=Infinity;
  const local=V(0,0,0);
  // Bound every angle of the moving bucket wheel, including its cutting teeth.
  const wheel=land.getObjectByName('bucket-wheel'),inverseWheel=wheel.matrixWorld.clone().invert();
  let radius=0,front=-Infinity,back=Infinity,wheelClearance=Infinity;
  const wheelScale=wheel.getWorldScale(V(0,0,0)).x;
  for(const child of wheel.children){
    const coords=child.geometry.attributes.position;
    for(let i=0;i<coords.count;i++){
      radius=Math.max(radius,Math.hypot(coords.getX(i),coords.getY(i)));
      front=Math.max(front,coords.getZ(i));back=Math.min(back,coords.getZ(i));
    }
  }
  function checkWheel(x,y,z){
    local.set(x,y,z).applyMatrix4(inverseWheel);
    const radial=Math.max(0,Math.hypot(local.x,local.y)-radius);
    const axial=Math.max(0,local.z-front,back-local.z);
    wheelClearance=Math.min(wheelClearance,Math.hypot(radial,axial)*wheelScale);
  }
  land.traverse(o=>{
    if(!o.isMesh)return;
    const a=o.geometry.attributes.position,indices=o.geometry.index,count=indices?.count??a.count;
    for(let i=0;i<count;i+=3){
      const p=[i,i+1,i+2].map(j=>new T.Vector3().fromBufferAttribute(a,indices?indices.getX(j):j).applyMatrix4(o.matrixWorld));
      const box=new T.Box3().setFromPoints(p);
      if(box.max.z< -710||box.min.z>26||box.max.x< -145||box.min.x>220||box.max.y<0||box.min.y>145)continue;
      const tri=new T.Triangle(...p);
      if(tri.getArea()<1e-8)continue;
      const minX=Math.floor(Math.max(-147,box.min.x-2)/cell),maxX=Math.floor(Math.min(222,box.max.x+2)/cell);
      const minZ=Math.floor(Math.max(-712,box.min.z-2)/cell),maxZ=Math.floor(Math.min(28,box.max.z+2)/cell);
      for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++){
        const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(tri);
      }
    }
  });
  const near=V(0,0,0),probe=V(0,0,0),angles=new T.Euler(0,0,0,'YXZ');
  const view=new T.PerspectiveCamera(60,16/9,.16,1450);
  const ray=new T.Raycaster(),solids=[],occluded=[];
  land.traverse(o=>{if(o.isMesh&&!o.material.transparent)solids.push(o);});
  let screenEdge=0;
  const parts=[V(0,-.50,0),V(0,1.24,0),V(0,0,-2.18),V(0,0,2.45)];
  for(const x of [-4.98,-3,-1.5,1.5,3,4.98])parts.push(V(x,.10,.5),V(x,.22,-.55));
  let worst={distance:Infinity},gate={distance:Infinity},carClearance=Infinity;
  let previous=pose(0),peakRollStep=0,travel=0,peakSpeed=0,archSeconds,staticCamera=Infinity;
  const sections=Array.from({length:10},()=>({distance:Infinity}));
  for(let frame=0;frame<=duration*60;frame++){
    const t=frame/60;
    const automatic=pose(t);
    if(automatic.s<=150)peakRollStep=Math.max(peakRollStep,Math.abs(automatic.roll-previous.roll)*180/Math.PI);
    const distance=Math.hypot(automatic.x-previous.x,automatic.y-previous.y,automatic.z-previous.z);
    travel+=distance;peakSpeed=Math.max(peakSpeed,distance*60);
    if(archSeconds===undefined&&automatic.s>=123)archSeconds=t;
    previous=automatic;
    frameFlight(view,t,automatic);
    if(shutterTimes(t).some(time=>takeAt(time)!==takeAt(t)))throw new Error('Shutter crosses a cut');
    angles.set(automatic.pitch,automatic.yaw,automatic.roll);
    const jointPair=[joints(t,-1,automatic.roll),joints(t,1,automatic.roll)];
    for(const part of parts){
      if(part.x)bendPoint(probe,part.x,part.y,part.z,jointPair[Number(part.x>0)]);
      else probe.copy(part);
      probe.applyEuler(angles).add(V(automatic.x,automatic.y,automatic.z)).project(view);
      screenEdge=Math.max(screenEdge,Math.abs(probe.x),Math.abs(probe.y));
    }
    land.userData.animate(t);
    if(frame%6===0&&takeAt(t).view!=='tail'){
      land.updateMatrixWorld(true);
      const dir=probe.set(automatic.x,automatic.y,automatic.z).sub(view.position);
      ray.near=.2;ray.far=dir.length()-.3;ray.set(view.position,dir.normalize());
      if(ray.intersectObjects(solids,false).length)occluded.push(t);
    }
    for(const b of barges){b.ship.updateWorldMatrix(true,false);b.inverse.copy(b.ship.matrixWorld).invert();}
    movingBox.copy(carBox).translate(shift.copy(car.position).sub(carAtStart));
    for(const lateral of [-4.4,0,4.4])for(const lift of [-1.5,0,3.6]){
      const camera=cameraStation(t,lateral,lift);
      const positions=camera.fov?[camera,cameraStation(t,lateral,lift,true)]:[camera];
      for(const eye of positions){
        probe.set(eye.x,eye.y,eye.z);
        checkWheel(probe.x,probe.y,probe.z);
        for(const tri of cells.get(Math.floor(probe.x/cell)+','+Math.floor(probe.z/cell))||[]){
          tri.closestPointToPoint(probe,near);staticCamera=Math.min(staticCamera,near.distanceTo(probe));
        }
        for(const b of barges)cameraBarge=Math.min(cameraBarge,b.bounds.distanceToPoint(local.copy(probe).applyMatrix4(b.inverse))*b.ship.scale.x);
      }
      for(const roll of [-1,0,1]){
        const a=pose(t,lateral,lift,roll);
        angles.set(a.pitch,a.yaw,a.roll);
        const left=joints(t,-1,a.roll),right=joints(t,1,a.roll);
        for(const p of parts){
          if(p.x)bendPoint(probe,p.x,p.y,p.z,p.x<0?left:right);else probe.copy(p);
          probe.applyEuler(angles);probe.x+=a.x;probe.y+=a.y;probe.z+=a.z;
          checkWheel(probe.x,probe.y,probe.z);
          carClearance=Math.min(carClearance,movingBox.distanceToPoint(probe));
          for(const b of barges)gliderBarge=Math.min(gliderBarge,b.bounds.distanceToPoint(local.copy(probe).applyMatrix4(b.inverse))*b.ship.scale.x);
          const tris=cells.get(Math.floor(probe.x/cell)+','+Math.floor(probe.z/cell))||[];
          for(const tri of tris){
            tri.closestPointToPoint(probe,near);const distance=near.distanceTo(probe);
            if(distance<worst.distance)worst={distance,t,lateral,lift,roll,position:probe.toArray()};
            const slot=Math.min(9,Math.floor(t/4));if(distance<sections[slot].distance)sections[slot]={distance,t,x:probe.x,y:probe.y,z:probe.z};
            if(Math.abs(a.s-123)<4&&distance<gate.distance)gate={distance,t,lateral,lift,roll,position:probe.toArray()};
          }
        }
      }
    }
  }
  console.log(JSON.stringify({course:worst,passage:gate,movingCar:carClearance,cameraBarge,gliderBarge,staticCamera,
    wheelClearance,travel,peakSpeed,archSeconds,screenEdge,approachMaxDegreesPerFrame:peakRollStep}));
  if(screenEdge>.97)throw new Error('Aircraft clipped by the film frame');
  console.log('Exterior shots, occluded pilot at 10 Hz:',JSON.stringify(occluded));
  if(occluded.some((t,i)=>i>=3&&t-occluded[i-3]<.31))throw new Error('Scenery hides the pilot for four consecutive samples');
  if(peakRollStep>1.5)throw new Error('Abrupt bank change in the approach');
  if(worst.distance<.35)console.log(JSON.stringify(sections));
  if(Math.min(worst.distance,carClearance,gliderBarge,cameraBarge,staticCamera,wheelClearance)<.35)throw new Error('Sampled clearance below 0.35 world units');
  const shots=flightShots(),hits=shots.filter(s=>s.target>=0);
  const breaks=new Set(hits.filter(s=>s.terminal).map(s=>s.target));
  const miss=Math.max(...hits.map(s=>s.end.distanceTo(beacon(s.target,s.arrival))));
  const end=hits.find(s=>s.terminal)?.arrival,cleanSeconds=duration-(
    gates[0].end-gates[0].start+end+.86-gates[1].start);
  console.log(JSON.stringify({shots:shots.length,hits:hits.length,cleared:breaks.size,cleanSeconds,maxContactError:miss}));
  if(gates.length!==2||volleys.length!==1||shots.length!==2||breaks.size!==1||!breaks.has(1)||
      hits.length!==2||miss>.02||!(cleanSeconds>=35))throw new Error('Encounter spacing or contact regression');
}
