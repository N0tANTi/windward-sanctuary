import * as T from 'three';
import {V,ease,clamp} from './ink.js';

const offsets=[5,0,-3,-15,-7,14,11,-7,-13,-4,1,5,12];
const path=new T.CatmullRomCurve3(offsets.map((x,i)=>V(x,0,30-i*30)),false,'catmullrom',.5);
export const duration=15, archAt=123;
export function centre(s) {return path.getPoint(clamp((s+30)/((offsets.length-1)*30),0,1)).x;}
export function floorY(x,s) {
  const ripple=.48*Math.sin(x*.062+s*.026)+.28*Math.sin(s*.071-x*.048);
  return ripple+3*ease(145,204,s)-27*ease(212,247,s);
}
export function pose(t,lateral=0,lift=0,lean=0) {
  const s=t*18+46*ease(9.8,15.8,t), narrow=1-.53*(1-ease(2,18,Math.abs(s-archAt)));
  const x=centre(s)+lateral*narrow;
  const climb=q=>43*ease(150,255,q)-6*ease(259,325,q);
  const nominalY=4.35+.58*Math.sin(s*.073)+climb(s)+lift*.82;
  const dx=(centre(s+1)-centre(s-1))*.5;
  const curvature=centre(s+1)+centre(s-1)-2*centre(s);
  const dy=.042*Math.cos(s*.073)+.5*(climb(s+1)-climb(s-1));
  const roll=clamp(-curvature*16,-.68,.68)+.055*Math.sin(s*.105)-lean*.28;
  const y=Math.max(nominalY,floorY(x,s)+1.65+4.99*Math.abs(Math.sin(roll)));
  return {x,y,z:-s,s,yaw:-Math.atan(dx),pitch:Math.atan(dy)*.9,roll};
}
