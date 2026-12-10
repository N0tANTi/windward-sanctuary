import * as T from 'three';
import {sunlight,shadowGL} from './sun.js';
import {waterPass} from './optics.js';
import {seaGL} from './course.js';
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
float air=1.-exp(-.0038*max(0.,depth-10.));
float fogHeight=3.3+1.8*noise2(w.xz*.044);
float bank=exp(-max(0.,w.y-1.)/fogHeight)*(1.-exp(-.040*max(0.,depth-12.)));
return mix(mix(c,vec3(1.,.875,.712),air),vec3(.694,.863,.92),bank*.91);}
`;
export function surface(kind='stone',deform=''){
  return new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:{uTime:clock,waterPass,...sunlight},
    vertexShader:`uniform float uTime;varying vec3 W,N,C,L;varying float D;
    void main(){vec3 p=position,n=normal;`+deform+`
    vec4 w=modelMatrix*vec4(p,1.);W=w.xyz;L=p;N=normalize(mat3(modelMatrix)*n);C=color;
    vec4 v=viewMatrix*w;D=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec3 W,N,C,L;varying float D;uniform float uTime,waterPass;`+noiseGL+shadowGL+seaGL+`
    void main(){float wet=W.y-heightAt(W.xz,uTime);
    if((waterPass>0.5&&wet<-.12)||(waterPass<-.5&&wet>.14))discard;
    vec3 n=normalize(N);float key=dot(n,keyDir);
    float shadow=solidShadow(W+n*.045);
    float sun=smoothstep(-.42,.65,key)*(1.-.88*shadow);vec3 base=C;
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
    float flake=fb(uv*2.3)+.33*noise2(uv*13.);
    base+=vec3(.075,.047,.02)*smoothstep(.70,.91,flake);
    base=mix(base,vec3(.23,.37,.32),.36*(1.-smoothstep(.3,2.3,W.y+1.2*patina)));
    base*=mix(.73,1.,smoothstep(-.3,1.0,wet+.25*chalk));
    `:kind==='cliff'?`
    vec2 strataUv=vec2(W.x*.47+W.z*.70,W.y);
    float ledge=fb(strataUv*vec2(.16,.59));
    float strata=sin(W.y*2.8+.14*W.x+.3*W.z+ledge*11.);
    float ribs=fb(strataUv*vec2(.86,.087));
    base*=.65+.40*ribs+.17*ledge+.14*smoothstep(.65,.96,strata);
    float fault=fb(strataUv*vec2(1.92,.49)+vec2(.18*W.y,.7*ledge));
    float fracture=(1.-smoothstep(.014,.063,abs(fault-.51)))*smoothstep(.40,.66,ribs);
    base*=1.-.24*fracture;
    base+=vec3(.14,.086,.027)*smoothstep(.64,.77,fb(strataUv*3.+fault));
    base=mix(base,vec3(.74,.41,.19),.36*smoothstep(22.,42.,W.y)*ribs);
    `:kind==='bed'||kind==='reef'?`
    vec2 gravelUV=W.xz*3.+vec2(W.y*.83,-W.y*.74);
    float pigment=fb(gravelUV)+.24*noise2(gravelUV*9.2);
    base*=.72+.46*pigment;
    base+=vec3(.095,.06,.039)*smoothstep(.73,.87,pigment);
    `:kind==='landmark'?`
    base*=vec3(.83,.70,.59)*(.86+.18*fb(W.xy*.83+W.z*.22));
    `:'')+`
    vec3 col=base*mix(vec3(.52,.54,.63),vec3(1.26,1.085,.86),sun);
    col+=base*vec3(.23,.125,.035)*(1.-shadow*.69)*max(0.,n.z)*smoothstep(1.,9.,W.y);
    col+=vec3(.014,.064,.105)*(1.-smoothstep(0.,7.,W.y))*(1.-max(0.,n.y));
    vec2 ca=W.xz*.76+W.y*vec2(.30,.28)+uTime*vec2(.16,-.11);
    float web=sin(ca.x*3.2+1.9*sin(ca.y*2.2))+sin(ca.y*3.7+.9*sin(ca.x*2.8));
    col+=vec3(.13,.23,.24)*exp(-6.8*abs(web))*(1.-smoothstep(-.4,3.2,wet))*(1.-.80*shadow);
    float rim=pow(1.-abs(dot(n,normalize(cameraPosition-W))),3.);
    col+=vec3(.22,.16,.084)*rim*(.12+.88*(1.-shadow)*smoothstep(-.46,.69,key));
    `+(kind==='skin'?`
    vec3 H=normalize(keyDir+normalize(cameraPosition-W));
    col+=vec3(.78,.91,1.)*(.55*pow(max(0.,dot(n,H)),43.)+.14*pow(max(0.,dot(n,H)),9.))*(1.-shadow);
    col+=vec3(.045,.11,.16)*rim;
    `:kind==='leaf'?`
    float transmit=pow(max(0.,dot(normalize(W-cameraPosition),keyDir)),2.);
    col+=vec3(.24,.34,.062)*(.22+.78*transmit)*(1.-shadow*.68);
    `:'')+`
    if(waterPass<-.5){gl_FragColor=vec4(col,1.);return;}
    vec3 result=mist(col,W,D);
    float volume=0.;
    for(int j=0;j<5;j++){
      float f=(float(j)+.5)/5.;vec3 q=mix(cameraPosition,W,f);
      volume+=sunSeen(q)*exp(-max(q.y,0.)*.15);
    }
    float shaft=(1.-exp(-.015*max(0.,D-9.)))*volume*.2;
    result=mix(result,vec3(1.,.916,.717),shaft*.39);
    gl_FragColor=vec4(result,`+((kind==='skin'||kind==='rider')?'waterPass>.5?.19:1.':'1.')+`);}`});
}
