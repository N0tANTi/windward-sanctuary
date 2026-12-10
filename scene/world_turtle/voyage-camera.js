import * as T from 'three';
import {clamp, smooth, fb} from './core.js';
import {bellyCamera} from './belly-camera.js';
import {ENTER,EXIT,DURATION} from './voyage-timing.mjs';
export const trackX=s=>3.4*Math.sin(s*.055)+2.7*Math.sin(s*.113+.4);
export const station=t=>(t-ENTER)*14;
export const vent={x:13,s:234};

export function relief(x,s){
  const q=fb(x*.067,s*.069),grain=fb(x*.29+42,s*.29);
  const d=Math.abs(x-trackX(s)),bank=smooth(3.1,9.2,d);
  const wall=smooth(6,48,d),dry=1-smooth(53,83,s);
  const ice=smooth(124,158,s)*(1-smooth(192,218,s)),fire=smooth(187,219,s);
  const dune=2.25+1.9*Math.sin(x*.17+s*.082+q*2.3)+1.1*Math.sin(x*.37+s*.17+q);
  const forest=.65+bank*(2.7+3.8*q)+wall*(6+21*q);
  const ridge=1-Math.abs(2*q-1),side=x-trackX(s);
  const skyline=11*Math.sin(s*.067+side*.045)+8*Math.sin(s*.167-side*.06);
  const range=Math.exp(-((d-28-6*Math.sin(s*.09))**2)/190)
    +.86*Math.exp(-((d-61-12*Math.cos(s*.053))**2)/320);
  const pass=5+4.5*Math.sin(s*.055)+2.8*grain+(10+22*ridge+skyline)*range+wall*7;
  const v=Math.hypot(x-vent.x,(s-vent.s)*1.08);
  const cone=41*Math.exp(-v*v/650)-21*Math.exp(-v*v/21);
  const lava=2.4+q*3+grain*2+cone*(.89+.15*grain)+wall*(4+7*q);
  return T.MathUtils.lerp(T.MathUtils.lerp(T.MathUtils.lerp(forest,dune+wall*(6+8*q),dry),pass,ice),lava,fire);
}
export function filmTime(t){
  if(t<ENTER)return .04+t*.422;
  if(t<EXIT)return 2.28;
  // Rejoin the river at its mouth. The portrait gets a pause before the wide reveal.
  const keys=[[EXIT,2.57],[25.7,3.57],[27.6,5.1],[28.85,5.88],[29.85,6.32],[31.4,7.5],[33.5,8.95],[35,9.74],[DURATION,10]];
  let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
  const [a,p]=keys[i],[b,q]=keys[i+1],prev=keys[Math.max(0,i-1)],next=keys[Math.min(keys.length-1,i+2)];
  const u=clamp((t-a)/(b-a)),k=b-a;
  return (2*u**3-3*u*u+1)*p+(u**3-2*u*u+u)*(q-prev[1])*k/(b-prev[0])
    +(-2*u**3+3*u*u)*q+(u**3-u*u)*(next[1]-p)*k/(next[0]-a);
}
export const onTransect=t=>t>=ENTER&&t<EXIT;
function rail(s){
  const x=trackX(s)-16*smooth(189,223,s)-3*smooth(235,257,s);
  const glacier=smooth(130,149,s)*(1-smooth(187,210,s));
  const climb=smooth(187,225,s),caldera=smooth(206,228,s);
  // Keep a steady horizon over the ice, then lift over the caldera's outer rim.
  const y=5.0+1.05*Math.sin(s*.048)+5.6*glacier+27*climb+22*caldera;
  return new T.Vector3(x,Math.max(y,relief(x,s)+3.5),-s);
}
export function voyageCamera(camera,t){
  if(!onTransect(t)){
    bellyCamera(camera,filmTime(t));return;
  }
  const s=station(t),p=rail(s),aim=rail(s+14);
  aim.y-=1.45;
  const peek=smooth(184,217,s);
  aim.lerp(new T.Vector3(vent.x,relief(vent.x+3,vent.s)+10,-vent.s),peek*.98);
  const sweep=trackX(s+12)-2*trackX(s)+trackX(s-12);
  const bank=T.MathUtils.clamp(sweep*.014,-.095,.095)-peek*.055;
  camera.position.copy(p);camera.up.set(0,1,0);camera.lookAt(aim);camera.rotateZ(bank);
  camera.fov=64+3.5*Math.cos(s*.033)-7*peek;camera.updateProjectionMatrix();
}
