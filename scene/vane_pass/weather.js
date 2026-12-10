import * as T from 'three';

const ramp=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
export const rainAt=t=>ramp(t,15,19.8)*(1-ramp(t,23.3,29.3));
export const coverAt=t=>.12+.86*ramp(t,4.6,17.8)-.63*ramp(t,24,35.2);
export const clearingAt=t=>ramp(t,24.6,37.2);
export const weather={
  weatherTime:{value:0},cover:{value:0},rain:{value:0},clearing:{value:0},cloudField:{value:null}
};
export function setWeather(t){
  weather.weatherTime.value=t;weather.cover.value=coverAt(t);
  weather.rain.value=rainAt(t);weather.clearing.value=clearingAt(t);
}

// The sky and the terrain sample the same drifting field at cloud-deck height.
export const cloudProjection=`
  uniform sampler2D cloudField;
  uniform float weatherTime,cover,rain,clearing;
  const vec3 lightVector=vec3(-.550,.758,.350);
  vec2 cloudUV(vec2 p){return (p-vec2(7.0,2.5)*weatherTime)*vec2(.00092,.00112)+vec2(.31,.26);}
  float cloudEdge(){return .71-.29*cover;}
  vec2 toDeck(vec3 p){return p.xz+lightVector.xz*(220.-p.y)/lightVector.y;}
  float sunSlits(vec2 p){
    vec2 q=p-vec2(-102.,-342.)-vec2(2.8,1.0)*(weatherTime-33.);
    float across=dot(q,vec2(.537,.844)),along=dot(q,vec2(-.844,.537));
    float first=1.-smoothstep(4.,20.,abs(across+.08*along));
    float second=1.-smoothstep(7.,28.,abs(across-49.+.04*along));
    return max(first,second*.75)*(1.-smoothstep(90.,260.,abs(along)));
  }
  float cloudCoverAt(vec3 world){
    vec2 deck=toDeck(world);
    return smoothstep(cloudEdge()-.055,cloudEdge()+.095,texture2D(cloudField,cloudUV(deck)).r)
      *(1.-clearing*sunSlits(deck));
  }
  float sunlitMist(vec3 eye,vec3 dir,float reach){
    float lengthInAir=min(reach,350.);
    float gaps=sunSlits(toDeck(eye+dir*lengthInAir*.25))*.25+
      sunSlits(toDeck(eye+dir*lengthInAir*.57))*.48+sunSlits(toDeck(eye+dir*lengthInAir*.84))*.27;
    return gaps*clearing*smoothstep(12.,220.,reach)*(.44+.56*max(0.,dot(dir,lightVector)));
  }`;

function periodicNoise(cells,seed){
  const grid=new Float32Array(cells*cells);
  for(let i=0;i<grid.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;grid[i]=seed/4294967296;
  }
  return (u,v)=>{
    const x=(u-Math.floor(u))*cells,y=(v-Math.floor(v))*cells,ix=Math.floor(x),iy=Math.floor(y);
    const next=(ix+1)%cells,j=iy*cells,k=(iy+1)%cells*cells;
    let a=x-ix,b=y-iy;a=a*a*(3-2*a);b=b*b*(3-2*b);
    return (1-b)*(grid[j+ix]*(1-a)+grid[j+next]*a)+b*(grid[k+ix]*(1-a)+grid[k+next]*a);
  };
}
function cloudTexture(){
  const [broad,roll,warp,small,fibre]=[4,9,7,22,54].map((n,i)=>periodicNoise(n,72913+i*15821));
  const size=512,bytes=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,uu=u+.071*(warp(u,v)-.5),vv=v+.047*(roll(u,v)-.5);
    const a=broad(uu,vv),b=roll(uu,vv),c=small(uu,vv),d=fibre(uu,vv);
    const i=4*(y*size+x);
    bytes[i]=255*(.48*a+.32*b+.15*c+.05*d);bytes[i+1]=255*b;
    bytes[i+2]=255*(.67*c+.33*d);bytes[i+3]=255;
  }
  const tex=new T.DataTexture(bytes,size,size,T.RGBAFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
}

export function rainField(){
  weather.cloudField.value=cloudTexture();
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));
  geo.setIndex([0,1,2,2,1,3]);
  const count=1150,seeds=new Float32Array(count*4);
  let random=51319;
  for(let i=0;i<seeds.length;i++){random=(Math.imul(random,1664525)+1013904223)>>>0;seeds[i]=random/4294967296;}
  geo.setAttribute('drop',new T.InstancedBufferAttribute(seeds,4));geo.instanceCount=count;
  const mat=new T.ShaderMaterial({uniforms:weather,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`attribute vec4 drop;uniform float weatherTime,rain;varying float opacity,along;
    void main(){
      vec3 box=vec3(75.,50.,75.),vel=vec3(8.+drop.w*4.,-34.-drop.w*7.,2.8);
      vec3 offset=mod(drop.xyz*box+vel*weatherTime-cameraPosition+.5*box,box)-.5*box;
      vec3 p=cameraPosition+offset;
      vec4 eye=viewMatrix*vec4(p,1.);vec3 axis=mat3(viewMatrix)*normalize(vel);
      vec2 edge=normalize(vec2(-axis.y,axis.x)+vec2(.0001));
      float depth=-eye.z;
      eye.xyz+=axis*(position.y-.5)*(.58+.70*drop.w);
      eye.xy+=edge*position.x*max(.009,depth*.00054);
      gl_Position=projectionMatrix*eye;along=position.y;
      vec3 bounds=abs(offset)/(.5*box);
      opacity=rain*(.26+.40*drop.w)*smoothstep(1.1,4.2,depth)*(1.-smoothstep(20.,47.,depth))
        *(1.-smoothstep(.80,1.,max(bounds.x,max(bounds.y,bounds.z))))*smoothstep(-21.4,-20.4,p.y);
    }`,
    fragmentShader:`varying float opacity,along;void main(){
      gl_FragColor=vec4(.71,.86,.91,opacity*mix(.17,1.,along));
    }`});
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=3;return mesh;
}
