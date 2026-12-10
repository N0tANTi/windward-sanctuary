import * as T from 'three';

T.ColorManagement.enabled = false;
export const V = (x,y,z) => new T.Vector3(x,y,z);
export const mix = T.MathUtils.lerp;
export const clamp = T.MathUtils.clamp;
export function ease(a,b,x) {
  const t=clamp((x-a)/(b-a),0,1);
  return t*t*(3-2*t);
}
export function seeded(seed) {
  return () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
}
const colorCache=new Map();
function rgb(hex) {
  if (!colorCache.has(hex)) colorCache.set(hex,new T.Color(hex).toArray());
  return colorCache.get(hex);
}

const fogGLSL=`
vec3 atmosphere(vec3 c,float depth) {
  float haze=1.-exp(-max(depth-18.,0.)*.0029);
  return mix(c,vec3(.96,.796,.65),haze);
}`;
const print = new T.ShaderMaterial({
  side:T.DoubleSide, lights:true, vertexColors:true,
  uniforms:T.UniformsUtils.merge([T.UniformsLib.lights]),
  vertexShader:`
    #include <common>
    #include <shadowmap_pars_vertex>
    varying vec3 pigment,world,face;
    varying float depth;
    void main(){
      vec4 worldPosition=modelMatrix*vec4(position,1.);
      vec4 mvPosition=viewMatrix*worldPosition;
      vec3 transformedNormal=normalMatrix*normal;
      #include <shadowmap_vertex>
      world=worldPosition.xyz; face=mat3(modelMatrix)*normal; pigment=color;
      depth=-mvPosition.z; gl_Position=projectionMatrix*mvPosition;
    }`,
  fragmentShader:`
    #include <common>
    #include <packing>
    #include <shadowmap_pars_fragment>
    uniform bool receiveShadow;
    #include <shadowmask_pars_fragment>
    varying vec3 pigment,world,face;
    varying float depth;
    ${fogGLSL}
    void main(){
      vec3 n=normalize(face)*(gl_FrontFacing?1.:-1.);
      float light=dot(n,normalize(vec3(-.66,.91,.42)));
      float middle=smoothstep(-.38,-.26,light), sun=smoothstep(.12,.23,light);
      vec3 shade=mix(pigment*vec3(.69,.57,.69)+vec3(.025,.009,.046),
                     pigment*vec3(.88,.80,.84),middle);
      vec3 c=mix(shade,pigment,sun);
      float shadow=getShadowMask();
      c=mix(c*vec3(.73,.67,.78)+vec3(.014,.004,.027),c,shadow);
      // Etched dashes cling to the surface. Fade them before they become subpixel.
      float k=dot(world,vec3(4.7,3.1,2.9));
      float aa=fwidth(k);
      float hatch=(1.-smoothstep(.035,.085+aa*.35,abs(fract(k)-.5)))*
                  (1.-smoothstep(.20,.63,aa))*smoothstep(.35,.8,sin(dot(world,vec3(.8,1.4,1.2))));
      c*=1.-.18*hatch*(1.-sun*shadow);
      float grain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5;
      gl_FragColor=vec4(atmosphere(c,depth)+grain*.012,1.);
    }`
});
print.shadowSide=T.DoubleSide;
const pen=new T.ShaderMaterial({
  vertexColors:true, transparent:true, depthWrite:false,
  vertexShader:`varying vec3 ink; varying float depth;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);ink=color;depth=-p.z;
      gl_Position=projectionMatrix*p;gl_Position.z-=.000018*gl_Position.w;}`,
  fragmentShader:`varying vec3 ink; varying float depth; ${fogGLSL}
    void main(){gl_FragColor=vec4(atmosphere(ink,depth),mix(.88,.16,smoothstep(35.,260.,depth)));}`
});

// A plate collects flat-colour facets and ink strokes into two draw calls.
export class Plate {
  constructor() { this.vertices=[]; this.colours=[]; this.lines=[]; this.inks=[]; }
  tri(a,b,c,tint) {
    for(const p of [a,b,c]) {this.vertices.push(p.x,p.y,p.z);this.colours.push(...rgb(tint));}
  }
  quad(a,b,c,d,tint) { this.tri(a,b,c,tint);this.tri(a,c,d,tint); }
  line(a,b,tint='#633e3c') {
    this.lines.push(a.x,a.y,a.z,b.x,b.y,b.z);this.inks.push(...rgb(tint),...rgb(tint));
  }
  stroke(points,tint,closed=false) {
    for(let i=1;i<points.length;i++)this.line(points[i-1],points[i],tint);
    if(closed)this.line(points.at(-1),points[0],tint);
  }
  connect(a,b,tint) {
    for(let i=0;i<a.length;i++){const j=(i+1)%a.length;this.quad(a[i],a[j],b[j],b[i],tint);}
  }
  cap(ring,tint) {
    for(let i=1;i<ring.length-1;i++)this.tri(ring[0],ring[i],ring[i+1],tint);
  }
  beam(a,b,r,tint,sides=6,outline=false) {
    const dir=b.clone().sub(a).normalize();
    const u=dir.clone().cross(Math.abs(dir.y)>.9?V(1,0,0):V(0,1,0)).normalize();
    const v=dir.clone().cross(u);
    const ring=p=>Array.from({length:sides},(_,i)=>p.clone()
      .addScaledVector(u,r*Math.cos(i*2*Math.PI/sides)).addScaledVector(v,r*Math.sin(i*2*Math.PI/sides)));
    const low=ring(a), high=ring(b);
    this.connect(low,high,tint);this.cap(low,tint);this.cap(high,tint);
    if(outline){this.stroke(high,'#674640',true);this.line(low[0],high[0]);}
  }
  build({cast=true,receive=true}={}) {
    const group=new T.Group();
    const geo=(v,c)=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
      g.computeBoundingSphere(); return g;
    };
    if(this.vertices.length){
      const g=geo(this.vertices,this.colours);g.computeVertexNormals();
      const m=new T.Mesh(g,print);m.castShadow=cast;m.receiveShadow=receive;group.add(m);
    }
    if(this.lines.length)group.add(new T.LineSegments(geo(this.lines,this.inks),pen));
    return group;
  }
}
