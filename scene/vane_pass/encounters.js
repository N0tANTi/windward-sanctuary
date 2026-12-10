import * as T from 'three';
import {V,clamp,ease} from './ink.js';
import {pose} from './course.js';
import {bendPoint,joints} from './wingbeat.js';

// Times are flight seconds. Each saltern beacon flies into the lane, tracks the
// pilot for a short run, then climbs away if its two charge cells survive.
export const gates=[
  {start:0,end:4.1,side:1,lead:.83,shots:[1.12,1.38,1.66]},
  {start:3.5,end:7.7,side:-1,lead:.76,shots:[5.40,5.64,5.92]},
  {start:6.9,end:10.8,side:1,lead:.90,shots:[8.26,8.51,8.84]},
  {start:11.9,end:16.4,side:-1,lead:.81,shots:[13.55,13.80,14.12]},
  {start:15.4,end:19.8,side:1,lead:.84,shots:[16.95,17.21,17.49]},
  {start:19.1,end:23.7,side:-1,lead:.91,shots:[21.16,21.41,21.73]},
  {start:24.3,end:29.1,side:1,lead:.80,shots:[26.35,26.62,26.92]},
  {start:29.0,end:33.1,side:-1,lead:.82,shots:[30.63,30.9,31.16]},
  {start:32.4,end:36.6,side:1,lead:.86,shots:[33.98,34.24,34.51]},
  {start:36.1,end:40.3,side:-1,lead:.88,shots:[37.61,37.86,38.16]}
];
export function beacon(i,t){
  const g=gates[i],age=t-g.start,k=pose(t+g.lead);
  const enter=1-ease(0,1.45,age),exit=ease(g.end-1.10,g.end,t);
  const offset=g.side*(3.3+enter*9+exit*13)+2.05*Math.sin(1.78*age+i);
  return V(k.x+offset*Math.cos(k.yaw),k.y+3.15+enter*4+exit*8+.80*Math.cos(age*1.61+i),
    k.z-offset*Math.sin(k.yaw));
}
export function fired(t,side,k,previous,loose=false){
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
// Four drones send copper tracers across the lane before the pilot answers.
// Both render and mix cancel a volley if its source was already broken in play.
export const volleys=[1,3,5,8].map(id=>{
  const g=gates[id],t=g.shots[0]-.65,duration=.65,k=pose(t+duration);
  const start=beacon(id,t),end=V(k.x-g.side*8.4*Math.cos(k.yaw),k.y+1.25,k.z+g.side*8.4*Math.sin(k.yaw));
  return {id,t,duration,start,end,pan:-g.side*.77};
});
export function launched(volley,shots){
  return !shots.some(s=>s.terminal&&s.target===volley.id&&s.arrival<=volley.t);
}
export function progress(shot,t){return clamp((t-shot.t)/(shot.arrival-shot.t),0,1);}
