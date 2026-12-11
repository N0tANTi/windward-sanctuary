import * as T from 'three';
import {wakePose,railLoad,sea,seed,smooth} from './course.js';
import {clock,noiseGL} from './material.js';

// Small sheets of thrown water grow from the board's rails and collapse into the wake.
export function railSheets(parent){
  const segments=70,rows=7;
  const sheets=[-1,1].map(side=>{
    const pos=new Float32Array(segments*rows*3),uv=[],alphas=new Float32Array(segments*rows),idx=[];
    for(let i=0;i<segments;i++)for(let j=0;j<rows;j++){
      uv.push(i/(segments-1),j/(rows-1));
      if(i+1<segments&&j+1<rows){const a=i*rows+j;idx.push(a,a+1,a+rows,a+1,a+rows+1,a+rows);}
    }
    const g=new T.BufferGeometry();g.setIndex(idx);
    g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('opacity',new T.BufferAttribute(alphas,1));
    const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{uTime:clock},
      vertexShader:`attribute float opacity;varying float A;varying vec2 U;void main(){A=opacity;U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:'uniform float uTime;varying float A;varying vec2 U;'+noiseGL+`
      void main(){vec2 q=vec2(U.x*20.-uTime*3.8,U.y*2.4);float fiber=fb(q*vec2(2.1,1.)+.48*noise2(q*.83));
      float torn=smoothstep(.24,.64,fiber+.27*(1.-U.y)-.27*U.x);float lip=smoothstep(.59,.96,U.y);
      float a=torn*(.10+.54*lip+.20*pow(1.-U.y,3.))*A*(1.-smoothstep(.90,1.,U.y));
      gl_FragColor=vec4(mix(vec3(.43,.85,.97),vec3(1.,1.,.96),lip+.22*(1.-lip)),a);}`});
    const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=3;parent.add(mesh);return {side,g,pos,alphas};
  });
  const sample={};
  return t=>{for(const {side,g,pos,alphas} of sheets){
    for(let i=0;i<segments;i++){
      const f=i/(segments-1),age=f*.82,when=t-age,r=wakePose(when,sample);
      const pulse=r.impact;
      const load=railLoad(r,side);
      const tear=.84+.12*Math.cos(when*22+side)+.08*Math.sin(when*46.4+side);
      for(let j=0;j<rows;j++){
        const u=j/(rows-1),k=i*rows+j,fan=Math.sin(Math.PI*f)**.77;
        const along=-.33-.47*u-age*.78,across=side*(.225+.37*age+u*fan*(.25+.50*load+.35*pulse)*tear);
        const x=r.x+along*r.alongX-across*r.alongZ,z=r.z+along*r.alongZ+across*r.alongX;
        const loft=fan*(.37+.65*pulse)*load*tear*(Math.sin(u*1.73)+.15*u*u);
        pos.set([x,sea(x,z,t)+.046+loft,z],3*k);
        alphas[k]=(1.-smooth(.53,1.,f))*load;
      }
    }
    g.attributes.position.needsUpdate=true;g.attributes.opacity.needsUpdate=true;
  }};
}

// A time-addressable ballistic burst for each dolphin entry and exit.
export function splashBursts(parent,marks){
  const random=seed(557),count=88,groups=[];
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{pixels:{value:720}},
    vertexShader:`attribute float radius,opacity;uniform float pixels;varying float A;void main(){A=opacity;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(pixels*radius/max(.2,-v.z),1.,16.);}`,
    fragmentShader:`varying float A;void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=dot(p,p);gl_FragColor=vec4(.87,.97,1.,A*(1.-smoothstep(.19,1.,r)));}`});
  for(const mark of marks){
    const g=new T.BufferGeometry(),pos=new Float32Array(count*3),alpha=new Float32Array(count),radius=[],drops=[];
    for(let i=0;i<count;i++){
      const angle=random()*2*Math.PI,speed=.6+2.7*random(),dy=.9+4.7*random();
      radius.push(.018+.045*random()**2);
      drops.push({x:Math.cos(angle)*speed*.72+1.1,z:Math.sin(angle)*speed,y:dy,delay:random()*.10,life:.26+dy*.12});
    }
    g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('radius',new T.Float32BufferAttribute(radius,1));g.setAttribute('opacity',new T.BufferAttribute(alpha,1));
    const mesh=new T.Points(g,mat);mesh.frustumCulled=false;mesh.renderOrder=4;parent.add(mesh);groups.push({mesh,mark,drops,pos,alpha});
  }
  return(t,pixels)=>{mat.uniforms.pixels.value=pixels;
    for(const {mesh,mark,drops,pos,alpha} of groups){
      const age=t-mark.time;mesh.visible=age>=0&&age<1.1;if(!mesh.visible)continue;
      const level=sea(mark.x,mark.z,mark.time);
      drops.forEach((d,i)=>{const a=Math.max(0,age-d.delay),x=mark.x+d.x*a,z=mark.z+d.z*a,y=level+.035+d.y*a-5.5*a*a;
        pos.set([x,y,z],3*i);alpha[i]=age>d.delay&&y>sea(x,z,t)?(1-smooth(.52,1.,a/d.life))*.8:0;
      });
      mesh.geometry.attributes.position.needsUpdate=true;mesh.geometry.attributes.opacity.needsUpdate=true;
    }
  };
}
