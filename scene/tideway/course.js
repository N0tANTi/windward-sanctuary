import jumps from './jumps.json' with {type:'json'};
export const duration=15.25;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function smooth(a,b,x){const k=clamp((x-a)/(b-a));return k*k*(3-2*k);}
export function seed(value=94){return ()=>{value=(Math.imul(1664525,value)+1013904223)>>>0;return value/4294967296;};}
const {sin,cos,PI}=Math;
export const waves=[[.182,.069,.92,1.12,.15],[.093,-.229,.71,.46,1.62],[.368,.116,1.29,.17,.24],[.69,-.27,1.72,.065,2]];
export function sea(x,z,t){
  let y=0;
  const bend=.53*sin(x*.056-z*.068+t*.12)+.24*sin(z*.153+x*.021-t*.091);
  for(const [kx,kz,w,a,k] of waves){const p=kx*x+kz*z-w*t+k+bend;y+=a*(sin(p)-.19*cos(2*p));}
  return y;
}
export const seaGL='float heightAt(vec2 p,float t){float h=0.;float bend=.53*sin(dot(p,vec2(.056,-.068))+t*.12)+.24*sin(dot(p,vec2(.021,.153))-t*.091);'+waves.map(([x,z,w,a,k])=>
  '{float s=dot(p,vec2('+x.toFixed(4)+','+z.toFixed(4)+'))-'+w.toFixed(4)+'*t+'+k.toFixed(4)+'+bend;h+='+a.toFixed(4)+'*(sin(s)-.19*cos(2.*s));}').join('')+'return h;}';
// Natural cubic station curves keep velocity and acceleration continuous at every mark.
function track(points,step){
  const n=points.length,second=new Float64Array(n),rhs=new Float64Array(n);
  for(let i=1;i<n-1;i++){
    const [t0,v0]=points[i-1],[t1,v1]=points[i],[t2,v2]=points[i+1];
    const span=t2-t0,a=(t1-t0)/span,p=a*second[i-1]+2;
    second[i]=(a-1)/p;
    rhs[i]=(6*((v2-v1)/(t2-t1)-(v1-v0)/(t1-t0))/span-a*rhs[i-1])/p;
  }
  for(let i=n-2;i>=0;i--)second[i]=second[i]*second[i+1]+rhs[i];
  const pieces=points.slice(1).map(([end,v],i)=>{
    const [start,base]=points[i],dt=end-start;
    return {start,end,base,b:(v-base)/dt-dt*(2*second[i]+second[i+1])/6,c:second[i]/2,d:(second[i+1]-second[i])/(6*dt)};
  });
  return t=>{
    const s=step?pieces[clamp(Math.floor((t-points[0][0])/step),0,n-2)]:(pieces.find(p=>t<=p.end)||pieces[n-2]);
    const u=clamp(t,s.start,s.end)-s.start;
    const velocity=s.b+u*(2*s.c+3*s.d*u),extension=t-s.start-u;
    return {value:s.base+u*(s.b+u*(s.c+s.d*u))+velocity*extension,velocity,accel:2*s.c+6*s.d*u};
  };
}
const forward=track([[0,-43],[1.57,-17],[2.74,-.5],[4.0,17.8],[4.93,31.7],[6.30,49.3],[7.6,63.2],[8.8,74.8],[10.0,87.1],[11.5,104.7],[13,124.0],[15.25,155]]);
const cross=track([[0,-1.9],[.94,1.1],[1.73,3.15],[2.8,1.15],[3.64,-1.90],[4.68,-2.75],[5.72,-.35],[6.57,1.87],[7.33,.9],
  [8.50,-2.52],[9.40,-2.3],[10.62,1.1],[11.65,2.1],[12.54,4.8],[13.36,7.9],[14.22,9.3],[15.25,7.7]]);
const marks=jumps.map(j=>({...j,from:sea(forward(j.takeoff).value,cross(j.takeoff).value,j.takeoff),
  to:sea(forward(j.landing).value,cross(j.landing).value,j.landing)}));
function ease(a,b,t){
  const u=clamp((t-a)/(b-a));return u*u*u*(10+u*(6*u-15));
}
function steering(t){
  const f=forward(t),c=cross(t);
  return Math.tanh(.205*(f.velocity*c.accel-c.velocity*f.accel)/Math.hypot(f.velocity,c.velocity));
}
// Spread a rail change over a board length on either side of the rider.
const steerMarks=Array.from({length:193},(_,i)=>{
  const t=-2.6+i*.10;
  return [t,(steering(t-.16)+2*steering(t-.08)+3*steering(t)+2*steering(t+.08)+steering(t+.16))/9];
});
const turn=track(steerMarks,.10);
function loadedEdge(t,mark){
  const dt=t-mark.landing,base=turn(t).value;
  const catchWeight=.70*ease(-.24,.065,dt)*(1-ease(.23,.70,dt));
  const exitDirection=Math.sign(turn(mark.landing+.45).value);
  return base+catchWeight*(.85*exitDirection-base);
}
export function ride(t){
  const f=forward(t),s=cross(t),x=f.value,z=s.value,water=sea(x,z,t);
  const j=marks.find(m=>t>=m.takeoff&&t<=m.landing);
  const u=j?(t-j.takeoff)/(j.landing-j.takeoff):0;
  const airborne=smooth(0,.10,u)*(1-smooth(.91,1,u));
  const h=j?Math.max(0,(j.from+(j.to-j.from)*u+4*j.height*u*(1-u)-water)*airborne):0;
  const yaw=-Math.atan2(s.velocity,f.velocity),speed=Math.hypot(f.velocity,s.velocity);
  const yawRate=-(f.velocity*s.accel-s.velocity*f.accel)/(speed*speed);
  const dx=f.velocity/speed,dz=s.velocity/speed;
  const slope=Math.atan((sea(x+.84*dx,z+.84*dz,t)-sea(x-.84*dx,z-.84*dz,t))/1.68);
  const across=Math.atan((sea(x-.34*dz,z+.34*dx,t)-sea(x+.34*dz,z-.34*dx,t))/.68);
  const near=t<(marks[0].landing+marks[1].landing)*.5?marks[0]:marks[1],dt=t-near.landing;
  const strike=ease(-.047,.105,dt)*(1-ease(.13,.57,dt));
  const settle=ease(-.11,.22,dt)*(1-ease(.25,.91,dt));
  const reachWater=ease(-.40,-.22,dt)*(1-ease(-.17,.11,dt));
  const after=ease(.13,.36,dt)*(1-ease(.40,.98,dt));
  const lead=loadedEdge(t+.16,near),edge=loadedEdge(t,near),trail=loadedEdge(t-.13,near);
  const weight=1-airborne,turnLoad=(Math.sqrt(lead*lead+.012)-.11)*weight;
  const pitch=(slope+.065*reachWater-.052*strike)*weight+airborne*(.14*sin(2*PI*u)+.055);
  const trim=(.073-.053*turnLoad-.065*strike)*weight+.13*airborne;
  const roll=(-across+.64*edge)*weight+.15*edge*airborne;
  const heading=yaw-.09*(lead-trail)*weight,contact=1-smooth(.012,.17,h);
  return {x,z,h,u,y:water+trim+h,pitch,yaw,speed,airborne,second:j===marks[1],
    roll,heading,lead,edge,trail,turnLoad,settle,reachWater,after,contact,impact:strike,
    alongX:cos(heading),alongZ:-sin(heading),
    bank:clamp(yawRate*speed*.095,-.43,.43),
    preload:Math.max(...marks.map(m=>Math.exp(-(((t-m.takeoff+.12)/.145)**2))))};
}
// Positive local z is the rail lowered by a positive roll around the board's x axis.
export function railLoad(r,side){
  return r.contact*(.24+.20*r.impact+.56*smooth(-.30,.93,side*r.edge));
}
// Foam samples the board at its emission time, even when playback seeks backwards.
const foamKeys=['x','z','alongX','alongZ','edge','impact','contact'];
const foamRate=120,foamStart=-2.1;
const foamPath=Array.from({length:Math.ceil((duration-foamStart)*foamRate)+2},(_,i)=>{
  const r=ride(foamStart+i/foamRate);return foamKeys.map(k=>r[k]);
});
export function wakePose(t,result){
  const f=clamp((t-foamStart)*foamRate,0,foamPath.length-1),i=Math.min(Math.floor(f),foamPath.length-2);
  const a=foamPath[i],b=foamPath[i+1];
  for(let j=0;j<foamKeys.length;j++)result[foamKeys[j]]=a[j]+(b[j]-a[j])*(f-i);
  return result;
}
export function cameraAt(T,cam,t){
  const r=ride(t),lag=ride(t-.145),sightHeight=sea(r.x,r.z,t)+r.h+.91;
  const side=smooth(.82,3.22,t)-.93*smooth(8.17,9.85,t)+.88*smooth(11.95,14.05,t);
  const a=.13+1.18*side+.12*sin(t*.97)+lag.yaw*.44;
  const d=12.9+1.15*cos(t*.61)+1.5*smooth(12.,14.3,t);
  const x=lag.x-d*cos(a),z=lag.z+d*sin(a);
  const base=.23*sea(lag.x,lag.z,t-.145)+.20*lag.h;
  let y=Math.max(base+2.9+.55*cos(t*.71)+.42*smooth(9.3,11.3,t),sea(x,z,t)+.76);
  // Keep the lens high enough to see the crouching rider across the next wave crest.
  for(let i=1;i<16;i++){
    const s=i/16,top=sea(x+(r.x-x)*s,z+(r.z-z)*s,t)+.18;
    y=Math.max(y,(top-sightHeight*s)/(1-s));
  }
  cam.position.set(x,y,z);
  cam.up.set(lag.bank*.115*sin(a),1,lag.bank*.115*cos(a));
  const reveal=smooth(5.65,7.58,t)*(1.-smooth(8.64,10.24,t));
  cam.lookAt(new T.Vector3(r.x-.9*side,base+2.02+.39*side+1.63*reveal,lag.z-.19));
  cam.fov=54.8+.42*r.speed+1.1*sin(t*.67);cam.updateProjectionMatrix();
}
