import * as T from 'three';
import {engraving} from './engraving.js';
import {weather,cloudProjection} from './weather.js';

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
  float haze=1.-exp(-max(depth-20.,0.)*(.00162+.00220*rain));
  vec3 dust=mix(vec3(.79,.59,.50),vec3(.89,.69,.61),smoothstep(160.,650.,depth));
  dust=mix(dust,vec3(.47,.57,.66),cover*.89);
  dust=mix(dust,vec3(.96,.71,.52),clearing*.76);
  return mix(c,dust,haze);
}`;
const print = new T.ShaderMaterial({
  side:T.DoubleSide, lights:true, vertexColors:true,
  uniforms:{...T.UniformsUtils.merge([T.UniformsLib.lights]),...weather},
  vertexShader:`
    #include <common>
    #include <shadowmap_pars_vertex>
    attribute float substrate;
    varying vec3 pigment,local,face,world;
    varying float depth,kind;
    void main(){
      vec4 worldPosition=modelMatrix*vec4(position,1.);
      vec4 mvPosition=viewMatrix*worldPosition;
      vec3 transformedNormal=normalMatrix*normal;
      #include <shadowmap_vertex>
      local=position;world=worldPosition.xyz;kind=substrate;face=mat3(modelMatrix)*normal; pigment=color;
      depth=-mvPosition.z; gl_Position=projectionMatrix*mvPosition;
    }`,
  fragmentShader:`
    #include <common>
    #include <packing>
    #include <shadowmap_pars_fragment>
    uniform bool receiveShadow;
    #include <shadowmask_pars_fragment>
    varying vec3 pigment,local,face,world;
    varying float depth,kind;
    ${cloudProjection}
    ${fogGLSL}
    ${engraving}
    void main(){
      vec3 n=normalize(face)*(gl_FrontFacing?1.:-1.);
      float light=dot(n,normalize(vec3(-.66,.91,.42)));
      float middle=smoothstep(-.38,-.26,light), sun=smoothstep(.12,.23,light);
      vec3 shade=mix(pigment*vec3(.39,.40,.54)+vec3(.060,.042,.093),
                     pigment*vec3(.78,.70,.75),middle);
      vec3 c=mix(shade,pigment*vec3(1.04,1.0,.94),sun);
      float shadow=getShadowMask();
      c=mix(c*vec3(.51,.52,.65)+vec3(.038,.030,.067),c,shadow);
      float cloud=cloudCoverAt(world),shadeAmount=cover*(.17+.83*cloud);
      if(kind<2.5)c=etch(c,local,n,kind,sun*shadow);
      c=mix(c,c*vec3(.52,.665,.82)+vec3(.027,.041,.069),shadeAmount);
      float opening=1.-cloud;
      c+=clearing*(.18+.82*opening)*sun*shadow*(c*.18+vec3(.071,.028,-.065));
      c+=cloudFlash()*vec3(.09,.128,.20)*(.2+.8*max(0.,dot(n,vec3(.62,.63,-.46))));
      float beam=rift>.001?rift*sunRibbon(world):0.;
      if(beam>.001 && kind<2.5){
        float facing=max(0.,dot(n,riftLight));
        float contact=beam*(.18+.82*shadow)*(.22+.78*facing);
        c+=contact*(vec3(.12,.075,.008)+pigment*vec3(.42,.32,.092));
        if(kind<-.5){
          float linen=dot(pigment,vec3(.30,.52,.18));
          c=mix(c,vec3(1.,.94,.69),beam*(.27+.58*linen)*(.55+.45*abs(n.y)));
        }
      }
      if(kind>2.5){
        vec3 ray=reflect(normalize(world-cameraPosition),vec3(0,1,0));
        vec2 reflected=cloudUV(world.xz+ray.xz*(220.-world.y)/max(.09,ray.y));
        float cloudLight=1.-smoothstep(cloudEdge()-.04,cloudEdge()+.06,texture2D(cloudField,reflected).r);
        float ripple=field(world.xz*vec2(.13,.87)+vec2(-.37,.26)*weatherTime);
        float lines=smoothstep(.68,.79,ripple)*(1.-smoothstep(230.,650.,depth));
        vec3 waterSky=mix(vec3(.215,.39,.46),vec3(.44,.65,.68),cloudLight);
        c=mix(c,waterSky,(.12+.62*shadeAmount)*.89);
        float path=smoothstep(.22,.92,dot(normalize(ray.xz+vec2(.0001)),normalize(lightVector.xz)));
        c+=lines*(.10+.17*rain+.43*clearing*path)*(.45+.55*cloudLight)
          *mix(vec3(.32,.43,.45),vec3(.90,.61,.32),clearing);
        vec2 cell=world.xz*.49;
        float seed=hash2(floor(cell)),phase=fract(weatherTime*(1.35+.45*seed)+seed*9.);
        float radius=length(fract(cell)-.5);
        float aa=max(.018,fwidth(radius));
        float ring=(1.-smoothstep(aa,2.*aa,abs(radius-(.05+.35*phase))))*(1.-phase);
        c+=rain*ring*.22*(1.-smoothstep(45.,160.,depth))*vec3(.58,.73,.76);
        if(beam>.001){
          // Ripple crests break up the reflection inside the sunlit water.
          vec2 stretch=vec2(dot(world.xz,vec2(.86,-.51)),dot(world.xz,vec2(.51,.86)));
          float glint=field(stretch*vec2(1.57,.18)+vec2(weatherTime*1.06,-weatherTime*.28));
          float aaGlint=max(.025,fwidth(glint));
          float whitecap=smoothstep(.62-aaGlint,.62+aaGlint,glint);
          float swell=field(world.xz*.092+vec2(.11*weatherTime,0.));
          c=mix(c,vec3(.85,.75,.45),beam*(.12+.47*swell));
          c=mix(c,vec3(1.,.94,.72),beam*whitecap*.94);
        }
      }
      vec3 air=atmosphere(c,depth);
      if(clearing>.001){
        vec3 beamPoint=mix(cameraPosition,world,.63);
        float shaft=(1.-cloudCoverAt(beamPoint))*smoothstep(32.,240.,depth)*clearing;
        vec3 sight=world-cameraPosition;
        air=mix(air,vec3(1.,.79,.53),shaft*.095+.32*sunlitMist(cameraPosition,normalize(sight),length(sight)));
      }
      if(rift>.001){
        vec3 ray=world-cameraPosition;
        air=mix(air,vec3(1.,.89,.64),.77*ribbonMist(cameraPosition,normalize(ray),length(ray)));
      }
      float grain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5;
      gl_FragColor=vec4(air+grain*.004,1.);
    }`
});
print.shadowSide=T.DoubleSide;
const pen=new T.ShaderMaterial({
  vertexColors:true, transparent:true, depthWrite:false,
  uniforms:weather,
  vertexShader:`varying vec3 ink; varying float depth;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);ink=color;depth=-p.z;
      gl_Position=projectionMatrix*p;gl_Position.z-=.000018*gl_Position.w;}`,
  fragmentShader:`uniform float cover,rain,clearing;varying vec3 ink; varying float depth; ${fogGLSL}
    void main(){gl_FragColor=vec4(atmosphere(ink*.78,depth),mix(.96,.35,smoothstep(50.,340.,depth)));}`
});

// A plate collects flat-colour facets and ink strokes into two draw calls.
export class Plate {
  constructor() { this.vertices=[]; this.colours=[]; this.lines=[]; this.inks=[];this.kind=0;this.kinds=[]; }
  tri(a,b,c,tint) {
    for(const p of [a,b,c]) {this.vertices.push(p.x,p.y,p.z);this.colours.push(...rgb(tint));this.kinds.push(this.kind);}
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
      g.setAttribute('substrate',new T.Float32BufferAttribute(this.kinds,1));
      const m=new T.Mesh(g,print);m.castShadow=cast;m.receiveShadow=receive;group.add(m);
    }
    if(this.lines.length)group.add(new T.LineSegments(geo(this.lines,this.inks),pen));
    return group;
  }
}
