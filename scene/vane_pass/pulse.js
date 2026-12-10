import * as T from 'three';
import {Plate,V,clamp} from './ink.js';
import {beacon,gates,progress,muzzle,volleys,launched} from './encounters.js';
import {comicImpact} from './lettering.js';

const color=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide});
const ink=color('#253241'),amber=color('#ffac42'),light=color('#fff6c9'),glow=color('#60f6e3'),hot=color('#ff6837');
const aquaShell=new T.MeshBasicMaterial({color:'#18d9ca',side:T.BackSide});
const outerShell=new T.MeshBasicMaterial({color:'#296666',side:T.BackSide});
const dot=new T.OctahedronGeometry(1),ball=new T.IcosahedronGeometry(1,0),shaft=new T.CylinderGeometry(1,1,1,8);
const ring=new T.TorusGeometry(1,.065,5,32);
function part(parent,geo,material){
  const m=new T.Mesh(geo,material);parent.add(m);return m;
}
function drone(){
  const group=new T.Group(),p=new Plate();
  const rim=(y,r)=>Array.from({length:8},(_,i)=>V(Math.cos(i*Math.PI/4)*r,y,Math.sin(i*Math.PI/4)*r));
  p.connect(rim(-.92,.28),rim(-.33,1.0),'#3b5256');p.connect(rim(-.33,1),rim(.5,1.12),'#db7848');
  p.connect(rim(.5,1.12),rim(.85,.45),'#e6ad64');p.cap(rim(.85,.45),'#eab96e');p.stroke(rim(.5,1.12),'#493b3c',true);
  for(const side of [-1,1]){
    const fin=[V(side*.82,.0,0),V(side*2.05,.13,.15),V(side*2.28,.61,.64),V(side*1.20,.44,.70)];
    p.cap(fin,'#edaa58');p.stroke(fin,'#493b3c',true);p.beam(V(side*1.56,.20,.17),V(side*1.56,.28,.55),.10,'#3b4546',6);
  }
  p.beam(V(0,.85,0),V(.16,1.48,.06),.07,'#513e3c',5);
  group.add(p.build());const socket=part(group,ball,ink);socket.position.set(0,.04,.83);socket.scale.set(.66,.63,.38);
  const lens=part(group,ball,glow);lens.position.set(0,.07,1.05);lens.scale.set(.42,.42,.21);
  return {group,lens};
}
function beam(parent){
  const g=new T.Group();parent.add(g);
  const shell=part(g,shaft,outerShell),body=part(g,shaft,aquaShell),core=part(g,shaft,light);
  shell.scale.set(.34,1,.34);body.scale.set(.285,1.013,.285);core.scale.set(.155,1.018,.155);
  // Staggered segments keep the bright core readable from the rear as well.
  body.position.y=.035;core.position.y=.075;
  const nose=part(g,ball,glow);nose.position.y=.51;nose.scale.set(.38,.046,.38);
  for(const [y,r] of [[-.35,.61],[.28,.44]]){
    const ripple=part(g,ring,glow);ripple.rotation.x=Math.PI*.5;ripple.scale.setScalar(r);ripple.position.y=y;
  }
  return g;
}
function bloom(parent,titles){
  const g=new T.Group();parent.add(g);
  const halo=part(g,ring,glow),wave=part(g,ring,amber);
  const bits=Array.from({length:23},(_,i)=>part(g,i%3===0?ball:dot,[light,amber,hot,ink][i%4]));
  return {g,halo,wave,bits,art:comicImpact(parent,titles)};
}
function muzzleFlash(parent){
  const g=new T.Group();parent.add(g);
  const core=part(g,dot,light);core.scale.set(.68,.68,1.8);
  for(let i=0;i<5;i++){
    const a=i*2*Math.PI/5,x=Math.cos(a),y=Math.sin(a);
    const shard=part(g,dot,i%2?light:glow);shard.position.set(x*.40,y*.4,-.58);
    shard.scale.set(.18,.18,.91);shard.quaternion.setFromUnitVectors(V(0,0,1),V(x*.68,y*.68,-1).normalize());
  }
  return g;
}
export function effects(){
  const group=new T.Group(),titles=new T.Scene(),drones=gates.map(()=>drone());
  group.add(...drones.map(d=>d.group));
  const beams=Array.from({length:8},()=>beam(group)),blooms=Array.from({length:6},()=>bloom(group,titles));
  const counter=new T.Group();group.add(counter);
  const ember=color('#f95045'),cream=color('#fff1a6');
  for(const [i,m] of [ink,ember,cream].entries()){
    const tip=part(counter,dot,m);tip.position.y=i*.15;tip.scale.set(.31-i*.085,2.3-i*.21,.31-i*.085);
  }
  const warning=part(group,ring,ember);
  const flashes=Array.from({length:2},()=>muzzleFlash(group));
  const forward=V(0,1,0),dir=V(0,0,0),head=V(0,0,0);
  return {group,titles,draw(t,shots,cam,craft){
    warning.visible=counter.visible=false;
    for(const v of volleys){
      const age=t-v.t;
      if(age<-.32||age>v.duration+.13||!launched(v,shots))continue;
      if(age<0){
        warning.visible=true;warning.position.copy(beacon(v.id,t));warning.quaternion.copy(cam.quaternion);
        warning.scale.setScalar(.95+4*(-age/.32));continue;
      }
      counter.visible=true;dir.copy(v.end).sub(v.start);counter.position.copy(v.start).addScaledVector(dir,age/v.duration);
      counter.quaternion.setFromUnitVectors(forward,dir.normalize());
    }
    for(let i=0;i<gates.length;i++){
      const g=gates[i],d=drones[i],hits=shots.filter(s=>s.target===i&&s.arrival<=t);
      d.group.visible=t>=g.start&&t<g.end&&!hits.some(s=>s.terminal);
      if(!d.group.visible)continue;
      d.group.position.copy(beacon(i,t));d.group.lookAt(craft.position);
      const since=hits.length?t-hits.at(-1).arrival:10;
      d.group.rotateZ(.21*Math.sin(t*2.3+i)+.58*Math.exp(-since*5)*Math.sin(21*since));
      const visible=clamp((t-g.start)/.35,0,1)*clamp((g.end-t)/.4,0,1);
      d.group.scale.setScalar(visible);d.lens.material=hits.length?hot:glow;
    }
    beams.forEach(o=>o.visible=false);blooms.forEach(o=>{o.g.visible=false;o.art.hide();});flashes.forEach(o=>o.visible=false);
    let b=0,h=0;
    for(const s of shots){
      if(t<s.t||t>s.arrival+.86)continue;
      const age=t-s.t,after=t-s.arrival;
      if(age<.103){
        const f=flashes[s.side>0?1:0];f.visible=true;
        f.position.copy(muzzle(t,s.side,craft.rotation.z).applyEuler(craft.rotation)).add(craft.position);
        const size=1.03*(1-age/.103);f.scale.setScalar(size);f.quaternion.copy(craft.quaternion);
      }
      if(after<0){
        const m=beams[b++%beams.length];m.visible=true;dir.copy(s.end).sub(s.start);
        const length=Math.min(13.5,dir.length()*progress(s,t));dir.normalize();
        head.copy(s.start).lerp(s.end,progress(s,t));m.position.copy(head).addScaledVector(dir,-length*.5);
        m.quaternion.setFromUnitVectors(forward,dir);m.scale.set(1,Math.max(.02,length),1);
      }else if(s.target>=0){
        const fx=blooms[h++%blooms.length],f=clamp(after/(s.terminal?.84:.40),0,1);
        if(f>=1)continue;
        // Broken panels carry the beacon's incoming momentum, then lose it.
        const momentum=beacon(s.target,s.arrival+.01).sub(beacon(s.target,s.arrival-.01));
        fx.g.visible=true;fx.g.position.copy(s.end).addScaledVector(momentum,50*(1-Math.exp(-after*2.5))/2.5);
        fx.art.draw(after,s,fx.g.position,cam);
        fx.halo.quaternion.copy(cam.quaternion);fx.wave.quaternion.copy(cam.quaternion);
        fx.halo.visible=f<(s.terminal?.29:.78);fx.wave.visible=f<.48;
        const radius=(s.terminal?3.7:2.1)*Math.sqrt(f+.008);
        fx.halo.scale.setScalar(radius);fx.wave.scale.setScalar(radius*.67);
        fx.bits.forEach((piece,i)=>{
          const a=i*2.39996+s.target,r=(2.0+(i%6)*.64)*(s.terminal?2.24:.78)*Math.sin(f*1.55);
          piece.position.set(Math.cos(a)*r,Math.sin(a)*r-f*f*1.2,Math.sin(i*3.44)*r*.46);
          piece.rotation.set(f*5+i,f*4,a);const size=(1-f)*(.21+(i%3)*.09)*(s.terminal?1.5:.75);
          piece.scale.set(size*.7,size*1.7,size*.7);
        });
      }
    }
  }};
}
