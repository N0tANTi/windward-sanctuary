import {ease,clamp} from './ink.js';

const offsets=[5,0,-3,-15,-7,14,11,-7,-13,-4,1,5,12];
export const duration=40, archAt=123;
export function centre(s) {
  const k=clamp((s+30)/30,0,offsets.length-1),i=Math.min(offsets.length-2,Math.floor(k)),u=k-i;
  const b=offsets[i],c=offsets[i+1],a=offsets[i-1]??2*b-c,d=offsets[i+2]??2*c-b;
  return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*b-a-3*c+d)));
}
export function floorY(x,s) {
  const ripple=.48*Math.sin(x*.062+s*.026)+.28*Math.sin(s*.071-x*.048);
  return ripple+3*ease(145,204,s)-27*ease(212,247,s);
}
// Two-second control stations. The second half is a continuous sweep around
// the western salt benches, bringing the cutter back across the pilot's nose.
const stations=[];
for(let t=-4;t<=20;t+=2){
  const s=13.6*t;
  stations.push([centre(s),5.85+.46*Math.sin(s*.063)+42*ease(151,249,s),s]);
}
stations.push([-6,44,300],[-24,39,326],[-46,41,348],[-69,45,365],[-86,44,388],
  [-97,41,414],[-98,40.5,440],[-88,47,458],[-68,57,472],[-45,68,480],[-19,73,483],[6,76,485]);
function station(t){
  const f=clamp(t*.5+2,1,stations.length-2.001),i=Math.floor(f),u=f-i,v=1-u;
  const b0=v*v*v/6,b1=(3*u**3-6*u*u+4)/6,b2=(-3*u**3+3*u*u+3*u+1)/6,b3=u**3/6;
  const d0=-v*v*.25,d1=(3*u*u-4*u)*.25,d2=(-3*u*u+2*u+1)*.25,d3=u*u*.25;
  const a=stations[i-1],b=stations[i],c=stations[i+1],d=stations[i+2];
  const value=k=>b0*a[k]+b1*b[k]+b2*c[k]+b3*d[k];
  const delta=k=>d0*a[k]+d1*b[k]+d2*c[k]+d3*d[k];
  const s=value(2),ds=delta(2);
  // Carry the aircraft through the arch's surveyed centre and tangent. The
  // transition to the wider approach curve has a smooth position and slope.
  const align=q=>1-ease(134,166,q);
  const w=align(s),base=value(0);
  const x=base+w*(centre(s)-base);
  const dx=(1-w)*delta(0)+w*(centre(s+.05)-centre(s-.05))*10*ds+
    (align(s+.05)-align(s-.05))*10*ds*(centre(s)-base);
  return {x,y:value(1),s,dx,dy:delta(1),ds};
}
function heading(k){return -Math.atan2(k.dx,k.ds);}
export function pose(t,lateral=0,lift=0,lean=0) {
  const k=station(t),yaw=heading(k),s=k.s;
  const bend=heading(station(t+.50))-heading(station(t-.50));
  const roll=.65*Math.tanh(bend*1.60)+.036*Math.sin(t*1.36)-lean*.22;
  const narrow=1-.54*(1-ease(2,20,Math.abs(s-archAt)));
  const x=k.x+Math.cos(yaw)*lateral*narrow,z=-s-Math.sin(yaw)*lateral*narrow;
  const gate=1-ease(3,17,Math.abs(s-archAt));
  const nominal=k.y-.50*gate+lift*.82*(lift>0?1-.37*gate:1);
  const floor=floorY(x,-z)+3.0+4.99*Math.abs(Math.sin(roll));
  const y=.5*(nominal+floor+Math.hypot(nominal-floor,.30))+.085*Math.sin(wingPhase(t)-.72);
  return {x,y,z,s,yaw,pitch:Math.atan2(k.dy,Math.hypot(k.dx,k.ds))*.92,roll};
}
export function wingPhase(t){
  return Math.PI*2*(.76*t+.13*Math.sin(.87*t)+.10*Math.sin(.33*t));
}
export function chase(t,lateral=0,lift=0){
  const reveal=ease(14.7,19.8,t),lag=pose(t-.24,lateral*.69,lift*.75),back=7.75+4.3*reveal;
  return {x:lag.x+Math.sin(lag.yaw)*back,y:lag.y+3.78+1.95*reveal,z:lag.z+Math.cos(lag.yaw)*back,roll:lag.roll};
}
