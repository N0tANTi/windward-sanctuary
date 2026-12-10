import * as T from 'three';
import {sunlight,shadowGL} from './sun.js';
export const clock={value:0};
export const rgb=hex=>new T.Color().setHex(hex,T.LinearSRGBColorSpace);
export const noiseGL=`
float hash(vec2 p){return fract(sin(mod(dot(p,vec2(127.1,311.7)),56.73))*43758.5453);}
float noise2(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
float fb(vec2 p){return .55*noise2(p)+.27*noise2(p*2.03+18.)+.13*noise2(p*4.17-7.)+.05*noise2(p*8.31);}
float shadeWater(vec2 p){
float aisle=smoothstep(68.,80.,p.x)*(1.-smoothstep(123.,132.,p.x));
float band=smoothstep(-3.,1.,sin(.32*p.x-.22*p.y)*3.+.42*p.y);
return max(aisle*(.30+.70*band),.23*smoothstep(9.,28.,-p.y));}
vec3 mist(vec3 c,vec3 w,float depth){
float air=1.-exp(-.0084*depth);
float spray=exp(-max(0.,w.y)*.28)*(1.-exp(-.021*depth));
return mix(mix(c,vec3(.97,.841,.657),air*.90),vec3(.60,.891,.731),spray*.69);}
`;
export function surface(kind='stone',deform=''){
  return new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:{uTime:clock,...sunlight},
    vertexShader:`uniform float uTime;varying vec3 W,N,C,L;varying float D;
    void main(){vec3 p=position,n=normal;`+deform+`
    vec4 w=modelMatrix*vec4(p,1.);W=w.xyz;L=p;N=normalize(mat3(modelMatrix)*n);C=color;
    vec4 v=viewMatrix*w;D=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec3 W,N,C,L;varying float D;uniform float uTime;`+noiseGL+shadowGL+`
    void main(){vec3 n=normalize(N);float key=dot(n,normalize(vec3(.63,.88,-.45)));
    float shadow=solidShadow(W+n*.045);
    float sun=smoothstep(-.58,.64,key)*(1.-.81*shadow);vec3 base=C;
    `+(kind==='stone'?`
    float patina=fb(W.xz*.26+vec2(W.y*.23,-W.y*.17));
    float chalk=fb(W.xz*1.82+vec2(W.y,-W.y*.65));
    base*=.84+.22*patina+.10*chalk;
    vec2 uv=vec2(abs(n.z)>.60?W.x:W.z,W.y);
    float row=floor(uv.y/1.13);vec2 brick=fract(vec2(uv.x/3.1+row*.5,uv.y/1.13));
    vec2 edge=min(brick,1.-brick);float seam=1.-smoothstep(.003,.024,min(edge.x*2.8,edge.y));
    base*=1.-.19*seam*smoothstep(.44,.76,patina+noise2(uv*.42)*.34)*(1.-abs(n.y));
    float runoff=fb(vec2(uv.x*1.4,uv.y*.14)+13.)*.88+chalk*.17;
    base*=1.-.15*smoothstep(.55,.76,runoff)*(1.-abs(n.y));
    base=mix(base,vec3(.37,.54,.38),.24*(1.-smoothstep(.3,2.3,W.y+.5*patina)));
    `:'')+`
    vec3 col=base*mix(vec3(.51,.56,.59),vec3(1.14,1.045,.91),sun);
    col+=vec3(.10,.055,.012)*(1.-shadow)*max(0.,n.z)*smoothstep(2.,12.,W.y);
    col+=vec3(.038,.058,.048)*max(0.,-n.y);
    float rim=pow(1.-abs(dot(n,normalize(cameraPosition-W))),3.);
    col+=vec3(.10,.087,.047)*rim*(.35+.65*sun);
    gl_FragColor=vec4(mist(col,W,D),1.);}`});
}
