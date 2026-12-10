import * as T from 'three';
import {Plate,V,mix,ease,seeded} from './ink.js';
import {centre,floorY,archAt} from './course.js';
import {ironworks} from './ironworks.js';

const tau=Math.PI*2;
const stone=['#d98b59','#eea764','#cf7350','#de8754','#e79b60','#bd7256','#edb97c'];
const ink='#66443f', seam='#99624d', cream='#ffd89e', rust='#b85a3d', brass='#f7b44b', turquoise='#358780';
function choice(r,colors){return colors[Math.floor(r()*colors.length)];}

// Every buttress has its own bedding planes, erosion profile and fracture pattern.
function mesa(p,r,x,s,base,rx,rz,h,far=false) {
  p.kind=1;
  const count=9+Math.floor(r()*4), angle=r()*.6, tilt=(r()-.5)*.16;
  const outline=Array.from({length:count},(_,j)=>{
    const a=angle+tau*(j+(r()-.5)*.35)/count, ax=Math.cos(a),az=Math.sin(a),sc=.89+r()*.16;
    return [Math.sign(ax)*Math.abs(ax)**.79*sc,Math.sign(az)*Math.abs(az)**.79*sc,r()-.5];
  });
  let level=0;const rings=[];
  const crown=.52+r()*.49, bands=2+Math.floor(r()*4), taper=.83+r()*.47;
  const levels=[[0,1.12],[.08,1.03]];
  for(let k=1;k<=bands;k++){
    const y=(k-.18+r()*.25)/(bands+1), width=mix(1,crown,y**taper);
    levels.push([y,width-.012],[y+.012+r()*.024,width+.015+r()*.046]);
  }
  levels.push([.96,crown],[1,crown*.92]);
  const bendX=(r()-.5)*.32,bendZ=(r()-.5)*.18;
  const canyonSide=Math.sign(x-centre(s));
  for(const [y,width] of levels){
    const ring=outline.map(([a,b,d])=>V(x+rx*(a*width+tilt*y+bendX*y*y+d*.09*Math.sin(y*4)),
      base+h*(y+d*.105*y)+a*rx*.065,-s+rz*(b*width+bendZ*y)));
    if(s<223)for(const v of ring){
      const edge=centre(-v.z)+13.5*canyonSide;
      if((v.x-edge)*canyonSide<0)v.x=edge;
    }
    rings.push(ring);
    if(level){
      const prev=rings[level-1], ledge=width>levels[level-1][1];
      const tone=ledge?'#aa644b':choice(r,stone);
      for(let i=0;i<count;i++){
        const j=(i+1)%count;
        p.quad(prev[i],prev[j],ring[j],ring[i],r()<.14&&!ledge?choice(r,stone):tone);
        if((ledge||level===levels.length-1||r()<.31)&&!far)p.line(ring[i],ring[j],ledge?seam:ink);
        if(!far&&r()<.65&&level%2===1){
          const f=.15+r()*.60, top=ring[i].clone().lerp(ring[j],f);
          const bottom=prev[i].clone().lerp(prev[j],f+(r()-.47)*.1);
          const mid=top.clone().lerp(bottom,.48);
          mid.x+=(r()-.5)*.34;mid.z+=(r()-.5)*.37;
          const push=V((top.x-x)/rx,0,(top.z+s)/rz).multiplyScalar(.12);
          p.stroke([top.clone().add(push),mid.add(push),bottom.clone().add(push)],ink);
          if(r()<.31)p.line(mid,mid.clone().lerp(ring[j],.14),seam);
        }
        if(!far&&level%2===1&&r()<.83){
          const outward=V((ring[i].x+ring[j].x-2*x)/rx,0,(ring[i].z+ring[j].z+2*s)/rz).multiplyScalar(.065);
          const bed=(u,v)=>prev[i].clone().lerp(prev[j],u).lerp(ring[i].clone().lerp(ring[j],u),v).add(outward);
          const start=.05+r()*.27,end=.57+r()*.4,v=.20+r()*.52;
          p.stroke([bed(start,v),bed(mix(start,end,.44),v+.04),bed(end,v+.012)],'#bb806b');
          if(r()<.48)p.line(bed(start+.08,v-.05),bed(end-.17,v-.025),'#b17a63');
        }
      }
    }
    level++;
  }
  const top=rings.at(-1);
  for(let i=0;i<count;i++)p.tri(top[i],top[(i+1)%count],V(x+(tilt+bendX)*rx,base+h*1.015,-s+bendZ*rz),cream);
  p.kind=0;
}

function ground(p,r) {
  p.kind=2;
  const surface=(x,s,dy=0)=>V(x,floorY(x,s)+dy,-s);
  for(let s=-70;s<340;s+=5)for(let x=-145;x<145;x+=8){
    const tint=r()<.035?'#e8ac6a':'#f1b972';
    p.quad(surface(x,s),surface(x+8,s),surface(x+8,s+5),surface(x,s+5),tint);
  }
  // Wind-polished streaks and pockets of shale across the flight corridor.
  for(let i=0;i<2000;i++){
    const s=r()*305-20,x=centre(s)+(r()-.5)*130, l=(.8+r()**2*8),w=.09+r()*.33;
    const a=surface(x,s,.09), b=surface(x+.28*w,s+l,.09),
          c=surface(x+w,s+l*.77,.09), d=surface(x+w*.73,s+l*.18,.09);
    p.quad(a,b,c,d,choice(r,['#e4a97d','#f9cf9b','#e9ad7e']));
  }
  for(let i=0;i<620;i++){
    const s=r()*260-16,x=centre(s)+(r()-.5)*102,rad=.16+r()**2*1.15;
    const b=floorY(x,s),v=Array.from({length:5},(_,k)=>V(x+Math.cos(k*tau/5)*rad,b+.04,-s+Math.sin(k*tau/5)*rad*.65));
    const peak=V(x-rad*.17,b+rad*.60,-s+rad*.15);
    for(let k=0;k<5;k++)p.tri(v[k],v[(k+1)%5],peak,k<2?'#d79a71':'#ecc398');
    p.line(v[2],peak,seam);
  }
  p.kind=0;
}

function arch(p){
  const s=archAt,x=centre(s),heading=Math.atan((centre(s+1)-centre(s-1))*.5);
  const local=(u,y,w)=>V(x+u*Math.cos(heading)+w*Math.sin(heading),y,-s+u*Math.sin(heading)-w*Math.cos(heading));
  const foot=-1.6, spring=4.7, inner=10.9, outer=14.5;
  const P=(a,rad,z)=>local(Math.cos(a)*rad,spring+Math.sin(a)*rad*.87,z);
  const n=19;
  for(let j=0;j<n;j++){
    const a=j*Math.PI/n+.002,b=(j+1)*Math.PI/n-.002;
    const broken=j>=3&&j<=5;
    const rim=outer+(j===9?.65:0)-(broken?.76:0);
    const za=-2.45+(broken?.54:0),zb=2.15;
    const front=[P(a,inner,za),P(b,inner,za),P(b,rim,za),P(a,rim,za)];
    const back=[P(a,inner,zb),P(b,inner,zb),P(b,rim,zb),P(a,rim,zb)];
    const col=['#e6ab78','#f4c28b','#da966d','#edb981'][j%4];
    p.cap(front,col);p.cap(back,col);p.connect(front,back,col);p.stroke(front,ink,true);
    if(j%3!==1)p.line(P(a,inner+.30,za-.014),P(b,inner+.30,za-.014),seam);
    if(j%4===1){
      const q=P(a+.02,rim,za-.02);const k=P(a+.048,rim-.65,za-.02);
      p.stroke([q,k,P(a+.03,rim-1,za-.02)],ink);
    }
  }
  for(const sign of [-1,1]){
    for(let i=0;i<4;i++){
      const y=mix(foot,spring,i/4), top=mix(foot,spring,(i+1)/4)-.025;
      const u0=sign*(inner-(i===0?.48:0)),u1=sign*(outer+(i===0?1:.18));
      const ring=h=>[local(u0,h,-2.5),local(u1,h,-2.5),local(u1,h,2.2),local(u0,h,2.2)];
      p.connect(ring(y),ring(top),'#e1a274');p.cap(ring(top),cream);p.stroke(ring(top),ink,true);
    }
  }
  // Collapsed aqueduct still shows the springing of its lost west span.
  for(let j=0;j<5;j++){
    const a=j*.125,b=a+.12;
    const block=(t,r,z)=>local(-25+Math.cos(t)*r,spring+Math.sin(t)*r*.87,z);
    const ring=z=>[block(a,10.8,z),block(b,10.8,z),block(b,14,z),block(a,14,z)];
    p.connect(ring(-2.4),ring(2.1),'#da976e');p.cap(ring(-2.4),'#eab17d');p.stroke(ring(-2.4),ink,true);
  }
  // Brass cap, repair staples, and the remnant of a turquoise wind standard.
  for(let j=0;j<3;j++){
    const u=-11.8-j*.63;
    p.beam(local(u,6.1,-2.52),local(u+.75,7.0,-2.52),.07,'#765653',4);
  }
  const mast=local(-12,10.7,-.8),end=mast.clone().add(V(0,6,0));
  p.beam(mast,end,.13,'#80503d');p.beam(end,end.clone().add(V(3.2,0,0)),.10,brass);
  const dial=(a,rad,z)=>local(rad*Math.cos(a),15.2+rad*Math.sin(a),z);
  for(let i=0;i<24;i++){
    const a=tau*i/24,b=tau*(i+1)/24;
    p.tri(dial(a,1.13,-2.54),dial(b,1.13,-2.54),dial(0,0,-2.54),'#427d79');
    p.beam(dial(a,1.13,-2.58),dial(b,1.13,-2.58),.065,brass,4);
  }
  for(let i=0;i<8;i++){
    const a=i*tau/8;
    p.tri(dial(a,.90,-2.61),dial(a-.35,.27,-2.61),dial(a+.35,.27,-2.61),cream);
  }
  const divisions=10,vertices=new Float32Array((divisions+1)*2*3),index=[];
  for(let i=0;i<divisions;i++)index.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2);
  const geom=new T.BufferGeometry();geom.setIndex(index);
  geom.setAttribute('position',new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage));
  const cloth=new T.Mesh(geom,new T.MeshBasicMaterial({color:'#548d88',side:T.DoubleSide}));
  cloth.position.copy(end);cloth.frustumCulled=false;cloth.castShadow=true;
  cloth.userData.animate=t=>{
    for(let i=0;i<=divisions;i++){
      const u=i/divisions,hem=2.78+.65*u-.34*Math.abs(Math.sin(Math.PI*3*u));
      const ripple=.22*Math.sin(4*t-u*7)+.12*Math.sin(7*t-12*u);
      vertices.set([2.81*u,0,0,2.81*u+.19+.10*Math.cos(3*t-u*4),-hem,.38+ripple],6*i);
    }
    geom.attributes.position.needsUpdate=true;
  };
  return cloth;
}

function windmill(p,x,s,y,scale,rotors){
  const pt=(a,b,c)=>V(x+a*scale,y+b*scale,-s+c*scale);
  for(const a of [-1,1])for(const c of [-1,1])p.beam(pt(a*1.5,0,c),pt(a*.38,8,c*.4),.17*scale,'#905d47',5);
  for(let i=0;i<3;i++){
    const h=i*2.3, w=1.5-h*.13;
    p.beam(pt(-w,h+.2,1-h*.07),pt(w-.2,h+2.25,.86-h*.07),.10*scale,'#945e49',4);
  }
  const rotor=new Plate(),hub=pt(0,8.3,.65),origin=V(0,0,0);
  for(let i=0;i<6;i++){
    const a=i*tau/6+.34;
    const at=(rad,angle,z)=>pt(rad*Math.cos(angle),8.3+rad*Math.sin(angle),z).sub(hub);
    rotor.beam(origin,at(3.65,a,.69),.06*scale,'#704e45',4);
    const sail=[at(1.25,a,.62),at(3.62,a,.72),at(3.58,a+.36,.77),at(1.59,a+.24,.78)];
    rotor.cap(sail,i%3?'#f4d49c':turquoise);rotor.stroke(sail,ink,true);
  }
  const wheel=rotor.build();wheel.position.copy(hub);rotors.push(wheel);
  p.beam(pt(0,8.3,.5),pt(0,8.3,1.0),.28*scale,brass);
}
// The pass was a wind-powered salt works. Kilns, drying racks and canvas awnings
// give the rock faces a human scale, including from across the basin.
function works(p,x,s,y,k,az=0){
  const L=(u,h,v)=>V(x+k*(u*Math.cos(az)+v*Math.sin(az)),y+h*k,-s+k*(-u*Math.sin(az)+v*Math.cos(az)));
  const box=(u,v,w,d,h,base,col)=>{
    const ring=b=>[L(u-w,b,v-d),L(u+w,b,v-d),L(u+w,b,v+d),L(u-w,b,v+d)];
    p.connect(ring(base),ring(base+h),col);p.cap(ring(base+h),cream);p.stroke(ring(base+h),ink,true);
  };
  for(let j=0;j<3;j++){
    const u=j*2.55-2.4,h=2.7+j*.68,v=j===1?-1.2:0,w=1.5;
    box(u,v,w,1.6,h,0,'#edbb86');box(u,v,w+.14,1.76,.20,h,'#be7855');
    box(u-.35,v-.52,.48,.47,.6,h+.19,'#ddb082');
    const fr=v+1.62;
    for(const offset of [-.65,.45]){
      const a=u+offset;
      p.quad(L(a,1.3,fr),L(a+.36,1.3,fr),L(a+.36,2.08,fr),L(a,2.08,fr),'#684d49');
      p.line(L(a-.10,1.27,fr),L(a+.48,1.27,fr),ink);
    }
    if(j===1)continue;
    for(let t=0;t<5;t++){
      const a=u-w+t*2*w/5,b=a+2*w/5;
      const veil=[L(a,h-.40,fr),L(b,h-.40,fr),L(b,h-.85,fr+1.16),L(a,h-.85,fr+1.16)];
      p.cap(veil,t%2?'#f0cf91':'#64a09a');
    }
    for(const end of [-1,1])p.beam(L(u+end*w,0,fr+1.1),L(u+end*w,h-.83,fr+1.1),k*.07,ink,4);
  }
  for(let j=0;j<2;j++){
    const u=4+j*1.1,h=5.3-j*1.25;
    p.beam(L(u,0,-.8),L(u,h,-.8),k*(.38-j*.04),'#c68364',8,true);
    p.beam(L(u,h-.4,-.8),L(u,h+.12,-.8),k*.46,cream,8,true);
  }
  for(const off of [-.25,.25])p.beam(L(-3.8+off,0,.92),L(-3.8+off,3.2,.60),.046*k,rust,4);
  for(let j=0;j<10;j++)p.line(L(-4.05,j*.31,.92-j*.03),L(-3.55,j*.31,.92-j*.03),ink);
}

function faultSpur(p,r,x,s,base,w,d,h,lean){
  p.kind=1;
  // A sheared spine exposes alternating hard and soft beds on its tall face.
  const profile=[[-1,-.6],[-.63,-1],[.44,-.91],[1,-.36],[.82,.76],[.28,1],[-.52,.78],[-.94,.21]];
  const tips=profile.map(()=>r());let prev;
  for(const [j,[f,width]] of [[0,1.24],[.18,1],[.23,1.04],[.63,.77],[.67,.83],[.93,.49],[1,.33]].entries()){
    const pts=profile.map(([u,v],i)=>V(x+w*(u*width+lean*f),base+h*(f+tips[i]*.09*f)+u*f*h*.12,-s+d*(v*width+.2*f)));
    if(prev)for(let i=0;i<pts.length;i++){
      const k=(i+1)%pts.length;
      p.quad(prev[i],prev[k],pts[k],pts[i],['#ce804e','#a65e44','#e2a464','#b36448','#edaf71','#d48956'][j-1]);
      if(j>3||i%2===0)p.line(pts[i],prev[i],ink);
      if(j===3||j===6)p.line(pts[i],pts[k],seam);
    }
    prev=pts;
  }
  p.cap(prev,cream);p.kind=0;
}
function mineBenches(p){
  p.kind=1;
  const N=112,tints=['#d79960','#f1bd7a','#af624d','#de945d','#9f6353'];
  function rim(a,k,y){
    const wobble=3*Math.sin(a*7+.6)+1.8*Math.sin(a*14)+4*Math.sin(a*3);
    return V(28+(110+15*k+wobble)*Math.cos(a),y,-475+(64+12*k+wobble)*Math.sin(a));
  }
  for(let k=0;k<5;k++){
    let b=-22+k*3.9;
    for(let i=0;i<N;i++){
      const a=i*tau/N,g=(i+1)*tau/N;
      if(a>.50&&a<2.22)continue;
      const u=rim(a,k,b),v=rim(g,k,b),q=rim(a,k+.18,b+3.9),w=rim(g,k+.18,b+3.9);
      p.quad(u,v,w,q,tints[k]);p.quad(q,w,rim(g,k+1,b+3.9),rim(a,k+1,b+3.9),k%2?'#efc686':'#d4a471');
      p.line(q,w,ink);
    }
  }
  // Exposed salt shelf under the crawler treads.
  const ring=(rx,rz,y)=>Array.from({length:36},(_,i)=>V(60+rx*Math.cos(i*tau/36),y,-488+rz*Math.sin(i*tau/36)));
  const a=ring(88,47,-23),b=ring(82,42,-18.0);p.connect(a,b,'#a4634f');p.cap(b,'#d4ad80');p.stroke(b,ink,true);
  p.kind=0;
}

export function landscape(){
  const p=new Plate(), r=seeded(71725),rotors=[];
  ground(p,r);
  for(const side of [-1,1]){
    for(let s=-34;s<213;s+=16+r()*9){
      const rx=11+r()*13,rz=11+r()*15;
      const width=18+4*Math.sin(s*.06+side)+r()*5+ease(174,211,s)*10+24*(1-ease(25,89,s));
      const x=centre(s)+side*(width+rx);
      const h=(12+r()*17)*(1-.35*ease(155,205,s));
      mesa(p,r,x,s,-2,rx,rz,h);
      if(r()<.44)mesa(p,r,x+side*4,s+rz*.1,h*.83,rx*.52,rz*.51,5+r()*16);
      if(r()<.5)mesa(p,r,x-side*rx*.65,s+rz*.33,-1,4+r()*6,5+r()*6,3+r()*4);
    }
    for(let s=-15;s<225;s+=26+r()*20){
      const x=centre(s)+side*(65+r()*24);
      mesa(p,r,x,s,-4,18+r()*14,18+r()*17,21+r()*27);
    }
  }
  for(const [x,s,rx,rz,h] of [[16,24,3.6,5.6,10],[-28,68,6,8,13],[24,88,4,4.5,15],[-17,147,5,7,16],[9,182,4.5,5.5,19],[-33,205,5,8,20]]){
    mesa(p,r,x,s,-1,rx,rz,h);
    mesa(p,r,x+.32,s+.22,-1+h*.96,rx*.72,rz*.70,2.4);
  }
  const banner=arch(p);
  for(const [x,s,k] of [[-19,29,.68],[6,70,.62],[32,126,1.1],[-26,173,1.05],[9,206,1.0]]){
    windmill(p,x,s,floorY(x,s),k,rotors);
  }
  for(const [x,s,k,az] of [[-21,28,.86,.3],[6,70,.57,-.24],[33,124,1.12,-.70],[-26,173,.81,.48],[9,205,.85,-.4]]){
    works(p,x+2.3,s+2.0,floorY(x,s),k,az);
  }
  const water=new Plate();water.kind=3;
  water.quad(V(-1100,-21.4,90),V(1100,-21.4,90),V(1100,-21.4,-1150),V(-1100,-21.4,-1150),'#62b9b2');
  for(let i=0;i<1200;i++){
    const x=(r()-.5)*650,s=224+r()*425,w=.8+r()**2*9;
    water.tri(V(x-w,-21.33,-s),V(x+w,-21.33,-s),V(x+.2*w,-21.33,-s-.25-r()*.8),'#cbddbf');
  }
  for(let i=0;i<98;i++){
    const s=250+r()*465,x=(r()-.5)*870;
    if((Math.abs(x-20)<52&&s<365)||(x>-152&&x<230&&s>335&&s<560))continue;
    const rx=5+r()**1.4*33,rz=5+r()*25,h=7+r()**1.35*57;
    mesa(p,r,x,s,-26,rx,rz,h,s>480);
    if(r()<.32)mesa(p,r,x,s,h-27,rx*.59,rz*.57,7+r()*16,s>480);
  }
  const strata=seeded(4531);
  for(const [x,s,w,d,h,lean] of [[-35,29,9,13,55,.45],[63,75,10,18,69,-.52],[-62,124,12,15,71,-.63],
    [35,146,7,13,51,.45],[-43,182,7,11,62,-.52],[-90,266,15,15,94,.60],[107,298,15,19,86,-.45],
    [-205,484,23,33,135,.9],[263,520,29,25,158,-.94],[-129,620,22,31,101,.76]]){
    const b=s<225?-1:-25;
    faultSpur(p,strata,x,s,b,w,d,h,lean);
    faultSpur(p,strata,x+w*1.25,s+5,b,w*.7,d*.68,h*.58,lean*.7);
  }
  for(const [x,s,rx,rz,h] of [[-48,312,23,17,33],[65,336,16,22,27],[-81,379,22,15,45],[165,399,18,19,31]]){
    mesa(p,r,x,s,-25,rx,rz,h);works(p,x,s,h-25,1.28,.14);
  }
  for(let layer=0;layer<2;layer++) {
    let last=null;const z=-720-layer*185;
    for(let x=-1000;x<=1000;x+=14){
      const h=8+layer*20+18*Math.sin(x*.017+layer)**2+15*Math.sin(x*.04-layer)**4+r()*7;
      const point=V(x,h,z);
      if(last)p.quad(V(last.x,-27,z),V(x,-27,z),point,last,layer?'#aea3ac':'#b799a0');last=point;
    }
  }
  mineBenches(p);
  mesa(p,strata,-32,445,-23,25,17,22);
  const industry=ironworks();
  const group=new T.Group();group.add(p.build(),water.build({cast:false}),industry,banner,...rotors);
  group.userData.animate=t=>{
    banner.userData.animate(t);industry.userData.animate(t);rotors.forEach((w,i)=>w.rotation.z=t*(.62+i*.09));
  };
  return group;
}
