import * as T from 'three';
import {Plate,V,clamp} from './ink.js';
import {beacon,gates,progress,muzzle} from './encounters.js';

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
  shell.scale.set(.245,1,.245);body.scale.set(.211,1.013,.211);core.scale.set(.103,1.018,.103);
  // Staggered segments keep the bright core readable from the rear as well.
  body.position.y=.035;core.position.y=.075;
  const nose=part(g,ball,glow);nose.position.y=.51;nose.scale.set(.29,.046,.29);
  return g;
}
function bloom(parent){
  const g=new T.Group();parent.add(g);
  const halo=part(g,ring,glow),wave=part(g,ring,amber);
  const bits=Array.from({length:13},(_,i)=>part(g,i%3===0?ball:dot,[light,amber,hot,ink][i%4]));
  return {g,halo,wave,bits};
}
export function effects(){
  const group=new T.Group(),drones=gates.map(()=>drone());
  group.add(...drones.map(d=>d.group));
  const beams=Array.from({length:8},()=>beam(group)),blooms=Array.from({length:6},()=>bloom(group));
  const flashes=Array.from({length:2},()=>part(group,dot,light));
  const forward=V(0,1,0),dir=V(0,0,0),head=V(0,0,0);
  return {group,draw(t,shots,cam,craft){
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
    beams.forEach(o=>o.visible=false);blooms.forEach(o=>o.g.visible=false);flashes.forEach(o=>o.visible=false);
    let b=0,h=0;
    for(const s of shots){
      if(t<s.t||t>s.arrival+.86)continue;
      const age=t-s.t,after=t-s.arrival;
      if(age<.103){
        const f=flashes[s.side>0?1:0];f.visible=true;
        f.position.copy(muzzle(t,s.side,craft.rotation.z).applyEuler(craft.rotation)).add(craft.position);
        const size=.65*(1-age/.103);f.scale.set(size,size,size*2.35);f.quaternion.copy(craft.quaternion);
      }
      if(after<0){
        const m=beams[b++%beams.length];m.visible=true;dir.copy(s.end).sub(s.start);
        const length=Math.min(11.0,dir.length()*progress(s,t));dir.normalize();
        head.copy(s.start).lerp(s.end,progress(s,t));m.position.copy(head).addScaledVector(dir,-length*.5);
        m.quaternion.setFromUnitVectors(forward,dir);m.scale.set(1,Math.max(.02,length),1);
      }else if(s.target>=0){
        const fx=blooms[h++%blooms.length],f=clamp(after/(s.terminal?.84:.40),0,1);
        if(f>=1)continue;
        fx.g.visible=true;fx.g.position.copy(s.end);
        fx.halo.quaternion.copy(cam.quaternion);fx.wave.quaternion.copy(cam.quaternion);
        fx.halo.visible=f<.75;fx.wave.visible=f<.63;
        const radius=(s.terminal?3.7:2.1)*Math.sqrt(f+.008);
        fx.halo.scale.setScalar(radius);fx.wave.scale.setScalar(radius*.67);
        fx.bits.forEach((piece,i)=>{
          const a=i*2.39996+s.target,r=(1.6+(i%4)*.54)*(s.terminal?1.65:.85)*Math.sin(f*1.36);
          piece.position.set(Math.cos(a)*r,Math.sin(a)*r-f*f*1.2,Math.sin(i*3.44)*r*.46);
          piece.rotation.set(f*5+i,f*4,a);const size=(1-f)*(.21+(i%3)*.09)*(s.terminal?1.5:.75);
          piece.scale.set(size*.7,size*1.7,size*.7);
        });
      }
    }
  }};
}
