import * as T from 'three';
import {V,clamp,ease} from './ink.js';
import {pose} from './course.js';
import {bendPoint,joints} from './wingbeat.js';

// Times are flight seconds. Each saltern beacon flies into the lane, tracks the
// pilot for a short run, then climbs away if its two charge cells survive.
export const gates=[
  {start:6.15,end:8.05,side:1,lead:.78,shots:[]},
  {start:30.45,end:33.45,side:-1,lead:.82,shots:[31.63,31.95]}
];
export function beacon(i,t){
  const g=gates[i],age=t-g.start,k=pose(t+g.lead);
  const enter=1-ease(0,1.45,age),exit=ease(g.end-1.10,g.end,t);
  const offset=g.side*(3.3+enter*9+exit*13)+2.05*Math.sin(1.78*age+i);
  return V(k.x+offset*Math.cos(k.yaw),k.y+3.15+enter*4+exit*8+.80*Math.cos(age*1.61+i),
    k.z-offset*Math.sin(k.yaw));
}
export function fired(t,side,k,previous){
  const rot=new T.Euler(k.pitch,k.yaw,k.roll,'YXZ');
  const start=muzzle(t,side,k.roll).applyEuler(rot).add(V(k.x,k.y,k.z));
  const ahead=V(0,0,-1).applyEuler(rot),speed=114;
  let target=-1,terminal=false,arrival=t+.92,end=start.clone().addScaledVector(ahead,speed*.92);
  for(let i=0;i<gates.length;i++){
    const g=gates[i];if(t<g.start+.38||t>g.end-.65)continue;
    if(previous.some(s=>s.target===i&&s.terminal))continue;
    let dt=.38,point;
    for(let step=0;step<10;step++){point=beacon(i,t+dt);dt=start.distanceTo(point)/speed;}
    const direction=point.clone().sub(start).normalize();
    if(ahead.dot(direction)<.812||dt>.91)continue;
    end=point;arrival=t+dt;target=i;terminal=previous.some(s=>s.target===i);break;
  }
  return {t,side,start,end,arrival,target,terminal};
}
export function muzzle(t,side,bank){
  return bendPoint(V(0,0,0),side*2.04,.33,-1.65,joints(t,side,bank));
}
export function flightShots(){
  const shots=[];
  for(const gate of gates)gate.shots.forEach(t=>{
    shots.push(fired(t,shots.length%2?1:-1,pose(t),shots));
  });
  return shots;
}
// The first encounter crosses the pilot's path once, then peels away.
function crossingVolley(id,t){
  const g=gates[id],duration=.58,k=pose(t+duration);
  const start=beacon(id,t),end=V(k.x-g.side*8.4*Math.cos(k.yaw),k.y+1.25,k.z+g.side*8.4*Math.sin(k.yaw));
  return {id,t,duration,start,end,pan:-g.side*.77};
}
export const volleys=[crossingVolley(0,6.92)];
export function launched(volley,shots){
  return !shots.some(s=>s.terminal&&s.target===volley.id&&s.arrival<=volley.t);
}
export function progress(shot,t){return clamp((t-shot.t)/(shot.arrival-shot.t),0,1);}
