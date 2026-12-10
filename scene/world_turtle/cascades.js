import * as T from 'three';
import {TAU,fb,geometry,mesh,random,smooth,vec} from './core.js';
import {waterLevel} from './voyage-camera.js';
import {springs,springBed,surfaceHeight} from './voyage-surface.js';

function bed(f,u,lane){
  const {x,s}=springBed(f,u,lane);
  return vec(x,surfaceHeight(x,s),-s);
}
// The basalt surface is sampled both by the mesh and by the water falling
// onto it. The first intersection is the source of the outgoing spray.
function cobble(f,u,v,rx,rz,h,yaw){
  const p=bed(f,u,v),bottom=p.y-.67,c=Math.cos(yaw),s=Math.sin(yaw);
  function top(x,z){
    const dx=x-p.x,dz=z-p.z,a=(c*dx+s*dz)/rx,b=(-s*dx+c*dz)/rz;
    const r=Math.abs(a)**3.1+Math.abs(b)**3.1;
    if(r>=1)return -Infinity;
    const cap=Math.min((1-r)**.48,.85-.19*a+.11*b);
    return bottom+h*cap*(.93+.17*fb(x*1.73,z*1.66));
  }
  return {p,bottom,rx,rz,h,c,s,top};
}

function rockMesh(rocks){
  const pos=[],ids=[],col=[],stone=new T.Color();
  for(const r of rocks){
    const start=pos.length/3,n=52,rings=18;
    for(let i=0;i<=rings+1;i++)for(let j=0;j<=n;j++){
      const a=j*TAU/n,co=Math.cos(a),si=Math.sin(a);
      const radius=.999*Math.min(i,rings)/rings;
      const dx=r.rx*radius*Math.sign(co)*Math.abs(co)**(2/3.1),dz=r.rz*radius*Math.sign(si)*Math.abs(si)**(2/3.1);
      const x=r.p.x+dx*r.c-dz*r.s,z=r.p.z+dx*r.s+dz*r.c;
      const y=i>rings?r.bottom-3:r.top(x,z);
      pos.push(x,y,z);
      const grit=fb(5*x,5*z+y),bed=.5+.5*Math.sin(4.4*y+.87*z+grit*2.1);
      stone.setRGB(.043+.069*grit+.024*bed,.057+.082*grit+.022*bed,.058+.072*grit+.018*bed);
      stone.multiplyScalar(.70+.30*smooth(.0,.48,bed)).toArray(col,col.length);
      if(i<=rings&&j<n){const k=start+i*(n+1)+j;ids.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);}
    }
  }
  return geometry(pos,ids,null,col);
}

const waterNoise=`
float hash2(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);}
`;
export function cascades(parent,time){
  const rng=random(69178),allRocks=[],pos=[],uv=[],aux=[],indices=[],sources=[],velocity=[],dropData=[],pools=[];
  function ribbon(f,at,width,seed,froth){
    const start=pos.length/3,rows=54,cols=8;
    for(let i=0;i<=rows;i++){
      const t=i/rows,p=at(t),r=width(t);
      for(let j=0;j<=cols;j++){
        const side=j/cols*2-1;
        pos.push(p.x+f.side*.13*r*(1-side*side),p.y+.058*r*(1-side*side),p.z+side*r);
        uv.push(side,t);aux.push(seed,froth);
        const k=start+i*(cols+1)+j;
        if(i<rows&&j<cols)indices.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);
      }
    }
  }
  for(const [index,f] of springs.entries()){
    const rocks=[
      cobble(f,.71,-.29,1.45,1.62,3.65,.48),cobble(f,.85,.26,1.38,1.24,2.67,-.36),
      cobble(f,.64,.71,1.12,1.07,2.39,.69),cobble(f,.95,-.82,.82,.62,1.33,.26),
      cobble(f,.97,.71,.77,.72,1.18,-.37),cobble(f,1.08,-.26,.64,.80,1.65,.64)
    ];
    allRocks.push(...rocks);
    function floor(x,z){
      let y=Math.max(waterLevel,surfaceHeight(x,-z));
      for(const rock of rocks)y=Math.max(y,rock.top(x,z));
      return y;
    }
    function splash(hit,energy,count){
      for(let k=0;k<count;k++){
        const a=(rng()-.5)*3.82,launch=(.82+3.52*rng())*energy;
        const v=vec(-f.side*launch*Math.cos(a),(.80+4.8*rng()**.85)*energy,launch*Math.sin(a));
        const x=hit.x+(rng()-.5)*.14,z=hit.z+(rng()-.5)*.30,y=floor(x,z)+.06;
        let life=.06;
        for(;life<1.9;life+=.035){
          if(y+v.y*life-5.9*life*life<=floor(x+v.x*life,z+v.z*life))break;
        }
        sources.push(x,y,z);velocity.push(...v.toArray());
        dropData.push(life,rng(),.011+.063*rng()**2,.4+.60*rng());
      }
    }
    const channels=[[-.76,.14],[-.56,.34],[-.34,.64],[-.11,.095],[.03,.23],[.27,.46],[.48,.12],[.65,.32],[.80,.09]];
    for(const [lane,width] of channels){
      const phase=rng()*TAU,lip=.29+.11*rng(),drift=.07+.075*rng();
      const trace=u=>bed(f,u,lane+.038*Math.sin(phase+u*6.7)+drift*u*u);
      const start=trace(lip);start.y+=.13;
      function fall(u){
        const p=trace(u),d=u-lip;
        p.y=start.y-2.2*d-(17.5+3*index)*d*d;return p;
      }
      let last=lip,hitU=lip+.012;
      for(;hitU<1.45;hitU+=.012){
        const p=fall(hitU);
        if(p.y<=floor(p.x,p.z)+.055)break;
        last=hitU;
      }
      for(let j=0;j<12;j++){
        const u=(last+hitU)*.5,p=fall(u);
        if(p.y>floor(p.x,p.z)+.055)last=u;else hitU=u;
      }
      const hit=fall(hitU),seed=rng()*148;
      ribbon(f,t=>{
        const u=t*hitU;
        if(u>=lip)return fall(u);
        const p=trace(u);p.y+=.13;return p;
      },t=>width*(.64+.42*Math.sin(2.8*t)+.18*t+.07*Math.sin(t*9+phase)),seed,.30);
      splash(hit,.75+.47*width,Math.round(56+230*width));
      // The thicker tongues separate around opposite sides of the impact
      // rock, then leave a patch of bubbles in the receiving pool.
      for(const hand of width>.28?[-1,1]:[lane<0?-1:1]){
        const endU=1.12+.085*rng(),split=.11+.26*width;
        const at=t=>{
          const u=T.MathUtils.lerp(hitU,endU,t);
          const p=trace(u);p.z+=hand*f.width*split*Math.sin(t*2.24);
          p.y=floor(p.x,p.z)+.056+.017*Math.sin(t*6.2);return p;
        };
        let poolT=1;
        for(let i=1;i<=60;i++){
          if(at(i/60).y<=waterLevel+.11){poolT=i/60;break;}
        }
        if(poolT>.05)ribbon(f,t=>at(t*poolT),t=>width*(.20+.60*Math.sin(1.9*t))+.025,seed+hand*.47,.80);
        const pool=at(poolT);pools.push({p:pool,side:f.side,seed});
        splash(pool,.42+.37*width,Math.round(19+55*width));
      }
    }
  }
  const wetStone=new T.MeshStandardMaterial({vertexColors:true,roughness:.64,side:T.DoubleSide});
  wetStone.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 rockPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrockPoint=position;');
    s.fragmentShader='varying vec3 rockPoint;\n'+waterNoise+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 st=vec2(rockPoint.x+.46*rockPoint.z,rockPoint.y+.20*rockPoint.z);
      float coarse=noise2(st*2.),grit=noise2(st*17.+coarse);
      float seam=abs(fract(st.y*3.+.46*coarse)-.5);
      diffuseColor.rgb*=(.78+.31*grit)*(.63+.37*smoothstep(.015,.12,seam));
      diffuseColor.rgb+=vec3(.055,.058,.053)*smoothstep(.86,.98,grit);
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      float chip=.019*noise2(st*3.4+coarse)+.008*noise2(st*8.7)+.021*smoothstep(.025,.13,seam);
      vec3 ex=dFdx(-vViewPosition),ey=dFdy(-vViewPosition),nx=cross(ey,normal),ny=cross(normal,ex);
      float area=dot(ex,nx);normal=normalize(abs(area)*normal-sign(area)*(dFdx(chip)*nx+dFdy(chip)*ny));
    `);
  };
  const stones=mesh(parent,rockMesh(allRocks),wetStone);
  stones.castShadow=true;stones.receiveShadow=true;
  const g=geometry(pos,indices,uv);g.setAttribute('jet',new T.Float32BufferAttribute(aux,2));
  mesh(parent,g,new T.ShaderMaterial({uniforms:{time,...T.UniformsUtils.clone(T.UniformsLib.fog)},fog:true,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`attribute vec2 jet;varying vec2 flow,stream;uniform float time;
    #include <fog_pars_vertex>
    void main(){
      flow=uv;stream=jet;vec3 p=position;
      float flutter=sin(3.14159*uv.y)*(.42+.58*abs(uv.x));
      p.z+=flutter*(.043*sin(uv.y*15.-time*5.+jet.x)+.026*sin(uv.y*31.-time*8.+3.*uv.x));
      vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,fragmentShader:waterNoise+`varying vec2 flow,stream;uniform float time;
    #include <fog_pars_fragment>
    void main(){
      float dist=flow.y,phase=stream.x,travel=dist*11.-time*(4.1+.53*sin(phase));
      float swirl=noise2(vec2(flow.x*2.9+phase,travel*.53));
      float grain=noise2(vec2(flow.x*12.+phase+swirl*1.8,travel*1.65));
      float strands=noise2(vec2(flow.x*35.+phase*7.+swirl*3.,travel*3.1));
      float slug=noise2(vec2(phase+.72*flow.x,travel*.72));
      float froth=smoothstep(.42,.85,.44*grain+.27*strands+.16*swirl+.13*slug+.14*stream.y);
      float margin=abs(flow.x)+.20*(grain-.5)+.12*(swirl-.5);
      float gaps=smoothstep(.10,.58,.42*grain+.34*strands+.24*swirl-.26*smoothstep(.57,1.,abs(flow.x)));
      float alpha=(1.-smoothstep(.73,1.05,margin))*gaps*(.34+.66*froth);
      alpha*=smoothstep(0.,.055,dist)*(1.-smoothstep(.94,1.,dist));
      vec3 color=mix(vec3(.021,.11,.14),vec3(.59,.83,.84),froth);
      color+=vec3(.39,.37,.30)*smoothstep(.70,.91,strands+.12*grain);
      gl_FragColor=vec4(color,alpha);
      #include <fog_fragment>
    }`}));
  const pixelHeight={value:1},particles=new T.BufferGeometry();
  for(const [name,data,n] of [['position',sources,3],['launch',velocity,3],['drop',dropData,4]])
    particles.setAttribute(name,new T.Float32BufferAttribute(data,n));
  const spray=new T.Points(particles,new T.ShaderMaterial({uniforms:{time,pixelHeight},transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 launch;attribute vec4 drop;uniform float time,pixelHeight;varying float alpha,sun;
    void main(){
      float u=fract(time/max(.17,drop.x+.09)+drop.y),age=u*drop.x;
      vec3 p=position+launch*age;p.y-=5.9*age*age;
      vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
      float px=drop.z*.18*pixelHeight/max(.10,-v.z);gl_PointSize=clamp(px,1.,pixelHeight*.009);
      alpha=min(1.,px)*smoothstep(0.,.07,u)*(1.-smoothstep(.75,1.,u))*(1.-smoothstep(7.,16.,-v.z));
      sun=drop.w*(.60+.40*sin(u*3.14));
    }`,fragmentShader:`varying float alpha,sun;void main(){
      float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(.23,.49,.55),vec3(1.75,1.83,1.63),sun),alpha*(1.-smoothstep(.23,1.,r)));
    }`}));
  parent.add(spray);
  const p=[],tex=[],ix=[],phase=[];
  pools.forEach(({p:center,side,seed},i)=>{
    const start=p.length/3;
    for(const [u,v] of [[0,-1],[1,-1],[0,1],[1,1]]){
      p.push(center.x-side*(u-.12)*2.1,waterLevel+.064+i*.00025,center.z+v*.79);
      tex.push(u,v);phase.push(seed);
    }
    ix.push(start,start+1,start+2,start+1,start+3,start+2);
  });
  const foam=geometry(p,ix,tex);foam.setAttribute('phase',new T.Float32BufferAttribute(phase,1));
  mesh(parent,foam,new T.ShaderMaterial({uniforms:{time},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`attribute float phase;varying float seed;varying vec2 st;void main(){st=uv;seed=phase;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:waterNoise+`uniform float time;varying float seed;varying vec2 st;void main(){
      float d=length(vec2((st.x-.12)*1.3,st.y)),foam=noise2(st*11.+vec2(-time*1.6,seed));
      float ring=abs(fract(3.7*d-time*1.22+.28*foam+seed)-.5);
      float a=smoothstep(.42,.80,foam)*(1.-smoothstep(.16,.93,d))*(1.-smoothstep(.024,.17,ring));
      gl_FragColor=vec4(.49,.69,.72,a*.38*smoothstep(0.,.11,st.x));}`}));
  return h=>{pixelHeight.value=h;};
}
