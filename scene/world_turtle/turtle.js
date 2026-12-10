import * as T from 'three';
import {TAU,clamp,random,noise,fb,vec,mat,mesh,ellipsoid,geometry,strand,canvasTexture} from './core.js';

// Clip a cell by the perpendicular bisector to its neighbour.
function clip(poly,dx,dy,limit) {
  const result=[];
  for(let i=0;i<poly.length;i++) {
    const a=poly[i], b=poly[(i+1)%poly.length];
    const fa=a[0]*dx+a[1]*dy-limit, fz=b[0]*dx+b[1]*dy-limit;
    if(fa<=0)result.push(a);
    if((fa<=0)!==(fz<=0)) {
      const k=fa/(fa-fz); result.push([a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])]);
    }
  }
  return result;
}
function skin(cols,rows,base,seed) {
  const c=document.createElement('canvas'); c.width=1024;c.height=512;
  const ctx=c.getContext('2d'),rng=random(seed),w=c.width/cols,h=c.height/rows;
  ctx.fillStyle='#4a4032';ctx.fillRect(0,0,c.width,c.height);
  const lattice=Array.from({length:cols*rows},()=>[rng()*.64+.18,rng()*.64+.18,rng()]);
  const point=(i,j)=>{
    const [a,b,v]=lattice[((j%rows+rows)%rows)*cols+(i%cols+cols)%cols];
    return [(i+a)*w,(j+b)*h,v];
  };
  for(let j=-1;j<=rows;j++) for(let i=-1;i<=cols;i++) {
    const [x,y,v]=point(i,j);
    let poly=[[-w*2,-h*2],[w*2,-h*2],[w*2,h*2],[-w*2,h*2]];
    for(let n=-2;n<=2;n++)for(let m=-2;m<=2;m++) {
      if(!m&&!n)continue;
      const [px,py]=point(i+m,j+n),dx=px-x,dy=py-y;
      poly=clip(poly,dx,dy,(dx*dx+dy*dy)*.5);
    }
    if(!poly.length)continue;
    const lum=base+v*15+6*Math.sin(i*1.6+j*.8);
    const grad=ctx.createLinearGradient(x-w*.4,y-h*.6,x+w*.4,y+h*.6);
    grad.addColorStop(0,'hsl(42, 35%, '+(lum+15)+'%)');
    grad.addColorStop(.23,'hsl(37, 37%, '+(lum+5)+'%)');
    grad.addColorStop(.8,'hsl(31, 33%, '+lum+'%)');
    grad.addColorStop(1,'hsl(31, 35%, '+(lum-10)+'%)');
    ctx.beginPath();poly.forEach(([u,v],k)=>k?ctx.lineTo(x+u*.94,y+v*.94):ctx.moveTo(x+u*.94,y+v*.94));ctx.closePath();
    ctx.fillStyle=grad;ctx.fill();
    ctx.strokeStyle='rgba(217,190,123,.55)';ctx.lineWidth=Math.min(w,h)*.055;ctx.stroke();
  }
  const pix=ctx.getImageData(0,0,c.width,c.height),paint=pix.data.slice();
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++) {
    const u=(x+Math.round((fb(x*.026+42,y*.03)-.5)*12)+c.width)%c.width;
    const v=(y+Math.round((fb(x*.026,y*.03+80)-.5)*9)+c.height)%c.height;
    const i=(y*c.width+x)*4,j=(v*c.width+u)*4,grain=fb(x*.06,y*.074),marble=fb(x*.017+91,y*.024);
    const pore=noise(x*.36,y*.36),moss=smoothInk(marble);
    const k=.57+.64*grain+(rng()-.5)*.16+.22*marble-.32*Math.max(0,(pore-.70)*2.7);
    pix.data[i]=paint[j]*k*(1-moss*.13);pix.data[i+1]=paint[j+1]*k*(1+moss*.04);pix.data[i+2]=paint[j+2]*k;
  }
  ctx.putImageData(pix,0,0);
  const texture=canvasTexture(c);texture.wrapS=texture.wrapT=T.RepeatWrapping;
  return mat(0xffffff,{map:texture,bumpMap:texture,bumpScale:.10,roughness:.67,side:T.DoubleSide});
}
const smoothInk=x=>clamp((x-.48)*3);

// Sections run aft to fore. Each frame is perpendicular to the curved spine.
function loft(parent,sections,material,ripple=0) {
  const center=new T.CatmullRomCurve3(sections.map(([z,y])=>vec(0,y,z)));
  const radii=new T.CatmullRomCurve3(sections.map(([, ,a,b],i)=>vec(a,b,i)));
  const p=[],uv=[],ind=[],n=100,s=72;
  for(let i=0;i<=n;i++) {
    const u=i/n, c=center.getPoint(u), d=center.getTangent(u), r=radii.getPoint(u);
    for(let j=0;j<=s;j++) {
      const v=j/s, a=v*TAU, k=1+ripple*(Math.sin(u*101+1.6*Math.cos(a))*.7+Math.sin(u*207+Math.sin(a))*.3);
      p.push(c.x+Math.sin(a)*r.x*k,c.y-d.z*Math.cos(a)*r.y*k,c.z+d.y*Math.cos(a)*r.y*k);
      uv.push(v,u);
      if(i<n&&j<s){const b=i*(s+1)+j;ind.push(b,b+1,b+s+1,b+1,b+s+2,b+s+1);}
    }
  }
  return mesh(parent,geometry(p,ind,uv),material);
}
function iris() {
  const c=document.createElement('canvas');c.width=c.height=384;
  const ctx=c.getContext('2d'),rng=random(444);
  const g=ctx.createRadialGradient(184,185,30,192,192,191);
  g.addColorStop(0,'#392012');g.addColorStop(.35,'#ddae53');g.addColorStop(.7,'#a86a21');g.addColorStop(.94,'#624427');g.addColorStop(1,'#231d16');
  ctx.fillStyle=g;ctx.fillRect(0,0,384,384);
  for(let i=0;i<1400;i++) {
    const a=rng()*TAU,l=58+rng()*102,r=l+4+rng()*36;
    ctx.strokeStyle=rng()>.5?'rgba(245,204,116,.30)':'rgba(59,34,22,.39)';
    ctx.lineWidth=.35+rng()*1.65;ctx.beginPath();ctx.moveTo(192+Math.cos(a)*l,192+Math.sin(a)*l);
    ctx.quadraticCurveTo(192+Math.cos(a+.036)*(l+r)/2,192+Math.sin(a+.036)*(l+r)/2,192+Math.cos(a+.01)*r,192+Math.sin(a+.01)*r);ctx.stroke();
  }
  for(let i=0;i<9500;i++){
    const a=rng()*TAU,r=52+rng()*123;ctx.fillStyle=rng()>.45?'rgba(80,41,17,.23)':'rgba(237,196,109,.27)';
    ctx.fillRect(192+Math.cos(a)*r,192+Math.sin(a)*r,.4+rng()*2.2,.5+rng()*1.6);
  }
  const shade=ctx.createLinearGradient(20,0,35,320);shade.addColorStop(0,'rgba(44,29,21,.80)');
  shade.addColorStop(.53,'rgba(65,41,23,.12)');shade.addColorStop(1,'rgba(92,62,32,.15)');
  ctx.fillStyle=shade;ctx.fillRect(0,0,384,384);
  return canvasTexture(c);
}
function eye(parent,side,scales) {
  const g=new T.Group();parent.add(g);g.position.set(3.62*side,15.35,-64.0);
  g.quaternion.setFromUnitVectors(vec(0,0,1),vec(side,.15,-.38).normalize());
  const dark=mat(0x382d22);
  ellipsoid(g,scales,0,0,-.08,1.52,1.23,.55);
  ellipsoid(g,dark,0,0,.35,1.12,.93,.32);
  const disk=mesh(g,new T.CircleGeometry(.81,80),mat(0xffffff,{map:iris(),roughness:.32}));
  disk.position.z=.665;disk.scale.y=.96;
  ellipsoid(g,mat(0x16130f,{roughness:.37}),0,.025,.67,.34,.405,.093);
  ellipsoid(g,new T.MeshBasicMaterial({color:0xe7e6c8}),-.15,.22,.757,.057,.029,.012);
  const p=[],uv=[],idx=[],closed=[],n=80,layers=9;
  for(let i=0;i<=n;i++){
    const a=TAU*i/n,cs=Math.cos(a),sn=Math.sin(a);
    for(let j=0;j<=layers;j++){
      const t=j/layers,innerX=cs*.91,innerY=sn*(sn>0?.52:.57)*(.65+.35*Math.abs(sn))+.06*cs;
      const x=innerX*(1-t)+cs*1.55*t,y=innerY*(1-t)+sn*(sn>0?1.24:1.05)*t;
      const z=.727+.09*Math.abs(sn)+.13*Math.sin(Math.PI*t)-.58*t*t-.035*cs;
      p.push(x,y,z);closed.push(x,y-(1-t)*(innerY-.06*cs)*.97,z+.09*(1-t));
      uv.push(i/n,t*.18+.38);
      if(i<n&&j<layers){const b=i*(layers+1)+j;idx.push(b,b+1,b+layers+1,b+1,b+layers+2,b+layers+1);}
    }
  }
  const lidGeometry=geometry(p,idx,uv);
  lidGeometry.morphAttributes.position=[new T.Float32BufferAttribute(closed,3)];
  return mesh(g,lidGeometry,scales);
}
function flipper(parent,side,rear,material) {
  const root=new T.Group();parent.add(root);root.position.set(side*(rear?20:22),-3,rear?26:-21);
  const p=[],uv=[],idx=[],rings=42,steps=24;
  for(let i=0;i<=rings;i++) {
    const t=i/rings,w=(rear?4.4:6.5)*Math.pow(Math.sin(Math.PI*t),.65)+.1;
    for(let j=0;j<=steps;j++) {
      const a=j/steps*TAU;
      p.push(side*(rear?20:33)*t,-3*Math.sin(Math.PI*t)-t*(rear?2:5)+Math.sin(a)*w*.23,
        (rear?19*t*t:-10*t+5*t*t)+Math.cos(a)*w);
      uv.push(j/steps,i/rings);
      if(i<rings&&j<steps){const b=i*(steps+1)+j;idx.push(b,b+1,b+steps+1,b+1,b+steps+2,b+steps+1);}
    }
  }
  mesh(root,geometry(p,idx,uv),material);return root;
}
export function turtle(parent) {
  const scales=skin(23,13,36,641),neckSkin=skin(48,34,33,561),shellSkin=skin(24,10,22,752);
  const shell=ellipsoid(parent,shellSkin,0,0,0,37.3,1,48.4,100);
  const vertices=shell.geometry.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const y=vertices.getY(i);vertices.setY(i,y*(y>0?.56:8.5));
  }
  shell.geometry.computeVertexNormals();
  const rim=mat(0x846c46), groove=mat(0x55432e),lines=[];
  for(let i=0;i<=128;i++){const a=i/128*TAU;lines.push([37.13*Math.cos(a),.32,48.13*Math.sin(a)]);}
  strand(parent,lines,.25,rim,256,8);
  const plates=[],indices=[],hues=[],rng=random(310);
  for(let i=0;i<64;i++){
    const start=plates.length/3,shade=.81+rng()*.26;
    for(let j=0;j<=5;j++)for(let k=0;k<=6;k++){
      const u=k/6,v=j/5,a=(i+.03+u*.94+.27*v)/64*TAU;
      const bulge=Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
      const radial=1.001+.005*bulge-.024*v*v;
      plates.push(37.25*radial*Math.cos(a),.26-2.55*v+.27*Math.sin(Math.PI*u)*v,48.32*radial*Math.sin(a));
      new T.Color(v<.4?'#b39661':v<.7?'#907349':'#6d563b').multiplyScalar(shade*(.8+.25*bulge)).toArray(hues,hues.length);
      if(j<5&&k<6){const b=start+j*7+k;indices.push(b,b+1,b+7,b+1,b+8,b+7);}
    }
  }
  mesh(parent,geometry(plates,indices,null,hues),mat(0xffffff,{vertexColors:true,side:T.DoubleSide}));
  for(let i=0;i<73;i++) {
    const a=i/73*TAU,points=[];
    for(let j=0;j<5;j++){const q=j/4,ang=a+.031*q;points.push([(37.2-.58*q*q)*Math.cos(ang),.12-2.2*q,(48.3-.74*q*q)*Math.sin(ang)]);}
    strand(parent,points,.07,groove,6,4);
  }
  loft(parent,[[-31,-2,5.7,5.3],[-40,-1.5,4.8,4.4],[-49,.8,3.6,3.4],[-55,5.2,3.05,3.3],[-58.3,10.2,3.26,3.25],[-60,13,3.65,3.2]],neckSkin,.042);
  loft(parent,[[-56.7,12.65,.75,1.55],[-58.4,13.43,3.18,3.16],[-61.6,14.26,4.18,3.7],[-64.25,14.22,3.91,3.25],[-66.75,13.75,3,2.55],[-69,13.43,1.74,1.72],[-70.2,13.22,.16,.31]],scales,.007);
  const eyes=[];
  for(const side of [-1,1]) {
    eyes.push(eye(parent,side,scales));
    strand(parent,[[.25*side,12.85,-70.08],[1.62*side,12.68,-69.2],[2.8*side,12.55,-67.18],[3.67*side,12.58,-64.1],[3.87*side,12.84,-62.7]],.11,mat(0x382719),35);
    const nostril=ellipsoid(parent,mat(0x392b1e),side*1.6,14.46,-69.06,.23,.13,.16);
    nostril.rotation.y=side*.55;
  }
  const fins=[];
  for(const side of [-1,1])for(const rear of [false,true])fins.push([flipper(parent,side,rear,neckSkin),side,rear]);
  const tail=ellipsoid(parent,neckSkin,0,-2.3,46,2.25,1.8,8.0);tail.rotation.x=.13;
  return t=>{
    const blink=.065+.91*Math.exp(-((t-5.99)**2)/.0068);
    for(const eye of eyes)eye.morphTargetInfluences[0]=blink;
    for(const [fin,side,rear] of fins) {
    fin.rotation.z=side*(.06+(rear?.085:.20)*Math.sin(t*.88+(rear?1.5:0)+side*.14));
    fin.rotation.y=side*.08*Math.cos(t*.88+(rear?1:0));
  }};
}
