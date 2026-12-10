import {ease} from './ink.js';
import {wingPhase} from './course.js';

function glide(t,start,end){
  return ease(start,start+.8,t)*(1-ease(end-.8,end,t));
}
export function joints(t,side,bank=0){
  const phase=wingPhase(t),rest=Math.max(glide(t,7.65,10.65),glide(t,20.8,23.8),glide(t,32.7,35.35));
  const drive=(1-.90*rest)*(.91+.20*Math.sin(.43*t-.6));
  const shoulder=.105+drive*(.48*Math.sin(phase)+.072*Math.sin(2*phase+.6))-.075*side*bank;
  const wrist=.10+drive*(.40*Math.sin(phase-.91)-.17*Math.sin(phase));
  return {side,s0:Math.sin(shoulder),c0:Math.cos(shoulder),s1:Math.sin(wrist),c1:Math.cos(wrist),
    sweep:drive*.26*(1+Math.sin(phase-.93))};
}
export function bendPoint(out,x,y,z,j){
  const span=x*j.side,root=ease(.27,.76,span),w=ease(2.27,2.96,span);
  let u=span,h=y;
  if(w){
    const dx=span-2.63,dy=y-.43;
    u+=w*((j.c1-1)*dx-j.s1*dy);h+=w*(j.s1*dx+(j.c1-1)*dy);
  }
  const dx=u-.27,dy=h-.15;
  out.set(j.side*(u+root*((j.c0-1)*dx-j.s0*dy)),h+root*(j.s0*dx+(j.c0-1)*dy),
    z+j.sweep*w*Math.max(0,span-2.45)*.4);
  return out;
}
