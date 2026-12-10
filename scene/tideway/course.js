export const duration=15.25;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function smooth(a,b,x){const k=clamp((x-a)/(b-a));return k*k*(3-2*k);}
export function seed(value=94){return ()=>{value=(Math.imul(1664525,value)+1013904223)>>>0;return value/4294967296;};}
const {sin,cos,PI}=Math;
export const waves=[[.23,.076,1.07,1.06,.1],[.102,-.27,.64,.48,1.6],[.48,.076,1.53,.18,.2],[.81,-.24,1.82,.075,2]];
export function sea(x,z,t){
  let y=0;
  for(const [kx,kz,w,a,k] of waves){const p=kx*x+kz*z-w*t+k;y+=a*(sin(p)-.19*cos(2*p));}
  return y;
}
export const seaGL='float heightAt(vec2 p,float t){float h=0.;'+waves.map(([x,z,w,a,k])=>
  '{float s=dot(p,vec2('+x.toFixed(4)+','+z.toFixed(4)+'))-'+w.toFixed(4)+'*t+'+k.toFixed(4)+';h+='+a.toFixed(4)+'*(sin(s)-.19*cos(2.*s));}').join('')+'return h;}';
export function hop(t){
  for(const [start,end,height] of [[1.52,2.62,2.1],[4.84,6.15,3.1]]){
    if(t>start&&t<end){const u=(t-start)/(end-start);return {h:height*4*u*(1-u),u};}
  }
  return {h:0,u:0};
}
export function ride(t){
  const x=-12+8.1*t+1.4*sin(t*.71);
  const z=.78*sin(t*.98)+1.12*sin(t*.46-.7);
  const {h,u}=hop(t),y=sea(x,z,t);
  const pitch=Math.atan((sea(x+.24,z,t)-sea(x-.24,z,t))/.48);
  return {x,z,h,u,y:y+.13+h,pitch:pitch*(1-clamp(h))+.19*sin(u*PI*2),yaw:-Math.atan2(.77*cos(t*.98)+.515*cos(t*.46-.7),8.1+.994*cos(t*.71))};
}
export function cameraAt(T,cam,t){
  const r=ride(t),side=smooth(.75,4.3,t)-.86*smooth(8.45,10.7,t)+.64*smooth(11.55,14.5,t);
  const a=.29-.37*(1-smooth(.4,2.8,t))+1.04*side+.055*sin(t*.85);
  const d=14.3+1.4*cos(t*.53)+.77*smooth(8,10,t);
  const x=r.x-d*cos(a),z=r.z+d*sin(a);
  const base=.27*sea(r.x,r.z,t)+.22*r.h;
  const y=Math.max(base+4.15+.63*cos(t*.54),sea(x,z,t)+1.05);
  cam.position.set(x,y,z);
  cam.up.set(.018*sin(t*1.15),1,.018*cos(t*.68));
  cam.lookAt(new T.Vector3(r.x-.93*side,base+2.31+.46*side,r.z-.24));
  cam.fov=54+2.2*cos(t*.81);cam.updateProjectionMatrix();
}
