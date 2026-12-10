import * as T from 'three';
import {Batch,prism,tapered} from './shapes.js';
import {surface} from './material.js';
import {seed} from './course.js';
const rand=seed(55318),tau=Math.PI*2;
const sandstone=[0xdeaf72,0xe2b97d,0xe7c48d,0xd8a86e,0xe5bc80];
const roofs=[0x597863,0x698a70,0x688a76,0x577d75];
const pick=a=>a[Math.floor(rand()*a.length)];
const cone=(n,top=0,bottom=1)=>new T.CylinderGeometry(top,bottom,1,n,1,false);
function archShape(r,cap){
  const v=[[-r,cap],[r,cap],[r,0]];
  for(let i=1;i<=24;i++){const a=Math.PI*i/24;v.push([r*Math.cos(a),r*Math.sin(a)]);}return prism(v,1);
}
const archCache=new Map();
function arch(b,x,z,foot,span,spring,depth,cap){
  const r=span*.411,crown=foot+spring,top=crown+cap,key=r+'|'+cap;
  if(!archCache.has(key))archCache.set(key,archShape(r,cap));
  b.put(archCache.get(key),x,crown,z,1,1,depth,0xdbb582);
  for(const sign of [-1,1]){
    const k=x+sign*(r+(span/2-r)*.5),w=span/2-r;
    b.box(k,(foot+top)/2,z,w,top-foot,depth,pick(sandstone));
    b.box(k,crown-.15,z,w+.16,.35,depth+.29,0xe9c996);
    b.box(k,foot+.62,z,w+.2,1.24,depth+.35,0xc7a175);
  }
  for(let i=0;i<13;i++){
    const a=i*Math.PI/13+.006,h=(i+1)*Math.PI/13-.006,R=r+.34+(i===6?.15:0);
    const edge=prism([[r*Math.cos(a),r*Math.sin(a)],[R*Math.cos(a),R*Math.sin(a)],[R*Math.cos(h),R*Math.sin(h)],[r*Math.cos(h),r*Math.sin(h)]],1);
    b.put(edge,x,crown,z,1,1,depth+.21,i%4===0?0xf0d19f:0xe4c18e);edge.dispose();
  }
  return top;
}
function windowRow(b,x,y,z,width,n){
  const step=width/n;
  for(let i=0;i<n;i++){
    const xx=x-width/2+(i+.5)*step,ww=Math.min(step*.51,1.02);
    const niche=prism([[-.5,-.56],[.5,-.56],[.5,.1],[.39,.35],[0,.57],[-.39,.35],[-.5,.1]],1);
    b.put(niche,xx,y,z,ww,1.5,.10,0x8e795e);
    b.box(xx,y-.15,z+.07,.084,1, .12,0xc3a47a);
    b.box(xx,y-.79,z,ww+.19,.14,.32,0xe9c997);
    niche.dispose();
  }
}
function parapet(b,x,y,z,w,d){
  b.box(x,y,z,w+.55,.36,d+.56,0xeed19b);
  b.box(x,y+.27,z,w+.21,.2,d+.22,0xae875c);
  const n=Math.floor(w/1.12);for(let i=0;i<n;i++)b.box(x-w*.5+(i+.5)*w/n,y-.39,z+d*.5,.28,.58,.46,0xdcb680);
}
function crown(b,x,y,z,w,d){
  const h=w*.26;
  const pts=[[-w*.55,0],[w*.55,0],[w*.36,h*.52],[w*.22,h]];
  pts.push([-w*.22,h],[-w*.36,h*.52]);
  b.put(prism(pts,d+.7),x,y,z,1,1,1,pick(roofs));
  for(let j=0;j<4;j++)b.box(x,y+h*j/4,z,w*(1.1-.65*j/4),.09,d+.83,0x90a172);
  b.box(x,y+h+.1,z,w*.46,.20,d+.27,0x828b62);
}
function tower(b,x,z,w,d,h){
  const c=pick(sandstone);b.box(x,h/2-1.5,z,w,h+3,d,c);
  for(const side of [-1,1])b.box(x+side*(w/2-.24),h/2,z,.46,h,d+.30,0xcda578);
  parapet(b,x,h,z,w,d);windowRow(b,x,h-2.1,z+d/2+.03,w-.6,Math.max(3,Math.floor(w/1.55)));
  windowRow(b,x,h-4.1,z+d/2+.03,w*.8,Math.max(2,Math.floor(w/2.4)));
  // The flight circles the buildings, so the end walls have inhabited galleries too.
  for(const side of [-1,1]){
    const xx=x+side*(w*.5+.05);
    for(let j=0;j<4;j++){
      const zz=z+d*(j-1.5)/5;
      b.box(xx,h-2.35,zz,.12,1.53,.65,0x586e66);
      b.box(xx+.07*side,h-2.32,zz,.14,.12,.69,0xc8ab7f);
      b.box(xx+.11*side,h-3.14,zz,.27,.15,.96,0xe4c294);
      b.box(xx,h-5.18,zz,.12,1.03,.48,0x797e6c);
    }
    b.box(xx,h-3.57,z,.49,.24,d*.88,0x917b60);
    b.box(xx+side*.10,h-3.39,z,.63,.16,d*.94,0xe8c897);
    for(const j of [-1,0,1])b.box(xx,h-3.99,z+j*d*.29,.47,.65,.31,0xc2a179);
  }
  if(w>=8){
    const zz=z+d*.5,x0=x+w*.18;
    b.box(x0,h-4.96,zz+.54,w*.49,.25,1.26,0xb48c61);
    b.box(x0,h-4.09,zz+1.10,w*.5,.105,.1,0x96784f);
    for(let j=0;j<7;j++)b.box(x0+(j-3)*w*.075,h-4.49,zz+1.10,.065,.76,.08,0x8c7959);
    const awning=pick([0x789a81,0xcd8755,0xc69765]);
    for(let j=0;j<9;j++){
      const ax=x0+(j-4)*w*.062;
      b.box(ax,h-3.15,zz+.65,w*.063,.10,1.54,j%3?awning:0xdace9f,.22);
      b.box(ax,h-3.42,zz+1.37,w*.062,.25,.065,j%3?awning:0xdace9f);
    }
    for(const side of [-1,1])b.put(tapered([x0+side*w*.24,h-4.98,zz+1.11],[x0+side*w*.24,h-3.22,zz+1.11],.045,.04),0,0,0,1,1,1,0x937451);
  }
  crown(b,x,h+.41,z,w,d);
}
function arcade(b,x,z,n,span,foot,spring,depth){
  const cap=span*.46+1.65,top=foot+spring+cap;
  for(let j=0;j<n;j++){
    const u=x+(j-(n-1)/2)*span;arch(b,u,z,foot,span,spring,depth,cap);
    windowRow(b,u,top-.72,z+depth/2+.07,span*.82,Math.max(2,Math.floor(span/2)));
  }
  parapet(b,x,top+.08,z,n*span,depth);return top;
}
function makeMountains(b){
  for(let k=0;k<3;k++){
    const rad=155+k*53;const bands=8,segs=145;
    const verts=[],cols=[];const phase=rand()*4;
    function point(i,j){
      const a=i*tau/segs,s=j/bands;const rough=Math.sin(a*21+phase)*3+Math.sin(a*38+3*k)*1.8;
      const peak=19+16*Math.abs(Math.sin(a*4.5+phase))+12*Math.sin(a*9+2*k)+rough;
      const dr=rad+s*(29+6*Math.cos(a*13))+.7*Math.sin(i*4.21+j*2.57);
      return [49+dr*Math.cos(a),-6+peak*s+2.8*Math.sin(s*Math.PI)*Math.sin(i*.62+j*1.36)+k*6,dr*Math.sin(a)];
    }
    const palette=[[0xb48b6b,0xcda57b,0xc09972],[0xc3a186,0xd4af93,0xc5a082],[0xceac9a,0xe0c2a7,0xd5b09b]][k];
    for(let i=0;i<segs;i++)for(let j=0;j<bands;j++){
      const a=point(i,j),c=point(i+1,j+1),d=point(i,j+1),e=point(i+1,j);
      for(const tri of [[a,e,c],[a,c,d]]){
        const g=new T.Color().setHex(pick(palette),T.LinearSRGBColorSpace);
        for(const v of tri){verts.push(...v);cols.push(g.r,g.g,g.b);}
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();b.parts.push(g);
  }
}
export function city(scene){
  const masonry=new Batch(),plant=new Batch(),metal=new Batch();
  makeMountains(masonry);
  // The upper aqueduct steps down into three separate inhabited islands.
  const distant=new Batch();arcade(distant,0,0,11,7,0,14,3.8);
  const bridge=distant.mesh(surface());bridge.position.set(91,0,-51);bridge.rotation.y=-.65;scene.add(bridge);
  // Sunlit sandstone fins rise behind the far end of the flooded valley.
  const ridge=new Batch();
  for(let i=0;i<23;i++){
    const xx=140+rand()*54,zz=-61+i*4.8,w=6+rand()*12,h=30+rand()*24+12*Math.sin(i*.73);
    const pts=[],sides=10,bend=rand()*8-3,phase=rand()*6;
    const mesa=.17+rand()*.30;
    const rings=[[0,1.4],[.24,1.2],[.46,.87],[.51,.82],[.63,.77],[.69,.61],[.84,.56],[.96,mesa],[1,mesa*.86],[1.015,.02]];
    function summit(j,k){
      const [v,r]=rings[j],a=2*Math.PI*k/sides,flute=1+.17*Math.cos(a*3+phase)+.11*Math.sin(a*4-phase);
      return [bend*v*v+w*r*Math.cos(a)*flute,h*v+.125*h*Math.min(1,r+.19)*Math.sin(a+v*2+phase),1.35*w*r*Math.sin(a)*flute];
    }
    for(let j=0;j<rings.length-1;j++)for(let k=0;k<sides;k++){
      const a=summit(j,k),b=summit(j,k+1),c=summit(j+1,k+1),d=summit(j+1,k);
      pts.push(...a,...c,...b,...a,...d,...c);
    }
    const rock=new T.BufferGeometry();rock.setAttribute('position',new T.Float32BufferAttribute(pts,3));rock.computeVertexNormals();
    ridge.put(rock,xx,-3,zz,1,1,1,pick([0xab7758,0xcd9466,0xc98b5e,0xc6906d]));
  }
  scene.add(ridge.mesh(surface()));
  const high=new Batch();
  for(let j=0;j<10;j++){
    const x=j*6.7,top=arch(high,x,0,-3,6.7,25,3.3,4.30);
    arch(high,x,0,top,6.7,1.6,2.8,3.35);
    high.box(x,top+5.14,0,6.72,.29,3.2,0xe5b97a);
  }
  const highBridge=high.mesh(surface());highBridge.position.set(116,0,-38);highBridge.rotation.y=-1.14;scene.add(highBridge);
  for(const [x,z,w,d,h] of [[22,-22,8,7,8],[37,-35,10,9,13],[67,-28,10,8,20],[74,-36,10,7,15],[88,-31,9,8,11],[102,-24,13,10,18],[123,-26,11,9,16],[44,-59,10,9,18],[111,-59,9,8,30],[142,-3,9,8,14],[150,16,8,8,22],[163,-11,13,9,26]])tower(masonry,x,z,w,d,h);
  const walking=arcade(masonry,57,-21,8,6.3,-2,6.4,4.4);
  arcade(masonry,111,-18,7,6.8,-2,9.1,5.2);
  // A turquoise lantern atop the main signal tower.
  const lanternX=66;
  masonry.put(cone(8,.78,1),lanternX,24.3,-28,2.65,2.6,2.65,0xeac797);
  masonry.put(cone(8,0,1),lanternX,26.6,-28,3.10,2.1,3.10,0x4f8177);
  metal.box(lanternX,28.5,-28,.12,2.1,.12,0xe5ac53);
  const gate=new Batch();const gateTop=arcade(gate,0,0,3,23,-3,10,5.8);
  for(const side of [-1,1])tower(gate,side*21,0,5,6,gateTop+3.1);
  const port=gate.mesh(surface());port.name='passage';port.position.set(95,0,6.6);port.rotation.y=Math.PI/2+.13;scene.add(port);
  // Flooded roof and broken customs stairs beside the rider's second leap.
  const roof=new Batch();crown(roof,0,0,0,6.8,4);
  const sunken=roof.mesh(surface());sunken.position.set(41,-1.85,-5.9);sunken.rotation.set(-.13,.13,.09);scene.add(sunken);
  for(let i=0;i<19;i++){const top=-1+i*.29;masonry.box(106+i*.5,(top-3)/2,-8.5,.55,top+3,3.1,i%3?0xd1ab78:0xe2c08d);}
  masonry.box(116,.66,-11.8,4.1,7.1,8,0xd0a575);parapet(masonry,116,4.32,-11.8,4.1,8);
  // Handfuls of rock exposed through the shallow, red gravel bank.
  const stone=new T.IcosahedronGeometry(1,1);
  for(let i=0;i<190;i++){
    const x=64+rand()*19,z=-4.8+rand()*10+.8*Math.sin(x);
    const h=.18+rand()**2*.62,y=-1.27+.72*Math.exp(-((z+2.7)**2)/3.8);
    masonry.put(stone,x,y,z,h*(.8+rand()),h*.58,h,pick([0xae523b,0xc76744,0xa76645,0xcf8451]),rand(),rand()*6,rand());
  }
  const leaves=new T.IcosahedronGeometry(1,0);
  function vine(x,top,z,len){
    const phase=rand()*5,clr=pick([0x52863e,0x8cad41,0xb1c54e,0x4d7d46,0x8da548]);
    for(let j=0;j<len;j+=.27){
      const xx=x+.21*Math.sin(phase+j*.83)+.04*Math.sin(phase+j*3),w=.06+(1-j/len)*.35;
      plant.put(leaves,xx,top-j,z+.13*Math.sin(j),.033,.23,.045,0x627e43);
      for(const side of [-1,1])if(rand()>.18)plant.put(leaves,xx+side*w*.46,top-j+.05,z+.14+.16*rand(),w*(.38+.55*rand()),.12+rand()*.12,.062,clr,rand()*.6,side*.42,side*(.45+.60*rand()));
    }
  }
  for(let i=0;i<100;i++){
    const x=32+rand()*50;const len=rand()>.75?3+rand()*7:rand()*1.6+.3;
    vine(x,walking+.31,-18.65,len);
    plant.put(leaves,x,walking+.36,-18.92,.6+rand(),.28+rand()*.3,.7,pick([0x72974d,0x879e53,0xa0ad58]),0,rand()*3,0);
  }
  for(let i=0;i<86;i++){const z=-17+i*.49;vine(92.02+.13*(z-6.6),gateTop+.4,z,rand()>.6?5+rand()*15:rand()*2);}
  for(let j=0;j<14;j++)vine(61+j*.68,20,-23.83,.8+rand()*5);
  // Brass navigation dials and copper pennants break up the roofline.
  const moving=[];
  for(const [x,y,z] of [[41,walking,-20],[56,walking,-20],[73,walking,-20],[95,gateTop,0],[103,18,-24],[122,16,-26]]){
    metal.put(tapered([x,y,z],[x,y+4.3,z],.09,.044),0,0,0,1,1,1,0x8c683c);
    const flagB=new Batch();flagB.put(prism([[0,0],[1.85,-.32],[1.22,-.67],[1.68,-.88],[0,-.73]],.035),0,0,0,1,1,1,0xe18a43);
    const flag=flagB.mesh(surface('plain'));flag.position.set(x,y+4,z);scene.add(flag);moving.push(flag);
  }
  for(const [x,y,z] of [[56,walking+2,-20],[102,20,-24]]){
    metal.put(new T.TorusGeometry(1.57,.105,8,40),x,y,z,1,1,1,0xcd9a58,-.18,.12,0);
    metal.put(new T.TorusGeometry(1.26,.07,6,32),x,y,z,1,1,1,0xf2cb84,.60,.72,.44);
    metal.ball(x,y,z,.30,.30,.30,0x5ba69b);
  }
  scene.add(masonry.mesh(surface()),plant.mesh(surface('plain')),metal.mesh(surface('plain')));
  return t=>moving.forEach((f,i)=>{f.rotation.set(.07*Math.sin(t*3+i),.25+.23*Math.sin(t*4+i),.07*Math.sin(t*5+i));});
}
