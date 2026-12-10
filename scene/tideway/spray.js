import * as T from 'three';
import {ride,sea,seed,smooth} from './course.js';
import {clock,noiseGL} from './material.js';
import {railSheets} from './breakers.js';
const {sin,cos,PI}=Math;
function wakeStrip(scene,lane){
  const count=132,v=new Float32Array(count*6),uv=new Float32Array(count*4),alpha=new Float32Array(count*2),idx=[];
  for(let i=0;i<count;i++){
    uv.set([0,i/(count-1),1,i/(count-1)],4*i);
    if(i+1<count){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
  }
  const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.BufferAttribute(v,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('alpha',new T.BufferAttribute(alpha,1));
  const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{uTime:clock,lane:{value:lane}},
    vertexShader:`attribute float alpha;varying float A;varying vec2 U;void main(){A=alpha;U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float A;varying vec2 U;uniform float uTime,lane;`+noiseGL+`
    void main(){float age=U.y,edge=1.-abs(2.*U.x-1.);
    vec2 drift=vec2(U.x*(4.+age*8.)+age*2.+lane*7.2,age*106.-uTime*8.+lane*13.);
    float f=fb(drift+vec2(.74*sin(drift.y*.53),0.));
    float lace=noise2(drift*2.8+25.)+.42*noise2(drift*5.9-11.);
    float foam=smoothstep(.35,.64,f+.27*edge-age*.22+.13*(lace-.6));
    float broken=smoothstep(.14,.69,lace+.29*edge-.18*age);
    float a=lane==0.?smoothstep(.0,.88,edge)*(.97-.63*age):foam*broken*smoothstep(0.,.32,edge)*(.98-.25*age);
    vec3 c=lane==0.?mix(vec3(.13,.86,1.),vec3(.96,1.,1.),pow(edge,1.65)):mix(vec3(.72,.90,.99),vec3(1.,.994,.95),f);
    gl_FragColor=vec4(c,a*A);}`});
  const m=new T.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=2;scene.add(m);
  return t=>{
    for(let i=0;i<count;i++){
      const f=i/(count-1),age=f*(lane===0?1.45:1.96),when=t-age,r=ride(when);
      const choppy=.83+.16*sin(when*9.4+lane*1.6)+.10*cos(when*14.2+lane);
      const center=lane*(.12+age*(.43+.13*sin(when*4.4+lane))),width=lane===0?.083+age*.060:(.075+age*.80)*choppy;
      for(let j=0;j<2;j++){
        const x=r.x-1.07-age*.12,z=r.z+center+(j-.5)*2*width+.035*sin(age*6.+t);
        v.set([x,sea(x,z,t)+.052+(.013*(1-Math.abs(lane))),z],(i*2+j)*3);
        alpha[i*2+j]=(1-smooth(.54,1,f))*(1-smooth(.03,.28,r.h));
      }
    }
    g.attributes.position.needsUpdate=true;g.attributes.alpha.needsUpdate=true;
  };
}
function glow(scene){
  const g=new T.PlaneGeometry(1,1),m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 U;void main(){U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 U;void main(){float r=length((U-.5)*2.);float outer=exp(-4.5*r*r);gl_FragColor=vec4(mix(vec3(.05,.96,.96),vec3(.92,1.,.99),exp(-21.*r*r)),outer*(1.-smoothstep(.15,1.,r))*.87);}`});
  const mesh=new T.Mesh(g,m);mesh.renderOrder=4;scene.add(mesh);
  const shadow=new T.Mesh(new T.CircleGeometry(1,48),new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 U;void main(){U=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 U;void main(){gl_FragColor=vec4(.013,.164,.184,.43*(1.-smoothstep(.36,1.,length(U))));}`}));
  scene.add(shadow);shadow.renderOrder=1;
  return(t,cam)=>{const r=ride(t),x=r.x-1.07,z=r.z;mesh.position.set(x,r.y+.19-r.pitch,z);
    mesh.quaternion.copy(cam.quaternion);mesh.scale.setScalar(1.23+.065*sin(t*23));mesh.visible=r.h<.36;
    shadow.position.set(r.x+.22,sea(r.x+.22,r.z,t)+.052,r.z);
    shadow.rotation.set(-PI/2+.12*cos(t),-.014,r.pitch,'ZYX');shadow.scale.set(1.27+.09*r.h,.54+.06*r.h,1);};
}
export function spray(scene){
  const wakes=[-1,1,0].map(l=>wakeStrip(scene,l)),light=glow(scene),sheets=railSheets(scene);
  const rng=seed(88),count=540,pos=new Float32Array(count*3),size=new Float32Array(count),opacity=new Float32Array(count);
  const specks=Array.from({length:count},()=>({phase:rng(),life:.26+.98*rng(),lane:rng()<.5?-1:1,height:rng(),offset:rng(),radius:.015+rng()**2*.065}));
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('size',new T.BufferAttribute(size,1));g.setAttribute('opacity',new T.BufferAttribute(opacity,1));
  const p=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{pixels:{value:720}},
    vertexShader:`attribute float size,opacity;varying float A;uniform float pixels;void main(){A=opacity;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(size*pixels/max(.25,-v.z),1.,20.);}`,
    fragmentShader:`varying float A;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.92,1.,.938,A*(1.-smoothstep(.52,1.,r)));}`}));
  p.frustumCulled=false;p.renderOrder=3;scene.add(p);
  return(t,cam,pixels)=>{
    wakes.forEach(update=>update(t));sheets(t);light(t,cam);p.material.uniforms.pixels.value=pixels;
    for(let i=0;i<count;i++){
      const s=specks[i],u=(t/s.life+s.phase)%1,age=u*s.life,emit=t-age,r=ride(emit);
      const hit=Math.max(Math.exp(-((emit-2.63)**2)/.012),Math.exp(-((emit-6.16)**2)/.018));
      const z=r.z+s.lane*(.11+s.offset*.23+age*(.32+1.38*s.height+hit*1.4)),x=r.x-.79-age*(.8+1.1*s.offset);
      const air=4*u*(1-u)*(.055+.47*s.height*s.height+hit*.83);
      pos.set([x,sea(x,z,t)+.054+air,z],i*3);size[i]=s.radius*(1+.32*hit);
      opacity[i]=(1-u*u)*(.45+s.height*.55)*(1-smooth(.05,.31,r.h));
    }
    for(const a of Object.values(g.attributes))a.needsUpdate=true;
  };
}
