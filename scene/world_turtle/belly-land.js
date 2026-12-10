import * as T from 'three';
import {TAU, clamp, smooth, fb, noise, random, geometry, mesh, mat, canvasTexture,batch} from './core.js';
import {bellyHeight} from './nursery.js';
import {SCALE,ORIGIN,vent,trackX} from './voyage-camera.js';

// Map in belly coordinates. The shoreline, relief, tributaries and colour atlas
// sample the same fields; the narrow rivers therefore follow cuts in the mesh.
const range=(x,z)=>z-((__VOYAGE__?-4:2)+x*.38+2.6*Math.sin(x*.28)+1.2*Math.sin(x*.65));
const river=z=>__VOYAGE__?ORIGIN.x+SCALE*trackX((ORIGIN.z-z)/SCALE):
  7.6+2.15*Math.sin(z*.145)+1.05*Math.cos(z*.285)+.62*Math.sin(z*.52);
const coneX=__VOYAGE__?ORIGIN.x+SCALE*vent.x:19,coneZ=__VOYAGE__?ORIGIN.z-SCALE*vent.s:-10;
function geography(x,z){
  const broad=fb(x*.127+15,z*.13),grain=fb(x*.71,z*.73),basin=fb(x*.21-92,z*.19);
  const rim=Math.hypot(x/33.5,(z+.4)/34.7)+.065*Math.sin(x*.24+z*.16)+.034*Math.cos(x*.52-z*.31)
    +(broad-.5)*.36+(grain-.5)*.12;
  const shore=.97-rim,main=Math.abs(x-river(z)),crest=Math.abs(range(x,z));
  const dry=smooth(5,16,z+.20*x+12*(broad-.5)),autumn=smooth(2,-10,x+4*Math.sin(z*.23));
  const spur=1-Math.abs(2*grain-1);
  const sideRidge=Math.abs(range(x,z)-4.0-2.5*Math.sin(x*.35));
  const fault=(4.2*Math.exp(-crest*crest/21)+1.4*Math.exp(-sideRidge*sideRidge/8))
    *(1+.62*spur)*(.39+.94*basin)*(.87+.13*Math.sin(x*.71));
  const cone=Math.hypot(x-coneX,(z-coneZ)*1.03),volcano=4.5*Math.exp(-cone*cone/15)-1.16*Math.exp(-cone*cone/1.4);
  const d=river(z)-x;
  const west=Math.abs(z-(-16+.41*d+1.1*Math.sin(d*.40)+.47*Math.sin(d*1.08)));
  const east=Math.abs(z-(11+.63*d+1.4*Math.sin(d*.53)+.43*Math.sin(d*1.37)));
  const headwater=Math.abs(z-(-10-.23*d+.85*Math.sin(d*.72)+.39*Math.sin(d*1.53)));
  const northFork=Math.abs(z-(12-.18*(d+4)-1.07*Math.sin(d*.65)));
  const feeder=Math.min(d>0?west:999,d<0?east:999,d>9?headwater*1.45:999,d< -4?northFork*1.65:999);
  const estuary=smooth(-17,-31,z),channel=Math.min(main/(.30+.12*grain+.62*estuary),feeder/.18);
  const ridge=fault*smooth(.6,2.9,main);
  const terrace=__VOYAGE__?smooth(.012,.067,shore)*(.59+.69*basin):0;
  const land=smooth(-.025,.07,shore),relief=(.48+.75*broad+.38*spur+ridge+volcano)*land+terrace;
  return {shore,broad,grain,dry,autumn,cone,ridge,channel,estuary,relief:relief*(.32+.68*smooth(.60,2.1,channel))};
}
function atlasTexture(){
  const c=document.createElement('canvas');c.width=c.height=768;
  const ctx=c.getContext('2d'),img=ctx.createImageData(c.width,c.height);
  const mix=(c,d,t)=>[0,1,2].map(k=>c[k]+(d[k]-c[k])*t);
  for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){
    const x=(i+.5)/c.width*80-40,z=(j+.5)/c.height*84-42;
    const {shore,broad,grain,dry,autumn,cone,ridge,channel,estuary}=geography(x,z);
    const fleck=noise(x*11,z*11),woods=fb(3.4*x,3.4*z),thicket=smooth(.30,.65,.54*broad+.46*woods);
    let col=mix([112,125,67],[29,68,51],thicket);
    col=mix(col,mix([136,71,36],[205,139,60],.35*woods+.65*grain),autumn*.93);
    const dune=.5+.5*Math.sin(z*7+x*2+14*broad+4*grain);
    col=mix(col,mix([170,119,77],[226,185,127],.53*grain+.32*dune+.15*fleck),dry);
    const rock=smooth(.8,2.8,ridge);
    col=mix(col,mix([69,77,83],[158,153,141],grain),rock);
    const snow=smooth(3.35,4.8,ridge+(grain-.52)*6+(woods-.50)*2.2)*smooth(.04,.19,shore);
    col=mix(col,[218,229,226],snow);
    col=mix(col,mix([59,53,54],[117,97,85],grain),smooth(7.2,3.7,cone)*.94);
    const fissure=Math.abs(Math.sin(Math.atan2(z-coneZ,x-coneX)*4+grain*.9));
    col=mix(col,[240,118,39],(1-smooth(.055,.14,fissure))*smooth(4.8,2.1,cone));
    const banks=smooth(2.1,.9,channel);
    col=mix(col,[116,146,114],banks*.78);
    col=mix(col,mix([46,112,115],[86,157,146],estuary),smooth(1.15,.45,channel));
    col=mix(col,[143,176,153],smooth(.052,.005,shore)*.75);
    if(__VOYAGE__){
      const cliff=smooth(.01,.033,shore)*(1-smooth(.043,.088,shore))*(1-smooth(2.,.6,channel));
      col=mix(col,mix([94,76,61],[159,130,99],grain),cliff*(.58+.22*woods));
    }
    col=mix(col,mix([64,137,135],[123,175,157],grain),smooth(.015,-.025,shore));
    col=mix(col,[180,187,147],smooth(-.023,-.088,shore)*.78);
    const tone=.85+.18*grain+.09*fleck+.04*woods,k=(i+j*c.width)*4;
    for(let n=0;n<3;n++)img.data[k+n]=col[n]*tone;
    img.data[k+3]=Math.round(255*smooth(-.11,-.026,shore));
  }
  ctx.putImageData(img,0,0);return canvasTexture(c);
}
export function aerialCraterHeight(){return bellyHeight(coneX,coneZ)+.19+geography(coneX,coneZ).relief;}
function miniatureForest(parent){
  const rng=random(2758),pines=[],woods=[],colour=new T.Color();
  for(let i=0;i<24500;i++){
    const x=(rng()-.5)*70,z=(rng()-.5)*72,g=geography(x,z);
    if(g.shore<.058||g.cone<6.5||g.channel<1.9||g.dry>.80||g.ridge>3.1||rng()>smooth(.31,.68,g.broad)*(.87-.58*g.dry))continue;
    const stand=fb(x*.61-17,z*.68+12),age=noise(x*.41,z*.39+19);
    if(rng()>.14+.86*smooth(.26,.60,stand))continue;
    const y=bellyHeight(x,z)+.19+g.relief,h=(.13+.42*age+.36*rng()**2)*(1-.36*g.ridge/3.2);
    const conifer=g.ridge>1.15||g.grain>.66,autumn=g.autumn;
    colour.set(conifer?'#28574d':'#477c45').lerp(new T.Color('#c5792c'),autumn*(conifer?.26:.90)).multiplyScalar(.68+.46*stand+.32*rng());
    (conifer?pines:woods).push([x,y+h*(conifer?.41:.35),z,h*(conifer?.46:.64),h*(conifer?1.36:.68),h*.51,rng()*TAU,colour.getHex()]);
  }
  const m=new T.MeshLambertMaterial();
  for(const [g,entries] of [[new T.ConeGeometry(1,1,7),pines],[new T.IcosahedronGeometry(1,0),woods]]){
    const forest=batch(parent,g,m,entries);forest.castShadow=true;forest.receiveShadow=true;
  }
}
export function bellyContinent(parent){
  const p=[],uv=[],idx=[],rows=232,cols=220;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows,x=80*u-40,z=84*v-42;
    const {relief}=geography(x,z);
    p.push(x,bellyHeight(x,z)+.19+relief,z);uv.push(u,1-v);
    if(i<cols&&j<rows){const a=j*(cols+1)+i;idx.push(a,a+cols+1,a+1,a+1,a+cols+1,a+cols+2);}
  }
  const map=atlasTexture(),land=mesh(parent,geometry(p,idx,uv),mat(0xffffff,{map,alphaTest:.025,transparent:true,roughness:.89}));
  land.receiveShadow=true;
  if(__VOYAGE__){land.castShadow=true;miniatureForest(parent);}
  const cloudMap=document.createElement('canvas');cloudMap.width=256;cloudMap.height=128;
  const ctx=cloudMap.getContext('2d'),pixels=ctx.createImageData(256,128);
  for(let j=0;j<128;j++)for(let i=0;i<256;i++){
    const x=i/256*2-1,y=j/128*2-1,r=x*x+y*y;
    const density=clamp((.65-r)*1.28+(fb(x*6+4,y*5)-.48)*1.8);
    const k=(i+j*256)*4;pixels.data[k]=235;pixels.data[k+1]=237;pixels.data[k+2]=230;
    pixels.data[k+3]=255*smooth(.04,.86,density)*.77;
  }
  ctx.putImageData(pixels,0,0);
  const vapour=canvasTexture(cloudMap),rng=random(48591);
  for(let i=0;i<45;i++){
    const a=rng()*TAU,r=Math.sqrt(rng())*.88,x=r*Math.cos(a)*32,z=r*Math.sin(a)*34;
    const w=1.0+rng()*4.5,h=.33+rng()*.28,rotation=.15+.3*rng();
    const base=bellyHeight(x,z)+geography(x,z).relief;
    for(const shadow of [true,false]){
      const cloud=mesh(parent,new T.PlaneGeometry(w,w*h),new T.MeshBasicMaterial({
        map:vapour,color:shadow?0x434345:0xfff9e9,transparent:true,opacity:shadow?.24:.78,depthWrite:false,side:T.DoubleSide}));
      cloud.position.set(x+(shadow?.6:0),base+(shadow?.24:2.3),z+(shadow?.52:0));
      cloud.renderOrder=shadow?1:2;cloud.rotation.order='YXZ';cloud.rotation.set(-Math.PI/2,rotation,0);
    }
  }
}
