import * as T from 'three';
import {TAU,random,fb,mesh,geometry,canvasTexture,smooth} from './core.js';
import {riverX,waterY,banks,height,radius,craterCenter} from './land.js';

export function cosmos(scene) {
  const canvas=document.createElement('canvas');canvas.width=3072;canvas.height=1536;
  const ctx=canvas.getContext('2d'),rng=random(7165);
  const small=document.createElement('canvas');small.width=1024;small.height=512;
  const s=small.getContext('2d'),pix=s.createImageData(1024,512);
  for(let y=0;y<512;y++)for(let x=0;x<1024;x++){
    const u=x/1024*TAU,v=(y/512-.5)*Math.PI,dx=Math.cos(v)*Math.cos(u),dz=Math.cos(v)*Math.sin(u),dy=Math.sin(v);
    const a=dx*4.1+dz*2.6, b=dy*4.3+dz*.83,warp=fb(a+72,b+63);
    const cloud=fb(a*2+warp*3.5,b*2+warp*2.1),vein=fb(a*4+cloud*4,b*4-warp*4);
    const band=Math.exp(-Math.pow((dy-.22*dx+.26*dz+.18)/.34,2));
    const fine=fb(a*14+vein*4,b*14-cloud*3);
    const n=band*(.1+1.35*cloud)*smooth(.31,.74,vein)*(.47+.93*fine),violet=smooth(.25,.73,warp);
    const i=(y*1024+x)*4;
    pix.data[i]=8+n*(14+violet*40);pix.data[i+1]=15+n*(39-violet*19);
    pix.data[i+2]=29+n*(39+violet*9);pix.data[i+3]=255;
  }
  s.putImageData(pix,0,0);ctx.drawImage(small,0,0,canvas.width,canvas.height);
  const sky=canvasTexture(canvas);sky.mapping=T.EquirectangularReflectionMapping;
  // A background sphere retains the full resolution of the painted stars.
  const dome=mesh(scene,new T.SphereGeometry(700,64,40),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false,depthWrite:false,toneMapped:false}));
  dome.renderOrder=-5;
  const time={value:0},pixels={value:1},sp=[],sizes=[],lum=[];
  for(let i=0;i<75000;i++){
    const a=rng()*TAU,y=rng()*2-1,r=Math.sqrt(1-y*y),v=rng(),az=rng();
    sp.push(530*Math.cos(a)*r,530*y,530*Math.sin(a)*r);
    sizes.push(.60+Math.pow(v,4)*1.86+(v>.998?1.55:0));
    const color=new T.Color(az<.18?'#f2c69f':az>.62?'#a8c4d9':'#ebebdf').multiplyScalar(.34+.60*v);
    lum.push(color.r,color.g,color.b);
  }
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));sg.setAttribute('sz',new T.Float32BufferAttribute(sizes,1));sg.setAttribute('color',new T.Float32BufferAttribute(lum,3));
  const stars=new T.Points(sg,new T.ShaderMaterial({uniforms:{pixels},vertexColors:true,transparent:true,depthWrite:false,
    vertexShader:'attribute float sz;uniform float pixels;varying vec3 col;void main(){col=color;gl_PointSize=max(1.,sz*pixels);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 col;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(col,exp(-2.1*d*d)*smoothstep(1.,.55,d));}'}));
  stars.frustumCulled=false;scene.add(stars);stars.renderOrder=-4;
  const lens=mesh(scene,new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:{time},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec2 v; uniform float time;
      void main(){
        vec2 p=(v-.5)*2.; p=mat2(.995,-.100,.100,.995)*p;
        float r=length(p), a=atan(p.y,p.x), ring=.24;
        float q=length(vec2(p.x,(p.y-.017*cos(p.x*5.5))*6.6));
        float phase=q*84.+1.9*sin(a*3.+q*7.-time*.53)+time*.9;
        float fibres=.68+.18*sin(phase)+.095*sin(phase*1.83+a*11.)+.045*cos(phase*3.25+a*9.);
        float disc=exp(-abs(p.y)*16.)*smoothstep(.96,.4,abs(p.x))*smoothstep(.17,.28,q);
        float line=exp(-abs(q-.42)*4.9)*disc*(.15+.85*fibres)*(.92-.27*p.x);
        float front=smoothstep(.02,-.045,p.y);float core=smoothstep(ring+.003,ring-.01,r);
        line*=1.-core*(1.-front);
        float arc=exp(-abs(r-ring)*58.)*(.65+.35*sin(a))+
          .27*exp(-abs(r-ring-.034)*28.)*(.56+.44*sin(a));
        float haze=.27*exp(-abs(r-ring)*7.);
        float E=(line*2.5+arc*1.6+haze)*smoothstep(1.,.86,length(p));
        float alpha=max(core,clamp(E*2.9,0.,1.));
        vec3 col=mix(vec3(.75,.16,.037),vec3(1.,.69,.31),smoothstep(.08,.68,E));
        col=mix(col,vec3(1.,.94,.71),smoothstep(.8,1.7,E));
        col*=core>.5?clamp(E*1.3,.014,1.):1.;
        gl_FragColor=vec4(col,alpha);
      }`,transparent:true,depthWrite:false,side:T.DoubleSide
  }));
  lens.scale.setScalar(78);lens.position.set(-140,21,-80);lens.renderOrder=-1;
  return (t,cam)=>{dome.position.copy(cam.position);stars.position.copy(cam.position);pixels.value=document.querySelector('canvas').height/700;lens.quaternion.copy(cam.quaternion);time.value=t;};
}
const vertex=`varying vec2 v;varying vec3 w;void main(){v=uv;vec4 world=modelMatrix*vec4(position,1.);w=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`;
const hash=`float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1)),f.x),f.y);}`;
export function water(parent) {
  const time={value:0},p=[],uv=[],idx=[],start=40;
  let end=-40;while(radius(riverX(end),end)<1)end-=.025;
  for(let i=0;i<=256;i++){
    const z=start+(end-start)*i/256;
    for(let j=0;j<11;j++){
      const t=j/10,edge=smooth(-39,end,z),x=riverX(z)+(t*2-1)*(banks(z)+3.1-2.05*edge);
      const lip=-48*Math.sqrt(1-(x/37)**2);
      p.push(x,waterY(z)+.055,z+(lip-end)*edge);uv.push(t,z);
      if(i<256&&j<10){const k=i*11+j;idx.push(k,k+1,k+11,k+1,k+12,k+11);}
    }
  }
  const riverMat=new T.ShaderMaterial({uniforms:{time},side:T.DoubleSide,vertexShader:vertex,fragmentShader:`
    varying vec2 v;varying vec3 w;uniform float time;`+hash+`
    float waterHeight(vec2 p){
      return .42*n(p*vec2(2.8,7.4)+vec2(.2,time*2.))+.30*n(p*vec2(.7,2.)+vec2(time*.18,time))+
        .21*sin(p.y*3.2+sin(p.x*1.7-time*.5)+time*2.1)+.07*sin(8.*p.y+time*3.);
    }
    void main(){vec2 p=w.xz;float a=waterHeight(p);vec3 N=normalize(vec3((a-waterHeight(p+vec2(.055,0)))*1.3,1.,(a-waterHeight(p+vec2(0,.055)))*1.3));
      vec3 V=normalize(cameraPosition-w),L=normalize(vec3(.39,.46,-.79));
      float f=pow(1.-abs(dot(V,N)),3.2);
      float glitter=pow(max(0.,dot(N,normalize(V+L))),72.);
      float edge=pow(abs(v.x*2.-1.),2.);
      float reflection=n(vec2(p.x*1.1+a*.92,p.y*.40+a*.7));
      vec3 col=mix(vec3(.024,.165,.16),vec3(.15,.42,.34),edge+.22*a);
      col=mix(col,mix(vec3(.095,.20,.145),vec3(.48,.64,.68),smoothstep(.25,.69,reflection)),f*.86);col+=vec3(.94,.81,.57)*glitter*.66;
      col+=vec3(.15,.30,.26)*smoothstep(.52,.89,a)*(.24+edge);
      float foam=smoothstep(.52,.75,n(p*vec2(2.,4.)+vec2(.17,time*1.9))*.6+.4*n(p*9.+time*.7));
      float lip=smoothstep(-42.,-45.,v.y);
      col=mix(col,vec3(.67,.84,.79),foam*(.12+edge*.37+lip*.76)+lip*.17);
      gl_FragColor=vec4(col,1.);}`});
  mesh(parent,geometry(p,idx,uv),riverMat);
  const fallsMat=new T.ShaderMaterial({uniforms:{time},side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:vertex,
    fragmentShader:`varying vec2 v;varying vec3 w; uniform float time;`+hash+`
      void main(){
        float stripe=n(vec2(v.x*89.,v.y*2.8-time*.73))*.65+n(vec2(v.x*31.,v.y*5.-time*1.4))*.35;
        float fleck=n(vec2(v.x*59.,v.y*33.-time*13.));
        float edge=smoothstep(0.,.1,v.x)*smoothstep(1.,.9,v.x),tail=smoothstep(1.,.65,v.y);
        float alpha=edge*tail*(.40+.60*smoothstep(.25,.78,stripe+.10*fleck));
        vec3 c=mix(vec3(.16,.49,.53),vec3(.87,.97,.94),stripe*.9+v.y*.3+fleck*.12);
        gl_FragColor=vec4(c,alpha);}`});
  for(const [cx,cz,dx,dz,width,len] of [[riverX(end),end,0,-1,banks(end)+1.05,19],[34,16,.95,.31,2.0,16],[-34,-17,-.93,-.35,1.3,13],[27,32,.73,.69,1.1,13]]){
    const ps=[],us=[],is=[],top=cz===end?waterY(end)+.055:.88;
    for(let i=0;i<=40;i++)for(let j=0;j<=22;j++){
      const t=i/40,u=j/22,d=.05+2.15*Math.sin(t*Math.PI*.59)+1.1*t,across=(2*u-1)*width*(1+.13*t);
      const x=cx+dx*d+dz*across,lip=cz===end?-48*Math.sqrt(1-(x/37)**2):cz;
      ps.push(x,top-len*Math.pow(t,1.60)-.18*t*Math.sin(u*44),lip+dz*d-dx*across);
      us.push(u,t);
      if(i<40&&j<22){const k=i*23+j;is.push(k,k+1,k+23,k+1,k+24,k+23);}
    }
    mesh(parent,geometry(ps,is,us),fallsMat);
  }
  return t=>{time.value=t;};
}
export function caldera(parent) {
  const rng=random(122),p=[],c=[];
  const [cx,cz]=craterCenter;
  for(let j=0;j<11;j++) {
    const dir=j*TAU/11,extent=4+rng()*6.5;
    for(let k=0;k<32;k++){
      const point=t=>{
        const a=dir+.13*Math.sin(t*9+j)+.065*Math.sin(t*24+j),r=1+t*extent;
        const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
        return [x,height(x,z)+.24,z];
      };
      const a=point(k/32),b=point((k+1)/32),w=.075+.13*(1-k/32),dx=Math.sin(dir)*w,dz=-Math.cos(dir)*w;
      p.push(a[0]-dx,a[1],a[2]-dz,a[0]+dx,a[1],a[2]+dz,b[0]-dx,b[1],b[2]-dz,
             b[0]-dx,b[1],b[2]-dz,a[0]+dx,a[1],a[2]+dz,b[0]+dx,b[1],b[2]+dz);
      for(let m=0;m<6;m++)new T.Color(k%6===0?'#ffd882':'#fa762c').toArray(c,c.length);
    }
  }
  mesh(parent,geometry(p,null,null,c),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  const crater=mesh(parent,new T.CircleGeometry(1.42,32),new T.MeshBasicMaterial({color:0xffba58}));
  crater.position.set(cx,height(cx,cz)+1.45,cz);crater.rotation.x=-Math.PI/2;
}
