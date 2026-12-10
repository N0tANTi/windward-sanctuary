import * as T from 'three';
import {TAU,random,smooth,vec,mesh,mat,ellipsoid,geometry,canvasTexture,clamp} from './core.js';
import {riverX,waterY,height,craterCenter} from './land.js';

function plume(parent,root,end,width,color) {
  const a=vec(...root),b=vec(...end),across=vec(b.z-a.z,0,a.x-b.x).normalize().multiplyScalar(width);
  const p=[];
  const indices=[];
  for(let i=0;i<=6;i++){
    const k=i/6,w=Math.pow(Math.sin(Math.PI*k),.64);
    const mid=a.clone().lerp(b,k);mid.y+=w*width*.32;
    for(let j=-1;j<=1;j++){
      const q=mid.clone().addScaledVector(across,j*w);q.y-=Math.abs(j)*width*w*.25;p.push(q.x,q.y,q.z);
    }
    if(i<6){const n=i*3;indices.push(n,n+3,n+1,n+1,n+3,n+4,n+1,n+4,n+2,n+2,n+4,n+5);}
  }
  return mesh(parent,geometry(p,indices),mat(color,{side:T.DoubleSide}));
}
function macaw() {
  const bird=new T.Group(),wings=[];
  const crimson=mat(0xcb3b24),dark=mat(0x362d2a),bone=mat(0xf0dfaf),gold=mat(0xeaab39);
  const body=ellipsoid(bird,crimson,0,.02,0,.13,.13,.37);body.rotation.x=.08;
  ellipsoid(bird,gold,0,-.055,.014,.113,.083,.27);
  ellipsoid(bird,crimson,0,.096,-.263,.12,.135,.141);
  for(const s of [-1,1]){
    ellipsoid(bird,bone,s*.092,.082,-.30,.034,.070,.075);
    ellipsoid(bird,dark,s*.119,.112,-.326,.018,.019,.016);
  }
  ellipsoid(bird,dark,0,.06,-.411,.063,.064,.087);
  for(let k=-2;k<=2;k++)plume(bird,[k*.022,.02,.17],[k*.061,-.02,.79-Math.abs(k)*.09],.05,k===0?'#234c82':'#b54a31');
  for(const side of [-1,1]){
    const wing=new T.Group();bird.add(wing);wing.position.set(side*.065,.06,-.09);wings.push([wing,side]);
    for(let k=0;k<9;k++) {
      const t=k/8;
      plume(wing,[side*.04,.014,k*.014],[side*(.32+.56*t),.045+.05*t,.42-.33*t],.085,k<3?'#267d9b':k<7?'#205a8e':'#284678');
    }
    for(let k=0;k<6;k++){
      const t=k/5;plume(wing,[0,.021,0],[side*(.25+.32*t),.085,.32-.26*t],.078,'#e8ac37');
      plume(wing,[0,.035,0],[side*(.17+.27*t),.105,.205-.18*t],.073,k<3?'#d44928':'#ce562a');
    }
  }
  return [bird,wings];
}
export function flock(parent) {
  const rng=random(338),birds=[];
  for(let i=0;i<6;i++){
    const [bird,wings]=macaw();parent.add(bird);
    const s=i===0?1.22:.72+rng()*.30;bird.scale.setScalar(s);
    birds.push({bird,wings,lane:i===0?-.58:(i%2?1:-1)*(.74+rng()*1.55),lead:i===0?0:2+i*1.46,phase:rng()*TAU,lift:i===0?0:.15+rng()*1.4});
  }
  return t=>{
    for(const {bird,wings,lane,lead,phase,lift} of birds){
      const z=13.35-t*16.8-lead,peel=smooth(-37,-55,z),x=riverX(Math.max(z,-45))+lane+Math.sin(t*2.3+phase)*.19+peel*(lane*2.4+4);
      const y=waterY(Math.max(z,-45))+1.29+lift+Math.sin(t*2.8+phase)*.18+peel*(4.5+lift);
      bird.position.set(x,y,z);bird.visible=z>-100;
      bird.rotation.y=-Math.atan2((riverX(Math.max(z-.35,-45))-riverX(Math.max(z+.35,-45)))/.70,1);
      bird.rotation.z=.18*Math.sin(t*2.9+phase)+peel*.24;
      for(const [wing,s] of wings)wing.rotation.z=s*(.12+Math.sin(t*9.2+phase)*.53);
    }
  };
}
export function mist(parent) {
  const rng=random(631),c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d');
  for(let i=0;i<68;i++){
    const a=rng()*TAU,r=Math.pow(rng(),.8)*40,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r,w=10+rng()*19;
    const g=ctx.createRadialGradient(x,y,0,x,y,w);g.addColorStop(0,'rgba(230,236,226,.27)');g.addColorStop(.42,'rgba(223,230,224,.16)');g.addColorStop(1,'rgba(213,223,225,0)');
    ctx.fillStyle=g;ctx.fillRect(x-w,y-w,2*w,2*w);
  }
  const map=canvasTexture(c),mists=[];
  function add(x,y,z,size,alpha,color,mode){
    const m=new T.SpriteMaterial({map,color,opacity:alpha,transparent:true,depthWrite:false,rotation:rng()*.4-.2});
    const obj=new T.Sprite(m);parent.add(obj);obj.scale.set(size,size*(mode===2?1:.48),1);
    mists.push({obj,x,y,z,phase:rng(),mode,size,alpha});
  }
  for(let i=0;i<32;i++){
    const z=rng()*75-40,x=riverX(z)+(rng()>.5?1:-1)*(4.6+rng()*5.5);
    add(x,waterY(z)+1+rng()*1.8,z,3.5+rng()*5,.10+rng()*.10,0xcadbd0,0);
  }
  for(let i=0;i<40;i++){
    const x=(rng()-.5)*27-4,z=(rng()-.5)*49;
    add(x,height(x,z)+2+rng()*2,z,4+rng()*7,.22+rng()*.24,0xe6e6df,0);
  }
  for(let i=0;i<20;i++)add(riverX(-45)+(rng()-.5)*7,-rng()*12,-47-rng()*2,2+rng()*3,.16+rng()*.18,0xcae4df,1);
  for(let i=0;i<34;i++)add(craterCenter[0],height(...craterCenter)+2.1,craterCenter[1],1.6+rng()*1.8,.49,0xab9790,2);
  return t=>{for(const {obj,x,y,z,phase,mode,size,alpha} of mists){
    if(mode===2){
      const u=(t*.17+phase)%1;obj.position.set(x+u*u*3,y+u*6.5,z+u*1.5);
      obj.scale.setScalar(size*(.65+u));obj.material.opacity=alpha*Math.sin(u*Math.PI);
    }else obj.position.set(x+Math.sin(t*.27+phase*TAU)*.45,y+Math.sin(t*(mode?.8:.23)+phase*TAU)*.21,z);
  }};
}

function route(keys,t,col) {
  const last=keys.length-1;
  let i=0;while(i<last-1&&keys[i+1][0]<t)i++;
  const a=keys[i],b=keys[i+1],prev=keys[Math.max(0,i-1)],next=keys[Math.min(last,i+2)];
  const dt=b[0]-a[0],u=clamp((t-a[0])/dt),u2=u*u,u3=u2*u;
  return a[col].map((x,k)=>{
    const v0=(b[col][k]-prev[col][k])*dt/(b[0]-prev[0]),v1=(next[col][k]-x)*dt/(next[0]-a[0]);
    return (2*u3-3*u2+1)*x+(u3-2*u2+u)*v0+(-2*u3+3*u2)*b[col][k]+(u3-u2)*v1;
  });
}
const keys=[];
for(const [t,z] of [[0,18.7],[.66,7.65],[1.32,-3.5],[2,-14.9],[2.65,-25.8],[3.16,-34.2]]) {
  keys.push([t,[riverX(z)+.12,waterY(z)+2.02,z],[riverX(z-7),waterY(z-7)+1.06,z-7],[69,.023*Math.sin(z*.12)]]);
}
keys.push(
  [3.56,[13.9,waterY(-40)+2.8,-40.5],[11.5,2,-48.5],[70,-.06]],
  [4.02,[17.4,4.4,-47.1],[6.8,2.3,-51.6],[71,-.10]],
  [4.44,[18.1,3.8,-52.1],[7.5,2.4,-51.1],[68,-.06]],
  [4.85,[14.1,6.8,-55.2],[3.5,8.4,-58.8],[62,.05]],
  [5.32,[9.2,12.1,-60],[3.3,14.8,-63.9],[56,.065]],
  [5.78,[7.12,15.6,-64.2],[3.65,15.27,-64.05],[54,.015]],
  [6.15,[8.9,16.4,-68.2],[3.0,14.9,-63.8],[54,-.01]],
  [6.74,[16.9,19.8,-74.3],[1.7,13.1,-59.8],[54,-.025]],
  [7.44,[37.5,34.4,-81],[.6,9,-40.5],[54,-.03]],
  [8.36,[69.5,52.2,-74],[.0,5.2,-17.5],[54,-.015]],
  [9.25,[88,60.4,-60],[.0,4.3,-8.3],[52,0]],
  [10,[96,63,-49],[0,4.0,-7],[51,0]]
);
export function frameCamera(camera,t) {
  camera.position.fromArray(route(keys,t,1));camera.up.set(0,1,0);
  camera.lookAt(...route(keys,t,2));
  const [fov,roll]=route(keys,t,3);camera.rotateZ(roll);camera.fov=fov;camera.updateProjectionMatrix();
}
