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
export function hop(t){
  for(const [start,end,height] of [[1.52,2.62,2.1],[4.84,6.15,3.1]]){
    if(t>start&&t<end){const u=(t-start)/(end-start);return {h:height*4*u*(1-u),u};}
  }
  return {h:0,u:0};
}
export function ride(t){
  const x=-12+8.1*t+1.4*sin(t*.71);
  const early=Math.exp(-.15*t*t);
  const z=.78*sin(t*.98)+1.12*sin(t*.46-.7)+1.85*sin(t+.65)*early;
  const {h,u}=hop(t),y=sea(x,z,t);
  const pitch=Math.atan((sea(x+.24,z,t)-sea(x-.24,z,t))/.48);
  const lateral=.77*cos(t*.98)+.515*cos(t*.46-.7)+1.85*early*(cos(t+.65)-.3*t*sin(t+.65));
  return {x,z,h,u,y:y+.13+h,pitch:pitch*(1-clamp(h))+.19*sin(u*PI*2),yaw:-Math.atan2(lateral,8.1+.994*cos(t*.71))};
}
export function cameraAt(T,cam,t){
  const r=ride(t),side=smooth(.75,4.3,t)-.86*smooth(8.45,10.7,t)+.64*smooth(11.55,14.5,t);
  const a=.30-.35*(1-smooth(.9,3.1,t))+1.04*side+.055*sin(t*.85);
  const d=15.3+1.5*cos(t*.53)+.77*smooth(8,10,t);
  const x=r.x-d*cos(a),z=r.z+d*sin(a);
  const base=.27*sea(r.x,r.z,t)+.22*r.h;
  const y=Math.max(base+4.15+.63*cos(t*.54),sea(x,z,t)+1.05);
  cam.position.set(x,y,z);
  cam.up.set(.018*sin(t*1.15),1,.018*cos(t*.68));
  const reveal=smooth(5.65,7.58,t)*(1.-smooth(8.64,10.24,t));
  cam.lookAt(new T.Vector3(r.x-.99*side,base+2.37+.49*side+1.91*reveal,r.z-.24));
  cam.fov=54+2.2*cos(t*.81);cam.updateProjectionMatrix();
}
