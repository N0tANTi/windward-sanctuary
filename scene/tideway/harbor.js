import * as T from 'three';
import {Batch,prism,tapered} from './shapes.js';
import {surface,rgb} from './material.js';
import {seed} from './course.js';
const rng=seed(9017);
const pick=a=>a[Math.floor(rng()*a.length)];
const {sin,cos,exp,PI}=Math;

function bottom(x,z){
  const bank=exp(-(((x-73)/14)**2));
  const bar=exp(-(((z-2.8-1.0*sin(x*.22))/3.9)**2));
  const shelf=exp(-(((x-73)/19)**2)-(((z-1.9)/10.8)**2));
  return -9.4+6.5*shelf+bank*bar*2.72+.23*sin(x*.92+z*1.31)*shelf+.37*cos(x*.32-z*.39);
}
function lagoon(scene){
  const geo=new T.PlaneGeometry(255,144,218,132);geo.rotateX(-PI/2);geo.translate(52,0,0);
  const pos=geo.attributes.position,col=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),y=bottom(x,z);pos.setY(i,y);
    const color=rgb(y>-3?0xd5b489:0x7f958d);color.multiplyScalar(.90+.095*sin(x*.82+cos(z*.58))+.065*rng());col.push(color.r,color.g,color.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();
  scene.add(new T.Mesh(geo,surface('bed')));
  const shoal=new Batch(),stones=Array.from({length:6},(_,i)=>{
    const g=new T.IcosahedronGeometry(1,i%2+1),p=g.attributes.position;
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
      const k=.95+.12*sin(x*3.7+i)*sin(z*4.4+.8*y)+.083*cos(y*5.1+i*2.1);
      p.setXYZ(j,x*k,y*k,z*k);
    }
    g.computeVertexNormals();return g;
  });
  for(let i=0;i<1950;i++){
    const x=54+37*rng(),z=-7+18*rng(),y=bottom(x,z);
    if(y<-6.4)continue;
    const d=.048+.49*rng()**3.3;
    const scale=z>.25?1.18:.72;
    shoal.put(pick(stones),x,y+.09,z,d*(1+rng())*scale,d*(.56+.58*rng())*scale,d*scale,
      pick([0x983f29,0xa14932,0xca7046,0xb5663e,0xde8551,0x8b644e,0xc69873,0xab7773]),rng(),6*rng(),rng()*.71);
  }
  scene.add(shoal.mesh(surface('reef')));
}
function headlands(scene){
  const rock=new Batch(),scrub=new Batch(),crown=new T.IcosahedronGeometry(1,1);
  const grass=prism([[0,0],[.13,.35],[.36,1],[.07,.78],[-.15,.10]],.025);
  function stack(x,z,radius,height,aspect,phase){
    const sides=25,levels=16,pts=[],color=[];
    function flank(i,j){
      const a=2*PI*i/sides,h=j/levels;
      const fracture=.15*sin(3*a+.6*phase)+.12*cos(5*a-h*1.7)+.09*cos(8*a+1.3*phase);
      const r=(1.03-.23*h-.11*h*h)*radius*(1+fracture);
      const shelf=j===5||j===11?.082:0.;
      const terrace=radius*(shelf+.021*sin(h*26.+2.4*cos(a*3+phase)));
      const xx=x+(r+terrace)*cos(a)+.31*radius*h;
      const zz=z+(r+terrace)*sin(a)*aspect;
      const yy=-2+h*height+.135*height*h*sin(2*a+.6*phase)+.063*height*sin(5*a+phase)*h;
      return [xx,yy,zz];
    }
    for(let j=0;j<levels;j++)for(let i=0;i<sides;i++){
      const a=flank(i,j),b=flank(i+1,j),c=flank(i+1,j+1),d=flank(i,j+1);
      const pigment=rgb(j===5||j===11?0xbf8656:0xc98a56);
      pigment.multiplyScalar(.84+.20*sin(i*.61+phase)+.075*sin(i*.48+j*.5));
      for(const v of [a,c,b,a,d,c]){pts.push(...v);color.push(pigment.r,pigment.g,pigment.b);}
    }
    for(let i=0;i<sides;i++){
      const a=flank(i,levels),b=flank(i+1,levels),c=[x+.18*radius,height-1.8,z];
      const tint=rgb(i%3===0?0x989147:0xaf9d60);
      for(const v of [a,c,b]){pts.push(...v);color.push(tint.r,tint.g,tint.b);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.computeVertexNormals();rock.parts.push(g);
    for(let i=0;i<124;i++){
      const [px,py,pz]=flank(rng()*sides,levels);
      scrub.put(crown,px,py-.08,pz,.14+.29*rng(),.06+.11*rng(),.20+.31*rng(),
        pick([0x77843b,0x9b9d45,0x688143,0xbcac59]),0,rng()*PI,0);
      for(let j=0;j<3;j++)scrub.put(grass,px,py,pz,.18+.38*rng(),.15+.61*rng(),1,
        pick([0xa3933c,0xb6ab52,0x648638]),.14,rng()*2*PI,.15+.3*rng());
    }
  }
  stack(83.5,21.2,7.4,18,.77,1.17);stack(92.8,22.1,6.7,14.7,.74,2.5);
  stack(81.2,-12.4,4.1,9.3,.77,.51);stack(76.3,-12.8,3.8,6.0,.72,1.9);
  stack(136,-6.0,9.5,19.0,.8,1.3);stack(131,-.9,5.7,10.9,.72,2.47);
  const geo=rock.mesh(surface('cliff'));geo.name='headlands';scene.add(geo,scrub.mesh(surface('leaf')));
  crown.dispose();grass.dispose();
}
function balconies(b,x,y,z,width){
  const brackets=Math.floor(width/.86);
  b.box(x,y+1.60,z-.04,width,2.63,1.22,0xc49261);
  for(let j=0;j<brackets;j++){
    const xx=x+(j+.5)*width/brackets-width*.5;
    b.put(prism([[-.61,0],[.58,0],[.58,-.23],[.18,-.32],[-.27,-.97],[-.60,-1.02]],.25),xx,y,z,1,1,1,0x9c7050,0,-PI/2);
  }
  b.box(x,y+.18,z+.08,width+.38,.31,1.64,0xd9ac78);
  b.box(x,y+.42,z+.20,width+.62,.16,1.68,0xf2ce95);
  const bays=Math.max(3,Math.floor(width/1.4)),step=width/bays;
  for(let j=0;j<bays;j++){
    const xx=x-width/2+(j+.5)*step;
    const recess=prism([[-.47,-.8],[.47,-.8],[.47,.37],[.36,.68],[0,.89],[-.36,.68],[-.47,.37]],.10);
    b.put(recess,xx,y+1.59,z+.66,step*.89,1.04,1,0x514f46);
    for(const side of [-1,1]){
      b.box(xx+side*step*.46,y+1.66,z+.81,.10,2.13,.24,0xf0c896);
      for(let n=0;n<4;n++){
        b.box(xx+side*.09,y+.99+n*.22,z+.73,.042,.49,.042,0xac986d,0,0,side*.64);
      }
    }
    b.box(xx,y+.87,z+.85,step*.91,.13,.20,0xdeba83);
    b.ball(xx,y+2.49,z+.75,.15,.19,.13,0xe4b981);
  }
  b.box(x,y+2.70,z+.24,width+.61,.32,1.68,0x966b49);
  b.box(x,y+2.91,z+.25,width+.88,.21,1.83,0xf0c591);
}
function shorePlanting(b,branches,x,y,z,height,spread){
  const pieces=19,phase=rng()*6;
  const palettes=[0x395d39,0x578536,0x719940,0x9fbb42,0xbbce51];
  branches.put(tapered([x,y,z],[x+.15,y+height,z],spread*.105,.035,7),0,0,0,1,1,1,0x746740);
  const clusters=new T.IcosahedronGeometry(1,1);
  const leaf=prism([[-.35,0],[-.12,.48],[.05,1],[.28,.46],[.25,.13],[0,-.12]],.11);
  for(let i=0;i<pieces;i++){
    const f=(i+.5)/pieces,a=i*2.399+phase;
    const crown=spread*(.28+.72*sin(PI*f)**.67)*(1-.55*f);
    const dx=cos(a)*crown*.52,dz=sin(a)*crown*.52;
    b.put(clusters,x+dx*.34,y+f*height,z+dz*.34,crown*.80,height*.078,crown*.79,
      pick([0x4e7536,0x59843d,0x719643]),.08*sin(a),a,.09*cos(a));
    for(let j=0;j<12;j++){
      const px=x+dx+(rng()-.5)*crown*.83,pz=z+dz+(rng()-.5)*crown*.78;
      const length=(.22+rng()*.37)*height/6;
      b.put(leaf,
        px,y+f*height+(rng()-.5)*.48,pz,crown*(.6+rng()*.58),length,1,pick(palettes),.16+rng()*.8,a+j*.76,(rng()-.5)*.77);
    }
  }leaf.dispose();clusters.dispose();
}
export function harbor(scene){
  lagoon(scene);headlands(scene);
  const trim=new Batch(),leaves=new Batch();
  // A gallery built into the seaward face, then the enclosed customs court at the end.
  balconies(trim,53.1,9.2,-18.3,11.2);
  balconies(trim,76,10.5,-18.5,8.4);
  balconies(trim,110,11.2,-15.2,13.1);
  balconies(trim,123,11.7,-15.3,8.9);
  for(let i=0;i<7;i++){
    const x=96.5+i*3.22;
    trim.box(x,14.8,-.9,1.04,.77,23.0,0x996b47);
    trim.box(x,15.25,-.9,1.28,.18,23.6,0xe2b77e);
    if(i>1)trim.box(x,16,-5.7,3.25,1.27,15.3,0xc59362);
  }
  for(let j=0;j<41;j++){
    const x=96.6+j*.48;
    trim.box(x,15.40,4.0,.16+.13*rng(),.15,10.1,0xab8058,0,(rng()-.5)*.045);
  }
  trim.box(107.1,15.49,-12.4,26,.61,.71,0xe3b77a);
  for(const [x,y,z,h,w] of [[34,9.4,-22,5.6,.55],[46,9.4,-21,4,.51],[63,9.4,-20,7.7,.68],
    [68,9.4,-21,5.8,.52],[73,9.4,-19.1,8.3,.64],[104,16.7,-12.0,6.8,.61],[108,16.7,-12.1,4.5,.6],
    [85,-.2,-12.9,12.4,.70],[87,-.4,-13.1,15.8,.81],[89.0,-.2,-14.3,10.0,.68],
    [116,.1,-10.0,9.6,.82],[118,0,-10.8,10.9,.80],[120,.1,-11.6,6.0,.65]]){
    if(y<1){
      trim.put(new T.CylinderGeometry(w*1.53,w*2.22,4.25,9),x,-1.68,z,1,1,1,0xaa8361);
      trim.put(new T.CylinderGeometry(w*1.67,w*1.76,.28,9),x,.56,z,1,1,1,0x9f9b69);
    }
    shorePlanting(leaves,trim,x,y,z,h,w);
  }
  // Individual folded leaves catch light on one side and curl under the trailing stem.
  const folded=new T.BufferGeometry();
  folded.setAttribute('position',new T.Float32BufferAttribute([
    0,0,0,-.34,-.45,.035,.03,-.56,.16, 0,0,0,.03,-.56,.16,.30,-.40,.0,
    -.34,-.45,.035,.05,-1,.065,.03,-.56,.16, .03,-.56,.16,.05,-1,.065,.30,-.40,.0],3));
  folded.computeVertexNormals();
  const trail=(x,y,z,length,width)=>{
    const a=rng()*6,b=rng()*6;
    const axis=f=>[x+.22*sin(f*9+a)+f*.24*cos(f*15+b),y-length*f,z+.19*cos(f*10+b)+.22*f*sin(a+f*6)];
    const pairs=Math.ceil(length/.17);
    let prev=axis(0);
    for(let j=1;j<=pairs;j++){
      const f=j/pairs,p=axis(f);
      if(j%3===0||j===pairs){leaves.put(tapered(prev,p,.024,.018,5),0,0,0,1,1,1,0x627745);prev=p;}
      for(const sign of [-1,1]){
        const breadth=width*(.42+.58*(1-f))*(.73+.49*rng()),turn=sign*(.40+.63*rng());
        leaves.put(folded,p[0]+sign*breadth*.15,p[1]+.1*rng(),p[2],breadth*.99,breadth*(.72+.37*rng()),breadth,
          pick([0x438040,0x6d9c35,0x86b53a,0xb0c347,0x97aa34]),rng()*.7-.34,b+f*4.+rng()*.85,turn);
      }
    }
  };
  for(let j=0;j<41;j++){
    const hub=pick([43.2,58.6,72.5,75.1]);
    trail(hub+(rng()-.5)*3.1,9.49,-18.40-rng()*.47,.9+7.7*rng()**1.3,.29+rng()*.36);
  }
  for(let j=0;j<49;j++){
    const z=pick([-4.9,-.7,9.2,14.8])+(rng()-.5)*2.6;
    trail(92.02+.13*(z-6.6),20.07,z,4.4+14.4*rng()**.71,.32+rng()*.44);
  }
  folded.dispose();
  const g=trim.mesh(surface()),trees=leaves.mesh(surface('leaf',
    'p.x+=.082*sin(1.6*uTime+.63*p.y+p.z)*smoothstep(2.,16.,p.y);p.z+=.054*cos(uTime*1.4+.73*p.y+p.x);'));
  scene.add(g,trees);g.name='court';
}
