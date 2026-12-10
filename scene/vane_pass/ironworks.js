import * as T from 'three';
import {Plate,V,mix,seeded} from './ink.js';
import {exhaust} from './plume.js';
import {centre,floorY,pose} from './course.js';

const TAU=Math.PI*2, steel='#414556',edge='#34313e',unlit='#282d3b',sun='#ffc365',
  bone='#edcf98',oxide='#cc6342',red='#ec6736',petrol='#497876',white='#f6e1b5';

function slab(p,x,y,z,w,h,d,tint,trim=false){
  const bevel=Math.min(w,d)*.095;
  const ring=height=>[[-w/2+bevel,-d/2],[w/2-bevel,-d/2],[w/2,-d/2+bevel],
    [w/2,d/2-bevel],[w/2-bevel,d/2],[-w/2+bevel,d/2],[-w/2,d/2-bevel],[-w/2,-d/2+bevel]]
    .map(([a,b])=>V(x+a,y+height,z+b));
  const low=ring(0),high=ring(h);p.connect(low,high,tint);p.cap(low,tint);p.cap(high,tint);
  if(trim){p.stroke(high,edge,true);p.stroke(low,edge,true);}
}
function ringBeam(p,c,r0,r1,z0,z1,tint,n=40){
  const circle=(r,z)=>Array.from({length:n},(_,i)=>V(c.x+r*Math.cos(TAU*i/n),c.y+r*Math.sin(TAU*i/n),c.z+z));
  const a=circle(r0,z0),b=circle(r1,z0),d=circle(r0,z1),e=circle(r1,z1);
  p.connect(a,b,tint);p.connect(d,e,tint);p.connect(b,e,tint);p.connect(a,d,tint);p.stroke(e,edge,true);
}
function pipe(p,points,r,col){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];p.beam(a,b,r,col,8);
    const v=b.clone().sub(a).normalize().multiplyScalar(r*.22);
    p.beam(b.clone().sub(v),b.clone().add(v),r*1.15,steel,10,true);
  }
}
function gantry(p,a,b,width,height,panels,col){
  const mid=(t,side,up)=>a.clone().lerp(b,t).add(V(0,height*up,width*side*.5));
  const r=Math.max(.11,height*.071);
  for(const side of [-1,1]){
    for(const up of [0,1])p.beam(mid(0,side,up),mid(1,side,up),r*1.35,col,5);
    for(let i=0;i<panels;i++){
      const f=i/panels,g=(i+1)/panels;
      p.beam(mid(f,side,0),mid(f,side,1),r*.85,steel,5);
      p.beam(mid(f,side,i%2),mid(g,side,1-i%2),r,col,5);
      if(side===1)p.beam(mid(f,-1,0),mid(f,1,0),r,steel,5);
    }
  }
  p.quad(mid(0,-1,0),mid(1,-1,0),mid(1,1,0),mid(0,1,0),steel);
}
function cable(p,a,b,sag,r=.11){
  let last=a;
  for(let i=1;i<=10;i++){
    const u=i/10,pt=a.clone().lerp(b,u);pt.y-=sag*4*u*(1-u);
    p.beam(last,pt,r,unlit,4);last=pt;
  }
}
function tread(p,x,y,z,length){
  const a=length*.32,r=7;
  function loop(depth){
    return Array.from({length:24},(_,i)=>{
      const side=i<12?1:-1,angle=(i%12)/11*Math.PI-Math.PI/2+(side<0?Math.PI:0);
      return V(x+side*a+r*Math.cos(angle),y+r*Math.sin(angle),z+depth);
    });
  }
  const front=loop(4.6),rear=loop(-4.6);
  p.cap(front,steel);p.cap(rear,steel);p.connect(front,rear,unlit);p.stroke(front,edge,true);
  for(let i=0;i<5;i++){
    const cx=x+mix(-a,a,i/4),c=V(cx,y,z+4.6);
    ringBeam(p,c,2.8,4.6,0,.55,oxide,16);p.beam(c,c.clone().add(V(0,0,1.0)),1.8,petrol,8);
  }
  for(let i=0;i<front.length;i++)p.beam(front[i],rear[i],.45,steel,4);
}
function cabins(p){
  slab(p,17,18,0,88,5,30,steel,true);slab(p,20,23,0,89,2,32,oxide,true);
  slab(p,13,25,-1,55,15,23,bone,true);slab(p,16,40,-1,63,2.1,26,red,true);
  for(let i=0;i<12;i++)slab(p,-12+i*4.5,31,10.7,3.1,4.1,.5,i%5===0?sun:unlit);
  for(let j=0;j<8;j++)slab(p,41+j*2.4,27,13,1.2,9,1,steel);
  for(let i=0;i<4;i++){
    const x=40+i*4.7;slab(p,x,24.8,0,4.2,13-i*.65,24,petrol,true);
    for(let j=0;j<4;j++)slab(p,x,27+j*2,12.2,2.7,.7,.6,unlit);
  }
  slab(p,2,42,-1,24,6,19,petrol,true);slab(p,2,48,0,27,1,21,bone,true);
  for(let j=0;j<3;j++)slab(p,-6+j*8,44,8.9,6.5,2.7,.4,unlit);
  // A forward control blister, sloping visor and riveted maintenance hatch.
  slab(p,-9,35.7,13.8,18,6.1,9.2,oxide,true);
  slab(p,-9,41.8,14.7,20,1.3,10.2,bone,true);
  for(let i=0;i<4;i++)slab(p,-15+i*4,38.2,18.55,3.25,2.7,.55,'#324c53');
  const hatch=21;
  slab(p,hatch,26.5,11.65,24,13,1.75,'#b85b3c',true);
  // The white fleet number is painted directly onto the chipped access panel.
  const glyphs=['1111011','0110000']; // 9 and 1, in seven-segment stencil order.
  const strokes=[[0,1,1,1],[1,1,1,.5],[1,.5,1,0],[0,0,1,0],[0,.5,0,0],[0,1,0,.5],[0,.5,1,.5]];
  glyphs.forEach((mask,i)=>strokes.forEach(([ax,ay,bx,by],j)=>{
    if(mask[j]==='0')return;
    const x=hatch-7+6.8*i;
    const a=V(x+ax*4,28.4+ay*8.7,12.60),b=V(x+bx*4,28.4+by*8.7,12.60);
    const h=V(-(b.y-a.y),b.x-a.x,0).normalize().multiplyScalar(.53);
    p.quad(a.clone().add(h),b.clone().add(h),b.clone().sub(h),a.clone().sub(h),white);
  }));
  const dirt=seeded(17);
  for(let i=0;i<55;i++){
    const x=hatch-11+dirt()*22,y=27.1+dirt()*11.9,w=.18+dirt()*.85;
    p.tri(V(x,y,12.65),V(x+w,y+.15,12.65),V(x+w*.74,y+.08+dirt()*.28,12.65),i%4?steel:bone);
  }
  for(const x of [hatch-11,hatch+11])for(const y of [27.5,32.5,38.2])
    p.beam(V(x,y,12.6),V(x,y,12.85),.37,steel,6);
  for(let x=-22;x<58;x+=5.8){
    const y=21.2,z=15.25;
    p.quad(V(x,y,z),V(x+2.6,y,z),V(x+4.8,y+2.0,z),V(x+2.1,y+2.0,z),sun);
  }
  // Staggered decks, rail posts and stairs establish the scale of the chassis.
  for(const [x,y,w,z] of [[16,24,85,16],[11,41,64,13],[2,49,27,10.5]]){
    for(let i=0;i<=w;i+=4)p.beam(V(x-w/2+i,y,z),V(x-w/2+i,y+1.6,z),.15,steel,4);
    p.beam(V(x-w/2,y+1.6,z),V(x+w/2,y+1.6,z),.16,sun,4);
  }
  for(const x of [-12,-10.4])p.beam(V(x,19,16.3),V(x+7,40.8,13.6),.19,steel,5);
  for(let i=0;i<24;i++){
    const f=i/23;p.beam(V(-12+7*f,19+21.8*f,16.3-2.7*f),V(-10.4+7*f,19+21.8*f,16.3-2.7*f),.12,bone,5);
  }
}
function bucketWheel(){
  const p=new Plate(),c=V(0,0,0),rad=31;
  for(const z of [-3.3,2.6])ringBeam(p,c,rad-4,rad,z,z+1.2,oxide);
  ringBeam(p,c,14.8,19.4,-3.5,4,steel);
  ringBeam(p,c,4.6,9.0,-4.2,4.4,petrol);
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    const polar=(r,ang,z)=>V(Math.cos(ang)*r,Math.sin(ang)*r,z);
    if(i%2===0){
      const spoke=[polar(5.8,a-.35,4.3),polar(14,a-.02,4.3),polar(rad-1,a+.18,4.3),
        polar(rad-1,a+.44,4.3),polar(16,a+.41,4.3),polar(5.8,a+.60,4.3)];
      p.cap(spoke,i%4?oxide:bone);p.stroke(spoke,edge,true);
      p.beam(polar(16,a+.27,4.4),polar(16,a+.27,4.8),.91,unlit,6);
    }
    p.beam(polar(18,a,-3.2),polar(rad,a+.18,3.6),.64,steel,5);
    // Open scoop, dark throat and an asymmetric cutting lip.
    const side=z=>[polar(rad-1,a-.12,z),polar(rad+5.7,a-.115,z),polar(rad+7.1,a+.087,z),
      polar(rad+3.3,a+.17,z),polar(rad-1,a+.15,z)];
    const back=side(-5.7),front=side(5.8);
    p.cap(front,i%3===0?bone:red);p.cap(back,oxide);
    for(const k of [0,2,3,4]){const j=(k+1)%5;p.quad(front[k],front[j],back[j],back[k],k===2?bone:steel);}
    p.stroke(front,edge,true);
    p.quad(polar(rad+1.4,a-.095,5.93),polar(rad+5,a-.091,5.93),polar(rad+5.8,a+.04,5.93),polar(rad+2.5,a+.032,5.93),steel);
    for(const z of [-4.7,-1.6,1.6,4.7])p.beam(polar(rad+5.4,a-.115,z),polar(rad+8.7,a-.154,z),.70,bone,4);
  }
  p.beam(V(0,0,-5.5),V(0,0,5.7),5.7,steel,16,true);
  p.beam(V(0,0,5.7),V(0,0,6.6),3.7,sun,8,true);
  for(let i=0;i<8;i++){const a=i*TAU/8;
    p.beam(V(4.4*Math.cos(a),4.4*Math.sin(a),5.7),V(4.4*Math.cos(a),4.4*Math.sin(a),6.1),.48,bone,6);}
  return p.build();
}
function saltRig(){
  const p=new Plate();
  for(const z of [-10,10])for(const x of [-9,42])tread(p,x,6.5,z,48);
  for(const x of [-9,42])slab(p,x,12,0,13,7,22,oxide,true);
  cabins(p);
  gantry(p,V(-65,48,1),V(13,42,1),8,8,10,bone);
  gantry(p,V(13,42,1),V(85,54,1),9,7,9,oxide);
  for(const z of [-6,7]){
    p.beam(V(-5,40,z),V(17,98,z),1.65,oxide,6,true);
    p.beam(V(41,39,z),V(17,98,z),1.85,bone,6,true);
    p.beam(V(2,56,z),V(32,57,z),.73,steel,5);
    cable(p,V(17,98,z),V(-65,55,z),2.2,.36);cable(p,V(17,96,z),V(-37,54,z),1.5,.26);
    cable(p,V(17,96,z),V(81,58,z),1.8,.37);
  }
  slab(p,17,96,.5,9,5,19,red,true);
  p.beam(V(17,101,0),V(17,115,0),.42,steel,5);
  slab(p,17,111.5,0,3,.7,2,sun);
  slab(p,78,51,-1,15,11,17,petrol,true);
  for(const y of [53,57,60])slab(p,78,y,7.7,14,.75,.65,bone);
  for(const [x,z,h] of [[34,-5,67],[46,-5,59]]){
    const a=V(x,33,z),b=V(x,h,z);p.beam(a,b,2.2,oxide,12,true);
    for(let j=36;j<h;j+=6)p.beam(V(x,j,z),V(x,j+.9,z),2.5,j%3?steel:bone,12);
    p.beam(b,b.clone().add(V(0,1.8,0)),2.75,steel,12,true);
  }
  pipe(p,[V(-19,19,12),V(-26,19,12),V(-26,36,12),V(-19,41,12),V(-9,41,12)],.96,petrol);
  const body=p.build(),wheel=bucketWheel();
  const smoke=[exhaust(34,68,-5,57,26),exhaust(46,60,-5,43,22),exhaust(-75,14,-4,68,23,true)];
  const chips=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),130);
  chips.frustumCulled=false;
  const rand=seeded(371),salts=Array.from({length:chips.count},(_,i)=>{
    chips.setColorAt(i,new T.Color([bone,sun,'#b77a50','#8b6252'][i%4]));
    return [rand(),rand(),rand(),rand()];
  });
  const chip=new T.Object3D();
  wheel.name='bucket-wheel';wheel.position.set(-65,49,1);body.add(wheel,...smoke,chips);
  body.position.set(49,-19,-484);body.rotation.y=.47;body.scale.setScalar(1.26);
  body.userData.animate=t=>{
    wheel.rotation.z=-.19*t;smoke.forEach(m=>m.userData.animate(t));
    salts.forEach(([start,k,r,z],i)=>{
      const f=(t*(.46+k*.24)+start)%1;
      chip.position.set(-77-k*3-f*(5+r*9),16.5+(9+5*r)*f-23*f*f,3+z*5+f*r*2);
      chip.scale.setScalar((.16+.38*r)*Math.min(1,f*10,(1-f)*10));
      chip.rotation.set(f*7,r*4,f*3);chip.updateMatrix();chips.setMatrixAt(i,chip.matrix);
    });
    chips.instanceMatrix.needsUpdate=true;
  };
  return body;
}

function hopper(p,x,y,z,size){
  const ring=(w,d,h)=>[V(x-w,y+h,z-d),V(x+w,y+h,z-d),V(x+w,y+h,z+d),V(x-w,y+h,z+d)];
  const a=ring(size*1.1,size*.72,0),b=ring(size*.73,size*.45,-size*1.13);
  p.connect(a,b,oxide);p.cap(b,steel);p.stroke(a,edge,true);
  for(const side of [-1,1])p.beam(a[side===1?2:3],V(x,y+size*1.12,z),size*.076,steel,4);
  p.beam(V(x,y+size*1.1,z),V(x,y+size*1.65,z),size*.08,steel,4);
}
function passIndustry(p){
  // The low pressure main follows the right bank; repaired sleeves and sunken
  // supports run past the pilot at a readable scale.
  let last;
  for(let s=-12;s<=205;s+=6){
    const x=centre(s)+12.4+.7*Math.sin(s*.08),y=floorY(x,s)+1.75;
    const next=V(x,y,-s);
    if(last)pipe(p,[last,next],.61,s%24===0?bone:'#a55239');
    if(s%12===0){slab(p,x,y-2.0,-s,1.8,1.48,1.55,'#997155',true);}
    last=next;
  }
  // The abandoned track is partly buried. Its converging rails carry the eye
  // around the first bend without marking an artificial centreline.
  for(let s=-10;s<152;s+=2.5){
    const x=centre(s)-7.8+Math.sin(s*.036)*2.7,g=centre(s+2.5)-7.8+Math.sin((s+2.5)*.036)*2.7;
    for(const side of [-.82,.82]){
      const a=V(x+side,floorY(x+side,s)+.16,-s),b=V(g+side,floorY(g+side,s+2.5)+.16,-s-2.5);
      p.beam(a,b,.087,steel,4);
    }
    if(Math.sin(s*1.45)>-.58)p.beam(V(x-1.2,floorY(x-1.2,s)+.10,-s),V(x+1.2,floorY(x+1.2,s)+.10,-s+.14),.14,'#865641',4);
  }
  for(const [s,yaw] of [[54,.18],[158,-.22]]){
    const x=centre(s),L=(u,y,z=0)=>V(x+u,y,-s+u*yaw+z);
    const h=s===54?18.2:26.3;
    const broken=s===54;
    for(const sign of broken?[1]:[-1,1]){
      for(const dz of [-1.4,1.4]){
        p.beam(L(sign*17,-1,dz),L(sign*16,h,dz),.38,steel,5);
        p.beam(L(sign*20,-1,dz),L(sign*16,h,dz),.30,oxide,5);
      }
      slab(p,x+sign*16,h-1.4,-s+sign*16*yaw,4.2,2.1,4.5,red,true);
    }
    const end=broken?9:-19;
    gantry(p,L(end,h),L(21,h),2.9,2.55,broken?4:14,broken?oxide:bone);
    pipe(p,[L(end-.6,h+3),L(23,h+3)],.58,petrol);
    cable(p,L(end,h+1.5,1.6),L(25,h+2.8,1.6),broken?2.3:5.2,.09);
    if(!broken)hopper(p,x+9,h-7.1,-s+9*yaw,1.65);
  }
}

function fossilBed(p){
  const palette=['#edc990','#e8b77e','#f2d6a1','#c99872'];
  const profile=[[-1.2,-.5],[-.7,-1],[.6,-.87],[1,-.33],[.87,.66],[.14,1],[-.94,.65]];
  for(const [s,x,h,bend,broken] of [[30,-27,16,5,true],[40,-34,27,10,false],[51,-39,33,17,false],
    [62,-42,30,15,false],[74,-43,20,9,true]]){
    const centres=[[0,0,2.5],[.10,.22,2.25],[.13,.55,1.75],[.28,.81,1.39],
      [.52,.96,1.02],[.77,1,.61],[1,.92,.12]];
    let prev;
    const count=broken?4:centres.length;
    for(let j=0;j<count;j++){
      const [f,g,r]=centres[j],cy=h*g-1,px=x+bend*f,pz=-s+g*g*3.5;
      const tilt=Math.max(-.05,(f-.14)*1.45);
      const row=profile.map(([a,b])=>V(px+r*a*Math.cos(tilt),cy-r*a*Math.sin(tilt),pz+r*b*.78));
      if(prev){p.connect(prev,row,palette[(s+j)%palette.length]);p.line(prev[4],row[4],edge);
        if(j>1)p.line(prev[1],row[1],'#9a7965');
      }
      if(j===count-1){p.cap(row,broken?'#996d55':bone);p.stroke(row,edge,true);}
      prev=row;
    }
    const base=V(x,-.6,-s),end=V(x+2.5,1.8,-s-7);
    p.beam(base,end,2.7,'#d6a879',8,true);p.beam(end,end.clone().add(V(.4,.4,-1.2)),3.05,bone,8,true);
  }
}

// Aerial ore barges use a segmented hull with fins and a suspended cargo keel.
// Their slow drift against the far rim gives a scale cue above the open pit.
function barge(){
  const p=new Plate(),rings=[];
  for(const [x,r] of [[-9,.16],[-7,1.85],[-3.6,2.6],[2.7,2.55],[6.5,1.83],[8,.48]]){
    const ring=Array.from({length:10},(_,i)=>V(x,r*Math.cos(i*TAU/10),r*.78*Math.sin(i*TAU/10)));
    if(rings.length)p.connect(rings.at(-1),ring,rings.length===2?oxide:bone);
    p.stroke(ring,steel,true);rings.push(ring);
  }
  slab(p,0,-3.9,0,9,1.3,2.4,steel,true);
  for(const x of [-3.5,3.5])for(const z of [-.9,.9])p.beam(V(x,-3,z),V(x*1.36,-1,z*1.75),.10,steel,4);
  const fin=[V(-5.5,1,0),V(-8.5,3.7,0),V(-10,3.7,0),V(-8.7,0,0)];p.cap(fin,red);p.stroke(fin,edge,true);
  return p.build();
}
function oreDock(p){
  const stations=[V(84,4,-349),V(114,16,-385),V(139,32,-449),V(148,48,-528)];
  for(let j=1;j<stations.length;j++){
    const a=stations[j-1],b=stations[j];
    // The conveyor runs diagonally in depth. Offset its two side rails in the
    // horizontal direction perpendicular to the belt.
    const axis=b.clone().sub(a);axis.y=0;axis.normalize();
    const normal=V(-axis.z,0,axis.x).multiplyScalar(2.3);
    const at=(f,side,h)=>a.clone().lerp(b,f).addScaledVector(normal,side).add(V(0,h,0));
    for(const side of [-1,1]){
      for(const h of [0,3.4])p.beam(at(0,side,h),at(1,side,h),.41,bone,5);
      for(let i=0;i<9;i++){
        p.beam(at(i/9,side,i%2*3.4),at((i+1)/9,side,(1-i%2)*3.4),.28,oxide,5);
        if(i%3===0){
          const pt=at(i/9,side,0),root=V(pt.x+normal.x*side,-22.3,pt.z+normal.z*side);
          p.beam(root,pt,.73,steel,6);
          slab(p,root.x,-22.5,root.z,3.6,4.4,4.1,'#ad795a',true);
          const other=at(i/9,-side,0);
          p.beam(root.clone().lerp(pt,.24),other.clone().lerp(pt,.13),.32,oxide,5);
        }
      }
    }
    p.quad(at(0,-1,0),at(1,-1,0),at(1,1,0),at(0,1,0),steel);
  }
  // Silo rows and a loading shed on the western bench show the machine's scale.
  for(let i=0;i<6;i++){
    const x=-108+i*5.9,z=-480-i*4,y=-5+i*.42;
    p.beam(V(x,y-17,z),V(x,y+8,z),2.9,i%3?bone:oxide,14,true);
    p.beam(V(x,y+6.8,z),V(x,y+7.7,z),3.03,steel,14);
  }
  slab(p,86,-4,-350,16,10,9,petrol,true);slab(p,86,6,-350,18,.9,10,bone,true);
}
// Suspended wind pennants and their service hoists sit on the quarry benches.
// The narrow blades pass close to the camera and give the open pit a foreground.
function surveyHoists(p){
  for(const [i,t] of [12.15,16.2,21.1,27.95,32.3,36.55].entries()){
    const k=pose(t),side=i%2?-1:1;
    const at=(w,h,d)=>V(k.x+w*Math.cos(k.yaw)+d*Math.sin(k.yaw),k.y+h,k.z-w*Math.sin(k.yaw)+d*Math.cos(k.yaw));
    const w=side*(16+i%3*1.5),bottom=-22-k.y,top=8+i%3*1.2;
    for(const d of [-1.7,1.7]){
      p.beam(at(w+side*3.1,bottom,d*1.7),at(w,top,d),.30,steel,6);
      p.beam(at(w-side*.8,bottom,d*1.7),at(w,top,d),.31,oxide,6);
    }
    for(let h=bottom+4;h<top;h+=6.8){
      const u=(top-h)/(top-bottom);
      p.beam(at(w+side*u*2.7,h,-1.8),at(w+side*u*2.7,Math.min(h+6.8,top),1.8),.18,steel,5);
    }
    const tip=w-side*5.2;
    p.beam(at(w+side*2,top,0),at(tip,top+.32,0),.36,oxide,6);
    p.beam(at(w,top-4.1,0),at(tip,top+.32,0),.22,steel,6);
    for(let j=0;j<3;j++){
      const x=tip+side*j*1.48,a=at(x,top+.19,0),b=at(x+side*1.19,top+.19,0);
      const c=at(x+side*.37,top-3.32+j*.53,1.26);
      p.tri(a,b,c,j===1?bone:red);p.stroke([a,b,c],edge,true);
    }
    if(i===1||i===4){
      const opposite=-w*1.6;
      p.beam(at(opposite,bottom,0),at(opposite,top+9,0),.46,oxide,6);
      cable(p,at(w,top+1.4,0),at(opposite,top+9,0),1.1,.12);
    }
  }
}
export function ironworks(){
  const group=new T.Group(),plates=new Plate(),rig=saltRig();passIndustry(plates);fossilBed(plates);oreDock(plates);surveyHoists(plates);
  const cargo=[barge(),barge(),barge()];
  cargo.forEach((ship,i)=>ship.name='barge-'+i);
  const loc=[[-98,68,-397,1.32],[-135,59,-422,.88],[135,74,-475,1.16]];
  const suspended=new Plate();hopper(suspended,0,0,0,2.5);const car=suspended.build();
  car.name='ore-car';
  const A=V(-68,62,-224),B=V(56,67,-252);cable(plates,A,B,6,.19);
  for(const v of [A,B]){plates.beam(V(v.x,-23,v.z),v,1.0,steel,6);plates.beam(v.clone().add(V(-4,-24,0)),v,.5,oxide,5);}
  group.add(plates.build(),rig,car,...cargo);
  group.userData.animate=t=>{
    rig.userData.animate(t);
    const f=t<32?.20+.022*t:.904+.088*(1-Math.exp(-.25*(t-32)));car.position.copy(A).lerp(B,f);car.position.y-=6*4*f*(1-f)+4.1;
    cargo.forEach((ship,i)=>{const [x,y,z,k]=loc[i];ship.position.set(x+t*(.9+.32*i),y+.42*Math.sin(.57*t+i),z);
      ship.rotation.y=-.18+i*.23;ship.rotation.z=.025*Math.sin(.57*t+i);ship.scale.setScalar(k);});
  };
  return group;
}
