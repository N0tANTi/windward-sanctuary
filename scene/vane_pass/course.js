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
// Station time describes the surveyed curve. A separate continuous clock
// drives the flight so acceleration never introduces a position or bank cut.
export function routeTime(t){
  return 1.82*t+.52*Math.sin(1.28*t)-.28*Math.sin(.49*t);
}
export function throttle(t){
  return clamp((1.82+.6656*Math.cos(1.28*t)-.1372*Math.cos(.49*t)-1.01)/1.62,0,1);
}
const stations=[];
for(let t=-4;t<=20;t+=2){
  const s=13.6*t;
  stations.push([centre(s),5.85+.46*Math.sin(s*.063)+42*ease(151,249,s),s]);
}
stations.push([-6,44,300],[-24,39,326],[-46,41,348],[-69,45,365],[-86,44,388],
  [-97,41,414],[-98,40.5,440],[-88,47,458],[-68,57,472],[-45,68,480],[-19,84,480],[6,94,464],
  [27,87,441],[48,68,427],[74,50,419],[98,38,411],[123,34,420],[148,42,435],
  [166,54,461],[174,64,500],[173,74,535],[153,79,561],[124,72,578],[90,63,581],
  [53,58,565],[28,45,559],[10,36,544],[-8,34,524],[-22,40,503],[-38,48,477]);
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
  const q=routeTime(t),k=station(q),yaw=heading(k),s=k.s;
  const angle=heading(station(q+.61))-heading(station(q-.61));
  const bend=Math.atan2(Math.sin(angle),Math.cos(angle));
  const slalom=ease(12,16,q)*(.86*Math.sin(.95*q+.3)+.57*Math.sin(.52*q));
  const roll=(.64+.15*ease(150,190,s))*Math.tanh(bend*1.16)+.076*slalom+.035*Math.sin(t*1.65)-lean*.22;
  const narrow=1-.54*(1-ease(2,20,Math.abs(s-archAt)));
  const shift=lateral*narrow+slalom;
  const x=k.x+Math.cos(yaw)*shift,z=-s-Math.sin(yaw)*shift;
  const gate=1-ease(3,17,Math.abs(s-archAt));
  const nominal=k.y-.50*gate+lift*.82*(lift>0?1-.37*gate:1);
  const floor=floorY(x,-z)+3.0+4.99*Math.abs(Math.sin(roll));
  const y=.5*(nominal+floor+Math.hypot(nominal-floor,.30))+.085*Math.sin(wingPhase(t)-.72);
  return {x,y,z,s,yaw,pitch:Math.atan2(k.dy,Math.hypot(k.dx,k.ds))*.92,roll};
}
export function wingPhase(t){
  return Math.PI*2*(1.05*t+.14*Math.sin(1.12*t)+.10*Math.sin(.41*t));
}
// Cut on forward movement. The quarry and conveyor shots have their own
// camera tracks so the pilot can cross the composition at full flight speed.
const takes=[
  {at:0,view:'tail'}, {at:8.5,view:'quarry'}, {at:14.5,view:'tail'},
  {at:23.75,view:'conveyor'}, {at:29.5,view:'tail'}, {at:35.5,view:'exit'}
];
export function takeAt(t){return takes.findLast(take=>take.at<=t)??takes[0];}
export function shutterTimes(t){
  const last=takeAt(t).at,next=takes.find(take=>take.at>t)?.at??duration+1;
  return [Math.max(last,t-1/240),Math.min(next-.00001,duration,t+1/240)];
}
export function cameraStation(t,lateral=0,lift=0,pilotOnly=false){
  const view=pilotOnly?'tail':takeAt(t).view;
  const a=pose(t,lateral*.80,lift*.85);
  if(view==='quarry'){
    const f=ease(8.5,14.5,t);
    return {x:a.x*.66-20-11*f,y:a.y+28+12*f,z:a.z+46+8*f,
      aimX:a.x*.83+6,aimY:a.y+14+4*f,aimZ:a.z-22-4*f,fov:60};
  }
  if(view==='conveyor'){
    const f=(t-23.75)/5.75;
    return {x:35+55*f,y:101-34*f,z:-397+18*f,
      aimX:a.x*.82+4,aimY:a.y-8,aimZ:a.z-12,fov:46};
  }
  if(view==='exit'){
    const f=ease(35.5,40,t);
    return {x:a.x+50+25*f,y:a.y-5-5*f,z:a.z-45-20*f,
      aimX:a.x*.83+49*.17,aimY:a.y-5,aimZ:a.z+20+5*f,fov:55+6*f};
  }
  const reveal=ease(8,11,t),lag=pose(t-.14,lateral*.69,lift*.75),back=7.25+1.6*reveal;
  const shoulder=.85*Math.sin(.68*t)*Math.cos(lag.yaw);
  return {x:lag.x+Math.sin(lag.yaw)*back+shoulder,y:lag.y+2.88+1.1*reveal,
    z:lag.z+Math.cos(lag.yaw)*back,roll:lag.roll};
}
export function frameFlight(cam,t,a,lateral=0,lift=0,pilotOnly=false){
  const reveal=ease(8,11,t),lag=cameraStation(t,lateral,lift,pilotOnly);
  cam.position.set(lag.x,lag.y,lag.z);
  if(lag.fov){
    cam.fov=lag.fov+(cam.aspect<1?18:0);cam.updateProjectionMatrix();
    cam.up.set(0,1,0);cam.lookAt(lag.aimX,lag.aimY,lag.aimZ);cam.updateMatrixWorld();return;
  }
  const lead=pose(t+.31,lateral*.55,lift*.70);
  cam.fov=(cam.aspect<1?78:58)+3*reveal+6.2*throttle(t);cam.updateProjectionMatrix();
  // Frame the pilot below the horizon on steep climbs as well as in the flats.
  // Looking a little into the turn leaves room for a crossing drone.
  const x=a.x-lag.x,z=a.z-lag.z;
  const yaw=Math.atan2(x+.4*(lead.x-a.x),z+.4*(lead.z-a.z));
  const tilt=Math.atan2(a.y-lag.y,Math.hypot(x,z))+cam.fov*Math.PI/180*(.141+.016*reveal);
  const bank=Math.sin(lag.roll*.26);
  cam.up.set(bank*Math.cos(yaw),1,-bank*Math.sin(yaw));
  cam.lookAt(lag.x+Math.sin(yaw),lag.y+Math.tan(tilt),lag.z+Math.cos(yaw));
  cam.updateMatrixWorld();
}
