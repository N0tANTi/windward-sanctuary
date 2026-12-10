import * as T from 'three';
import {TAU,random,smooth,geometry,mesh,vec} from './core.js';
import {macaw,vapor} from './flight.js';
import {station,trackX,riverWidth,shore,waterLevel} from './voyage-camera.js';
import {surfaceHeight as relief,springs,springBed} from './voyage-surface.js';

function cascades(parent,time){
  const p=[],uv=[],ix=[],spray=[],seeds=[],rng=random(84671);
  for(const spring of springs){
    const start=p.length/3,along=76,across=32;
    for(let i=0;i<=along;i++)for(let j=0;j<=across;j++){
      const u=i/along,v=j/across*2-1;
      const {x,s}=springBed(spring,u,v*(.45+.43*u));
      p.push(x,Math.max(waterLevel+.045,relief(x,s)+.19),-s);uv.push(v,u);
      const k=start+i*(across+1)+j;
      if(i<along&&j<across)ix.push(k,k+1,k+across+1,k+1,k+across+2,k+across+1);
    }
    for(let j=0;j<1500;j++){
      const {x,s}=springBed(spring,.86+.13*rng(),(rng()-.5)*1.55);
      spray.push(x,waterLevel+.055,-s);seeds.push(rng(),rng(),rng(),spring.side);
    }
  }
  mesh(parent,geometry(p,ix,uv),new T.ShaderMaterial({uniforms:{time,...T.UniformsUtils.clone(T.UniformsLib.fog)},fog:true,
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 flow;
    #include <fog_pars_vertex>
    void main(){flow=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
    fragmentShader:`varying vec2 flow;uniform float time;
    #include <fog_pars_fragment>
    float hash(vec2 p){return fract(sin(dot(p,vec2(45.81,19.73)))*3448.33);}
    float noise(vec2 p){vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
      return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);}
    void main(){float v=flow.y;
      float offset=.065*noise(vec2(flow.x*8.,v*7.-time*.67))+.025*sin(v*12.+flow.x*13.);
      float lanes=noise(vec2((flow.x+offset)*21.,v*7.-time*3.7));
      float fine=noise(vec2((flow.x+offset)*83.,v*26.-time*9.));
      float rivulet=noise(vec2(flow.x*6.+1.4*sin(v*2.3),15.));
      float crest=smoothstep(.27,.61,v)*(1.-smoothstep(.77,.97,v));
      float foam=smoothstep(.37,.79,.62*lanes+.38*fine+.10*crest);
      float sides=1.-smoothstep(.66,.99,abs(flow.x)+.25*(lanes-.5));
      float ends=smoothstep(.0,.10,v)*(1.-smoothstep(.81,1.,v+.06*(lanes-.5)));
      float broken=smoothstep(.15,.65,rivulet+.21*lanes);
      vec3 col=mix(vec3(.021,.109,.114),vec3(.57,.79,.78),foam);
      col+=vec3(.39,.36,.29)*smoothstep(.70,.90,fine+.08*lanes);
      gl_FragColor=vec4(col,ends*sides*broken*(.28+.64*foam));
      #include <fog_fragment>
    }`}));
  const drops=new T.BufferGeometry();
  drops.setAttribute('position',new T.Float32BufferAttribute(spray,3));
  drops.setAttribute('seed',new T.Float32BufferAttribute(seeds,4));
  const frameHeight={value:1};
  const points=new T.Points(drops,new T.ShaderMaterial({uniforms:{time,frameHeight},transparent:true,depthWrite:false,
    vertexShader:`uniform float time,frameHeight;attribute vec4 seed;varying float alpha,glint;
    void main(){
      float u=fract(time*(.82+.67*seed.y)+seed.x),h=(.19+2.2*seed.y*seed.y)*4.*u*(1.-u);
      vec3 q=position+vec3(-seed.w*u*(.72+3.1*seed.y),h,u*(seed.z-.5)*2.4);
      vec4 mv=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;
      float diameter=(.011+.044*seed.z)*.18*frameHeight/max(.10,-mv.z);
      gl_PointSize=clamp(diameter,1.,frameHeight*.009);
      alpha=min(1.,diameter)*smoothstep(0.,.13,u)*(1.-smoothstep(.77,1.,u))*(1.-smoothstep(5.,14.,-mv.z));
      glint=smoothstep(.35,.98,seed.y)*(.60+.40*cos(u*3.));
    }`,fragmentShader:`varying float alpha,glint;
    void main(){float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(mix(vec3(.31,.57,.60),vec3(1.47,1.52,1.36),glint),
        (1.-smoothstep(.20,1.,r))*alpha*.82);}`}));
  parent.add(points);return h=>{frameHeight.value=h;};
}

function waterfall(parent,time){
  const p=[],uv=[],ix=[],n=75,m=35;
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const u=i/n,v=j/m,x=trackX(318)+(u-.5)*2*riverWidth(318);
    p.push(x,waterLevel-.016-29*v**1.65,-shore(x)-2.7*Math.sin(v*1.5));
    uv.push(u,v);if(i<n&&j<m){const k=i*(m+1)+j;ix.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1);}
  }
  mesh(parent,geometry(p,ix,uv),new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 tex;uniform float time;float hash(vec2 p){return fract(sin(dot(p,vec2(41.7,19.3)))*43758.54);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){vec2 t=tex;float n=.63*noise(vec2(t.x*180.,t.y*6.-time*1.4))+.37*noise(vec2(t.x*68.,t.y*16.-time*3.));
      float a=smoothstep(.0,.07,t.x)*(1.-smoothstep(.93,1.,t.x))*(1.-smoothstep(.53,1.,t.y));
      gl_FragColor=vec4(mix(vec3(.045,.28,.29),vec3(.87,.97,.95),smoothstep(.28,.71,n)),a*(.35+.62*n));}`
  }));
}
export function riverLife(parent,time){
  waterfall(parent,time);const updateSpray=cascades(parent,time);
  const rng=random(1652),birds=[],wisps=[],cloudMaps=[vapor(21),vapor(43)];
  for(let i=0;i<15;i++){
    const [bird,wings]=macaw();parent.add(bird);
    const lead=2.7+(i/15)**.76*14.8,lane=(i%2?1:-1)*(.7+rng()*2.7);
    bird.scale.setScalar(.64+.31*rng());birds.push({bird,wings,lead,lane,phase:rng()*TAU});
  }
  function haze(x,y,s,w,h,opacity,color,mode){
    const mat=new T.SpriteMaterial({map:cloudMaps[wisps.length%2],color,opacity,transparent:true,depthWrite:false,rotation:rng()*.22-.11});
    const sprite=new T.Sprite(mat);parent.add(sprite);sprite.scale.set(w,h,1);wisps.push({sprite,x,y,s,phase:rng()*TAU,mode});
  }
  for(let i=0;i<110;i++){
    const s=-96+408*rng(),side=rng()<.5?-1:1,x=trackX(s)+side*(10+31*rng()),y=relief(x,s);
    const snow=s>121&&s<204,w=6+rng()*(snow?12:9);
    haze(x,y+.7+rng()*2.5,s,w,w*(snow?.22:.27),snow?.28:.16,snow?'#d2e0e8':'#b7c6bc',0);
  }
  // Distinct cloud banks sit across the *far* shoulder, with open sight lines
  // to the caldera. The near spindrift moves against these slower silhouettes.
  for(const [cx,cs,cy] of [[-43,174,28],[31,193,30],[-27,218,29],[48,243,35],[-52,268,22]]){
    for(let j=0;j<10;j++){
      const x=cx+(rng()-.5)*23,s=cs+(rng()-.5)*10,w=10+10*rng();
      haze(x,cy+(rng()-.5)*4,s,w,w*(.32+.16*rng()),.32+.18*rng(),'#e7e7e2',0);
    }
  }
  for(let i=0;i<35;i++){
    const s=292+31*rng(),x=trackX(s)+(rng()-.5)*65;
    haze(x,3.2+rng()*5,s,11+rng()*10,2.8+rng()*3,.24,'#d1dfdb',0);
  }
  for(let i=0;i<23;i++){const x=trackX(318)+(rng()-.5)*28;haze(x,-2-rng()*13,shore(x)+2,3+rng()*3,2.2+rng()*3,.26,'#cae1df',1);}
  const destination=vec(0,0,0);
  function position(t,lane,lead,phase,out){
    const flight=station(t)+lead,coastal=smooth(246,295,flight),away=smooth(8,82,flight)*(1-coastal);
    // The flock climbs away over the sandstone, then follows the outflow. At
    // the coast the birds clear the lip and continue across the character.
    const lift=smooth(306,367,flight);
    const s=flight+lift*(lead*1.2+9),x=trackX(Math.min(s,317))+lane*(1+away*1.6+lift*.75)+away*(21+lead*.56)+Math.sin(t*.76+phase)*.43-lift*(9+lead*.37);
    const y=5.0+lead*.067+Math.sin(t*1.16+phase)*.28+away*(19+.46*lead)
      +smooth(185,228,s)*(1-smooth(231,273,s))*39+(1-smooth(-68,-12,s))*1.8+lift*(20+.53*lead);
    return out.set(x,y,-s);
  }
  return (t,h)=>{
    updateSpray(h);
    for(const {bird,wings,lead,lane,phase} of birds){
      position(t,lane,lead,phase,bird.position);position(t+.025,lane,lead,phase,destination);
      destination.sub(bird.position);
      bird.rotation.order='YXZ';bird.rotation.y=Math.atan2(-destination.x,-destination.z);
      bird.rotation.x=Math.atan2(destination.y,Math.hypot(destination.x,destination.z));
      bird.rotation.z=Math.sin(t*1.7+phase)*.18;
      for(const [wing,side] of wings)wing.rotation.z=side*(.16+.57*Math.sin(t*8.7+phase));
    }
    for(const {sprite,x,y,s,phase,mode} of wisps){
      sprite.position.set(x+Math.sin(t*.28+phase)*(mode?.45:1.1),y+.21*Math.sin(t*.43+phase),-s);
    }
  };
}
