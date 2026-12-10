import * as T from 'three';
import {TAU,clamp,smooth,fb,noise,random,mesh,mat,geometry,batch,canvasTexture} from './core.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {leafSpray,mottled} from './land.js';
import {trackX,relief,vent,station} from './voyage-camera.js';

const hashNoise=`
float hh(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}
`;
function geology(sandstone=false){
  const m=mat(0xffffff,{vertexColors:!sandstone,roughness:.93,side:T.DoubleSide});
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 rockP,terrainNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrockP=position;terrainNormal=normal;');
    shader.fragmentShader='varying vec3 rockP,terrainNormal;\n'+hashNoise+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=rockP;vec2 u=vec2(p.x+.37*p.z,p.y*.81+p.z*.25);
      float rough=nn(u*1.6), grit=nn(u*11.7),fold=nn(p.xz*.105);
      `+(sandstone?`
      float beds=p.y*.71+.40*sin(p.x*.23)+.82*fold+.23*nn(u*.56);
      float seam=fract(beds),fine=fract(5.2*beds+.13*rough);
      vec3 rock=mix(vec3(.245,.066,.033),vec3(.66,.285,.124),nn(vec2(floor(beds)*.59,6.)));
      rock=mix(rock,vec3(.24,.105,.068),.52*(1.-smoothstep(.03,.20,seam)));
      rock=mix(rock,vec3(.76,.455,.255),.33*smoothstep(.61,.91,seam));
      diffuseColor.rgb=rock*(.77+.19*rough+.11*grit+.10*smoothstep(.07,.34,fine));
      `:`
      float ice=smoothstep(123.,157.,-p.z)*(1.-smoothstep(193.,216.,-p.z));
      float up=abs(normalize(terrainNormal).y);
      float breaks=abs(nn(p.xz*.86+vec2(p.y*.32,fold))-.5);
      vec3 slab=mix(vec3(.045,.063,.085),vec3(.23,.28,.32),rough*.72+.28*grit);
      float bedding=abs(sin(p.y*1.5+p.x*.53+1.7*nn(p.xz*.45)));
      float drift=smoothstep(.43,.77,up+(fold-.5)*.36+(rough-.5)*.18-(1.-smoothstep(.025,.16,breaks))*.14);
      slab*=.64+.36*smoothstep(.07,.59,bedding);
      vec3 glacier=mix(slab,vec3(.78,.85,.94)*(.85+.15*rough),drift);
      diffuseColor.rgb=mix(diffuseColor.rgb,glacier,ice*.98);
      float ripple=sin(6.*p.x+2.2*p.z+3.*nn(p.xz*.38));
      float hot=smoothstep(196.,217.,-p.z);
      float fractured=abs(nn(p.xz*2.+vec2(.41*p.y,fold+rough*.43))-.49);
      vec3 basalt=mix(vec3(.032,.023,.026),vec3(.092,.068,.064),.48*rough+.25*grit+.27*smoothstep(.025,.19,fractured));
      diffuseColor.rgb=mix(diffuseColor.rgb,basalt,hot*.94);
      diffuseColor.rgb*=.80+.18*rough+.12*grit+.052*ripple*(1.-smoothstep(54.,79.,-p.z));
      `));
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec2 st=vec2(rockP.x+rockP.z*.37,rockP.y*.85+rockP.z*.26);
      float bump=.09*nn(st*2.4)+.021*nn(st*9.3)+.006*nn(st*29.);
      vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);
      vec3 r0=cross(q1,normal),r1=cross(normal,q0);
      float det=dot(q0,r0);
      normal=normalize(abs(det)*normal-sign(det)*(dFdx(bump)*r0+dFdy(bump)*r1));`);
  };m.customProgramCacheKey=()=>sandstone?'bedded sandstone':'transect ground';return m;
}
function ground(parent){
  const pos=[],idx=[],colors=[],cols=275,rows=626;
  const base=new T.Color(),sandy=new T.Color('#d5a574'),wood=new T.Color('#78633a'),ash=new T.Color('#363138');
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const x=(i/cols-.5)*224,s=-43+j/rows*433,y=relief(x,s),q=fb(x*.13,s*.13);
    pos.push(x,y,-s);base.copy(sandy).lerp(wood,smooth(51,84,s));
    base.lerp(ash,smooth(178,214,s)).multiplyScalar(.65+.63*q);
    if(s>197)base.lerp(new T.Color('#664943'),smooth(.42,.76,q)*.55);
    base.toArray(colors,colors.length);
    if(i<cols&&j<rows){const a=j*(cols+1)+i;idx.push(a,a+1,a+cols+1,a+1,a+cols+2,a+cols+1);}
  }
  const m=mesh(parent,geometry(pos,idx,null,colors),geology());m.receiveShadow=true;m.castShadow=true;
}
function redRocks(parent){
  const p=[],ix=[],rng=random(9952);
  function strip(start,rows,steps){for(let i=0;i<rows;i++)for(let j=0;j<steps;j++){
    const a=start+i*(steps+1)+j;ix.push(a,a+steps+1,a+1,a+steps+1,a+steps+2,a+1);
  }}
  function butte(x,s,rx,rz,h){
    const floor=relief(x,s)-1.8,seed=rng()*44,start=p.length/3,n=62,rings=63;
    for(let i=0;i<=rings;i++)for(let j=0;j<=n;j++){
      const t=i/rings,a=j/n*TAU,xx=Math.cos(a),zz=Math.sin(a);
      const fluting=fb(xx*2.3+seed,zz*2.3),beds=.023*Math.sin(t*79+seed)+.04*Math.sin(t*28+seed*.3+2*fluting);
      const cap=Math.pow(Math.min(1,(1-t)*15),.35);
      const r=cap*((1.02-.44*t+.18*Math.exp(-t*8))+beds+.43*(fluting-.5));
      p.push(x+rx*xx*r+.10*rx*Math.sin(t*2.7),floor+h*t+.23*fluting,-s+rz*zz*r);
    }strip(start,rings,n);
  }
  for(let n=0;n<45;n++){
    const s=-17+rng()*101,side=rng()>.52?1:-1,x=trackX(s)+side*(15+rng()*59);
    butte(x,s,4+rng()*11,3.6+rng()*7,6+rng()*17);
  }
  const s=47,x=trackX(s),start=p.length/3,n=60,steps=100;
  for(let i=0;i<=steps;i++)for(let j=0;j<=n;j++){
    const t=i/steps,a=Math.PI*t,b=j/n*TAU,ca=Math.cos(a),sa=Math.sin(a);
    const cx=x+11.5*ca+1.2*sa,cy=1.2+12.6*sa+.85*Math.sin(2*a);
    const w=(2.7+2.2*Math.abs(ca)**2+.38*Math.cos(3*a))*(.92+.14*noise(i*.072,Math.cos(b)*1.6));
    const y=cy+sa*w*Math.cos(b),striae=.095*Math.sin(y*3.1+.34*ca)+.13*noise(y*.8,1.3*ca);
    const thick=w*(1+striae);
    p.push(cx+ca*thick*Math.cos(b),cy+sa*thick*Math.cos(b),-s+2*ca+thick*1.24*Math.sin(b));
  }strip(start,steps,n);
  butte(x-14,s,6.9,6,8.4);butte(x+15,s-1.6,7.1,8.2,10.7);
  const m=mesh(parent,geometry(p,ix),geology(true));m.castShadow=true;m.receiveShadow=true;
}
function grove(parent){
  const rng=random(710),trunks=[],crowns=[],leaves=[],stones=[],needles=[];
  const palette=['#aa4926','#db8733','#bf6228','#e1ab42','#9d4728','#c8a03c','#697140'];
  for(let i=0;i<5600;i++){
    const s=56+rng()*109,x=trackX(s)+(rng()<.5?-1:1)*(6.7+Math.pow(rng(),1.28)*63);
    const cover=smooth(56,80,s)*(1-smooth(126,160,s));
    if(rng()>cover*(.35+fb(x*.13,s*.13)))continue;
    const y=relief(x,s),h=1.45+4.0*rng(),w=h*(.29+.13*rng()),rot=rng()*TAU,c=palette[i%7];
    trunks.push([x,y+.42*h,-s,h*.030,h*.88,h*.030,rot,'#76604a']);
    for(let j=0;j<4;j++){
      const a=rot+j*2.4,r=j?w*.57:0,xx=x+r*Math.cos(a),z=-s+r*Math.sin(a),yy=y+h+(j?-.23:0)*h;
      crowns.push([xx,yy,z,w*(j?.53:.65),w*(j?.54:.64),w*.60,a,c]);
      if(Math.abs(x-trackX(s))<39)for(let k=0;k<10;k++){
        const turn=k*2.399+a,lat=(k+.45)/10*Math.PI,rad=.64*w*Math.sin(lat);
        leaves.push([xx+Math.cos(turn)*rad,yy+.54*w*Math.cos(lat),z+Math.sin(turn)*rad,
          w*(.88+.3*rng()),w*1.0,w,turn,c,.18*rng(),.24+.94*Math.cos(lat)]);
      }
    }
  }
  const rough=new T.SphereGeometry(1,14,11),v=rough.attributes.position;
  for(let i=0;i<v.count;i++){
    const k=.83+.36*noise(v.getX(i)*9+v.getZ(i)*7,v.getY(i)*12);v.setXYZ(i,v.getX(i)*k,v.getY(i)*k,v.getZ(i)*k);
  }rough.computeVertexNormals();
  const bark=mat(0xffffff);
  batch(parent,new T.CylinderGeometry(.54,1,1,7),bark,trunks);
  const canopies=batch(parent,rough,mottled('leaf'),crowns);canopies.castShadow=true;canopies.receiveShadow=true;
  const [spray,foliage]=leafSpray();batch(parent,spray,foliage,leaves);
  for(let i=0;i<3200;i++){
    const s=-10+rng()*302,x=trackX(s)+(rng()-.5)*123,y=relief(x,s);
    const size=.07+rng()**2*.73;
    const ice=s>141&&s<199,fire=s>=199;
    if(Math.abs(relief(x+.5,s)-relief(x-.5,s))>1.8)continue;
    stones.push([x,y-size*.11,-s,size*1.36,size*(.42+rng()*.48),size,rng()*TAU,
      fire?'#463c3d':ice?(i%3?'#a2aab2':'#565a60'):s<69?'#a97856':'#79765e']);
    if(s>133&&s<169&&Math.abs(x-trackX(s))>7&&i%2===0){
      const h=2+rng()*2.7;for(let k=0;k<4;k++)needles.push([x,y+h*(.28+k*.16),-s,h*(.24-k*.045),h*.60,h*(.24-k*.045),i*.7,k>1?'#667878':'#344946']);
    }
  }
  batch(parent,rough,mottled('stone'),stones);batch(parent,new T.ConeGeometry(1,1,9),bark,needles);
}
function stream(parent,time){
  const p=[],ix=[],uv=[];
  for(let i=0;i<=215;i++)for(let j=0;j<=10;j++){
    const s=54+i*.47,x=trackX(s)+(j/10-.5)*22;
    p.push(x,s,0);uv.push(j/10,s);
    if(i<215&&j<10){const k=i*11+j;ix.push(k,k+1,k+11,k+1,k+12,k+11);}
  }
  const surface=new Reflector(geometry(p,ix,uv),{textureWidth:640,textureHeight:360,multisample:0,clipBias:.002,
    shader:{uniforms:{textureMatrix:{value:null},tDiffuse:{value:null},color:{value:null},time},
    vertexShader:`uniform mat4 textureMatrix;varying vec4 mirror;varying vec2 coord,tex;
      void main(){coord=position.xy;tex=uv;mirror=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:hashNoise+`uniform sampler2D tDiffuse;uniform float time;varying vec4 mirror;varying vec2 coord,tex;
    void main(){vec2 p=coord;float bank=pow(abs(tex.x*2.-1.),1.7);
      float fine=nn(p*vec2(3.8,12.5)+vec2(time*.28,-time*1.6));
      float chop=nn(p*vec2(1.5,5.1)+vec2(0.,-time*1.1));
      vec2 wave=vec2(chop-.5,.6*(fine-.5))*(.009+.008*bank);
      vec3 reflected=texture2D(tDiffuse,clamp(mirror.xy/mirror.w+wave,.003,.997)).rgb;
      vec3 v=normalize(cameraPosition-vec3(p.x,2.08,-p.y));
      float fresnel=pow(1.-max(v.y,0.),2.5);
      vec3 water=mix(vec3(.012,.053,.053),reflected*vec3(.83,.89,.87),.21+.57*fresnel);
      water+=vec3(.32,.25,.12)*smoothstep(.83,.98,.54*chop+.46*fine);
      gl_FragColor=vec4(water,1.);}`}}
  );
  surface.rotation.x=-Math.PI/2;surface.position.y=2.08;
  surface.material.uniforms.time=time;parent.add(surface);
}
function eruption(parent,time){
  const rng=random(991),p=[],uv=[],idx=[];
  const lava=new T.ShaderMaterial({uniforms:{time},side:T.DoubleSide,vertexShader:`varying vec2 tex;varying vec3 wp;
    void main(){tex=uv;wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:hashNoise+`varying vec2 tex;varying vec3 wp;uniform float time;void main(){
      float rock=nn(wp.xz*2.8+vec2(.3*time,0.)),seam=abs(nn(vec2(tex.x*5.5+rock,tex.y*.51-time*.48))-.5);
      float core=1.-pow(abs(tex.x*2.-1.),1.7);
      float islands=smoothstep(.36,.64,nn(wp.xz*1.7+vec2(time*.19,0.))+.36*(1.-core));
      float heat=core*(.15+.32*rock+.49*(1.-smoothstep(.018,.15,seam)))*(1.-.74*islands);
      gl_FragColor=vec4(mix(vec3(.28,.018,.005),vec3(3.7,.84,.075),heat)*(.93+.07*sin(time*3.)),1.);}`});
  function vein(angle,len,width,start=6,offset=0){
    const first=p.length/3;
    for(let i=0;i<=100;i++){
      const f=i/100,r=start+len*f,a=angle+offset+.17*Math.sin(f*6+angle)*f+.07*Math.sin(f*18.5+angle);
      const x=vent.x+Math.cos(a)*r,s=vent.s+Math.sin(a)*r;
      for(let j=0;j<=6;j++){
        const v=(j/3-1)*width*.78*(.2+.8*(1-f))*(.67+.66*noise(r*.58,angle*3));
        const xx=x-v*Math.sin(a),ss=s+v*Math.cos(a);
        p.push(xx,relief(xx,ss)+.23,-ss);uv.push(j/6,r);
        if(i<100&&j<6){const k=first+i*7+j;idx.push(k,k+1,k+7,k+1,k+8,k+7);}
      }
    }
  }
  for(const [a,l,w] of [[-2.65,30,1.05],[-2,25,1.3],[-1.23,28,.94],[-.37,19,.77],[.65,22,.8],[1.63,21,.62],[2.83,23,.91]]){
    vein(a,l,w);vein(a,l*.47,w*.57,6+l*.44,.13);
  }
  mesh(parent,geometry(p,idx,uv),lava);
  const floor=relief(vent.x,vent.s)+5.5;
  const lake=mesh(parent,new T.CircleGeometry(4.6,100),lava);lake.rotation.x=-Math.PI*.5;lake.position.set(vent.x,floor,-vent.s);
  const pos=[],seeds=[],vel=[];
  for(let i=0;i<1900;i++){
    const a=rng()*TAU,r=1.3*Math.sqrt(rng());
    pos.push(vent.x+r*Math.cos(a),floor,-vent.s+r*Math.sin(a));
    seeds.push(rng(),rng());vel.push(rng()*4.4*Math.cos(a),10+rng()*16,rng()*4.4*Math.sin(a));
  }
  const g=new T.BufferGeometry();
  for(const [name,arr,n] of [['position',pos,3],['seed',seeds,2],['velocity',vel,3]])g.setAttribute(name,new T.Float32BufferAttribute(arr,n));
  const fountain=new T.Points(g,new T.ShaderMaterial({uniforms:{time,screen:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec2 seed;attribute vec3 velocity;uniform float time,screen;varying float age;void main(){
      age=fract(seed.x+time*(.43+.15*seed.y));float t=age*2.25;vec3 p=position+velocity*t;p.y-=8.6*t*t;
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(screen*(.042+.14*seed.y)/max(1.,-mv.z),1.,11.);}`,
    fragmentShader:`varying float age;void main(){float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(mix(vec3(4.,1.8,.27),vec3(1.25,.097,.008),age),exp(-r*r*2.)*sin(age*3.14159));}`}));
  parent.add(fountain);fountain.frustumCulled=false;
  const c=document.createElement('canvas');c.width=c.height=144;
  const ctx=c.getContext('2d'),img=ctx.createImageData(144,144);
  for(let j=0;j<144;j++)for(let i=0;i<144;i++){
    const x=i/72-1,y=j/72-1,n=fb(x*4.3+32,y*4.3),a=clamp((1-Math.hypot(x,y))*.9+(n-.52)*1.7);
    const k=(i+j*144)*4,l=135+(n*.7-y*.13)*115;
    img.data[k]=l;img.data[k+1]=l*.94;img.data[k+2]=l*.91;img.data[k+3]=255*smooth(.04,.81,a);
  }
  ctx.putImageData(img,0,0);const map=canvasTexture(c),smoke=[];
  for(let i=0;i<78;i++){
    const obj=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,rotation:rng()*TAU}));
    parent.add(obj);smoke.push({obj,seed:rng(),a:rng()*TAU,size:1.4+rng()*2.2});
  }
  return (t,h)=>{
    fountain.material.uniforms.screen.value=h;
    for(const {obj,seed,a,size} of smoke){
      const u=(seed+t*.19)%1,r=u*(2.3+size);
      obj.position.set(vent.x+u*u*10+Math.cos(a)*r,floor+1.8+u*36,-vent.s+Math.sin(a)*r-u*4.5);
      obj.scale.setScalar(size*(.85+u*3.7));obj.material.opacity=.69*Math.sin(u*Math.PI)**.65;
      obj.material.color.setRGB(2.6,.66,.19).lerp(new T.Color(.22,.21,.24),smooth(.03,.40,u));
    }
  };
}
function weather(parent,time){
  const rng=random(832),p=[],c=[],idx=[],ph=[];
  for(let i=0;i<1900;i++){
    const snow=i>=480,s=snow?129+rng()*81:67+rng()*74,x=trackX(s)+(rng()-.5)*(snow?38:26);
    const y=relief(x,s)+.9+rng()*(snow?14:9),w=snow?.022+rng()*.055:.048+rng()*.073,h=w*(snow?.82:1.8);
    const tint=new T.Color(snow?'#d4e4f0':['#d5a03d','#ae5732','#e4b45a'][i%3]),phase=rng()*TAU;
    const k=p.length/3;
    for(const [u,v] of [[0,-1],[-.68,-.37],[-1,-.08],[-.74,.43],[.10,1],[.68,.26],[.89,-.16],[.57,-.49],[0,.04]]){
      p.push(x+u*w,y+v*h,-s+u*w*.28);tint.clone().multiplyScalar(u<0?.70:u===0?.86:1).toArray(c,c.length);ph.push(phase,snow?1:0);
    }for(let n=0;n<8;n++)idx.push(k+8,k+n,k+(n+1)%8);
  }
  const g=geometry(p,idx,null,c);g.setAttribute('drift',new T.Float32BufferAttribute(ph,2));
  const air=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});air.onBeforeCompile=shader=>{
    shader.uniforms.time=time;shader.vertexShader='uniform float time;attribute vec2 drift;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float t=time*(.8+.14*sin(drift.x))+drift.x;
      transformed.x+=sin(t)*(.81+.51*drift.y);transformed.y+=.82*cos(t*1.37)+.30*sin(t*2.1);
      transformed.z+=cos(t*.83)*.76;`);
  };mesh(parent,g,air);
  const ap=[],au=[],ai=[];
  for(let i=0;i<=210;i++)for(let j=0;j<=9;j++){
    const u=i/210,v=j/9,x=-153+u*300,z=-235-16*Math.sin(u*8)-8*Math.sin(u*25);
    ap.push(x,30+v*29+6*Math.sin(u*9)+4*Math.sin(u*20)+v*6*Math.cos(u*21),z-13*v);
    au.push(u,v);if(i<210&&j<9){const k=i*10+j;ai.push(k,k+1,k+10,k+1,k+11,k+10);}
  }
  const aurora=mesh(parent,geometry(ap,ai,au),new T.ShaderMaterial({uniforms:{time,intensity:{value:0}},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:hashNoise+`varying vec2 tex;uniform float time,intensity;void main(){vec2 p=tex;
      float v=pow(1.-p.y,2.)*smoothstep(.0,.18,p.y),curtain=nn(vec2(p.x*290.+time*.21,p.y*3.))*.58+nn(vec2(p.x*65.-time*.2,p.y*2.))*.42;
      gl_FragColor=vec4(mix(vec3(.10,.71,.51),vec3(.28,.21,.53),p.y),v*curtain*.66*intensity);}`}));
  aurora.renderOrder=-2;
  return s=>{aurora.visible=s>107&&s<209;aurora.material.uniforms.intensity.value=smooth(107,150,s)*(1-smooth(185,209,s));};
}
export function transect(parent){
  const time={value:0};ground(parent);redRocks(parent);grove(parent);bankside(parent);stream(parent,time);const lights=weather(parent,time);
  const plume=eruption(parent,time);
  return (t,h)=>{time.value=t;lights(station(t));plume(t,h);};
}
function bankside(parent){
  const rng=random(50112),p=[],col=[],rocks=[];
  const stoneColors=['#776b49','#86805d','#60644b','#96895f'];
  for(let i=0;i<17200;i++){
    const s=44+rng()*114,x=trackX(s)+(rng()>.5?1:-1)*(3.1+rng()**1.35*18.2),y=relief(x,s);
    if(y<1.94||y>13)continue;
    const moisture=smooth(3.7,2.15,y);
    if(i%29===0){
      const r=.12+rng()**1.4*(.47+moisture*.31);
      rocks.push([x,y-.14,-s,r*1.27,r*.58,r,rng()*TAU,stoneColors[i%4]]);
    }
    const sand=s<67,clr=new T.Color((sand?['#9e915a','#af9456','#94875e']:['#676e40','#8e8949','#929053','#677a4a'])[i%(sand?3:4)]);
    const scale=(.09+.29*rng())*(1+.55*moisture);
    for(let j=0;j<5;j++){
      const a=rng()*TAU,dx=Math.sin(a),dz=Math.cos(a),w=scale*(.035+.057*rng()),l=scale*(.68+.70*rng());
      p.push(x+dz*w,y-.045,-s-dx*w,x-dz*w,y-.045,-s+dx*w,x+l*.35*dx,y+l*.55,-s+l*.35*dz,
        x+dz*w,y-.045,-s-dx*w,x+l*.35*dx,y+l*.55,-s+l*.35*dz,x+l*.77*dx,y+l*.86,-s+l*.77*dz);
      for(const k of [.62,.67,.96,.62,.96,1.16])clr.clone().multiplyScalar(k).toArray(col,col.length);
    }
  }
  mesh(parent,geometry(p,null,null,col),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  batch(parent,new T.SphereGeometry(1,10,8),mottled('stone'),rocks);
}
