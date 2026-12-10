import * as T from 'three';
import {V,clamp,ease} from './ink.js';
import {pose} from './course.js';
import {bendPoint,joints} from './wingbeat.js';

// Times are flight seconds. Each saltern beacon flies into the lane, tracks the
// pilot for a short run, then climbs away if its two charge cells survive.
export const gates=[
  {start:.8,end:8.25,side:1,lead:1.35,shots:[3.17,3.72,4.43]},
  {start:10.6,end:17.4,side:-1,lead:1.50,shots:[13.05,13.58,14.34]},
  {start:18.4,end:25.90,side:1,lead:1.55,shots:[20.95,21.54,22.22]},
  {start:24.05,end:31.70,side:-1,lead:1.68,shots:[26.55,27.12,27.83]},
  {start:31.0,end:39.45,side:1,lead:1.70,shots:[33.95,34.52,35.26]}
];
export function beacon(i,t){
  const g=gates[i],age=t-g.start,k=pose(t+g.lead);
  const enter=1-ease(0,2.15,age),exit=ease(g.end-2.1,g.end,t);
  const offset=g.side*(2.35+enter*11+exit*13)+2.65*Math.sin(1.28*age+i);
  return V(k.x+offset*Math.cos(k.yaw),k.y+2.0+enter*4+exit*8+.80*Math.cos(age*1.61+i),
    k.z-offset*Math.sin(k.yaw));
}
export function fired(t,side,k,previous,loose=false){
  const rot=new T.Euler(k.pitch,k.yaw,k.roll,'YXZ');
  const start=muzzle(t,side,k.roll).applyEuler(rot).add(V(k.x,k.y,k.z));
  const ahead=V(0,0,-1).applyEuler(rot),speed=72;
  let target=-1,terminal=false,arrival=t+.92,end=start.clone().addScaledVector(ahead,speed*.92);
  for(let i=0;i<gates.length;i++){
    const g=gates[i];if(t<g.start+.38||t>g.end-.65)continue;
    if(previous.some(s=>s.target===i&&s.terminal))continue;
    let dt=.38,point;
    for(let step=0;step<6;step++){point=beacon(i,t+dt);dt=start.distanceTo(point)/speed;}
    const direction=point.clone().sub(start).normalize();
    if(ahead.dot(direction)<.812||dt>.91)continue;
    if(loose){end=point.clone().add(V(side*3.8,2.6,0));arrival=t+start.distanceTo(end)/speed;break;}
    end=point;arrival=t+dt;target=i;terminal=previous.some(s=>s.target===i);break;
  }
  return {t,side,start,end,arrival,target,terminal};
}
export function muzzle(t,side,bank){
  return bendPoint(V(0,0,0),side*2.04,.33,-1.65,joints(t,side,bank));
}
export function flightShots(){
  const shots=[];
  for(const gate of gates)gate.shots.forEach((t,j)=>{
    shots.push(fired(t,shots.length%2?1:-1,pose(t),shots,j===0));
  });
  return shots;
}
export function progress(shot,t){return clamp((t-shot.t)/(shot.arrival-shot.t),0,1);}
