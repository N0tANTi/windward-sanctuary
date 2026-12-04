export const quad = `
varying vec2 screen;
void main(){screen=uv;gl_Position=vec4(position.xy,0.,1.);}
`
export const water = `
uniform vec3 eye,forward,right,up;
uniform float lens,aspect,focus,macro;
uniform sampler2D colorTex,zTex;
varying vec2 screen;
float dist(vec2 p){return .04/(1.-texture2D(zTex,p).x*.999);}
vec3 sky(vec3 d){
 vec3 hue=mix(mix(vec3(1.,.866,.71),vec3(1.,.762,.626),dusk),vec3(.88,.966,1),day);
 return mix(hue,vec3(.28,.51,.73),smoothstep(.03,.78,d.y));
}
void main(){
 vec2 uv=screen;
 vec3 ray=forward+lens*((uv.x-.5)*aspect*right+(uv.y-.5)*up);
 float d=dist(uv);
 vec3 at=eye+ray*d;
 vec3 c=texture2D(colorTex,uv).rgb;
 if(d>39.)c=sky(normalize(ray));
 else if(at.y<.835&&ray.y<-.005&&line<1.){
   float travel=(.836-eye.y)/ray.y;
   vec3 where=eye+ray*travel,dir=normalize(ray);
   vec2 p=where.xz;
   vec2 grad=swell(p)*.31+.015*(texture2D(noiseMap,(p*22.+t)/256.).gb-.5);
   grad+=.012*vec2(sin(24.*p.y+9.*p.x+t*3.),sin(38.*p.x-6.*p.y+t*2.));
   vec3 norm=normalize(vec3(grad.x,1.,grad.y));
   float depth=min(1.6,d-travel);
   vec2 ofs=vec2(dot(right.xz,grad)/aspect,dot(up.xz,grad))*depth*.175/(lens*d);
   vec2 u=uv+ofs;
   if(dist(u)<travel)u=uv;
   vec3 under=texture2D(colorTex,u).rgb;
   under*=exp(-depth*vec3(.126,.071,.011));
   under+=depth*vec3(.003,.022,.045);
   vec3 reflected=reflect(dir,norm);
   vec3 env=sky(reflected);
   float fres=.01+.94*pow(1.-abs(dot(dir,norm)),3.5);
   if(dir.y>-.56){
     float horizon=-1.;
     for(int i=1;i<=21;i++){
      vec3 q=where+reflected*float(i)*(.054+float(i)*.011);
      if(q.y>2.35)break;
      horizon=max(horizon,bed(q.xz).x-q.y);
      if(horizon>.38)break;
     }
     env=mix(env,vec3(.06,.104,.19)+(.15+.21*day)*fb(14.*(p+reflected.xz*2.))*warm(),
       .91*smoothstep(-.23,.44,horizon));
   }
   vec3 solar=normalize(mix(vec3(.515,.316,-.87),vec3(.84,.27,-.48),day));
   float spark=pow(max(dot(reflected,solar),0.),3200.);
   float deep=exp(-dot(pow(abs(at.xz-vec2(-.64,-.58)),vec2(2)),vec2(.54,1.9)))*(1.-smoothstep(.19,.48,at.y));
   #ifdef CREEK
   under+=depth*vec3(.0,.034,-.004);
   #elif defined(PEARL)
   under+=depth*vec3(.005,.059,.046);
   #else
   under=mix(under,vec3(.017,.072,.136),.58*deep);
   #endif
   vec3 wet=mix(under,env,fres)+spark*warm()*(1.-day*.55);
   float bankGlow=band(.835-at.y,.012,.135);
   float chink=smoothstep(.70,.96,n(where.xz*18.));
   wet+=bankGlow*pow(n(where.xz*146.),9.)*(.44+chink*7.1)*warm()*low;
   wet+=low*pow(max(0.,dot(reflected,normalize(vec3(.98,.20,-.37)))),1240.)*warm()*.41;
   float meniscus=(1.-smoothstep(.0,.03,d-travel));
   wet*=1.-.25*meniscus;
   wet+=meniscus*env*(.019+low*.47*chink);
   c=mix(wet,c,line);
 }
 float fog=smoothstep(3.,14.,d);
 if(d<39.){
  c+=day*vec3(.008,.037,.067)*(1.+.52*fog);
  c*=mix(vec3(1),vec3(1.02,.951,.91),dusk);
  c+=vec3(.003,-.009,.032)*dusk;
 }
 float blur=max(0.,abs(d-focus)-.34*macro-.5*low)/max(1.,d);
 float radius=min(16.,blur*(4.+29.*macro+9.*low))*(1.-line);
 gl_FragColor=vec4(c,radius/20.);
}`
export const finish = `
uniform sampler2D imageTex,caption;
uniform vec2 size;
varying vec2 screen;
void main(){
 vec4 origin=texture2D(imageTex,screen);
 float rad=origin.a*20.;
 vec2 stepSize=vec2(size.y/size.x,1.)/900.;
 vec3 c=origin.rgb;
 // Let the defocused foreground spill over its silhouette.
 float fg=max(max(texture2D(imageTex,screen+stepSize*vec2(0,-6)).a,texture2D(imageTex,screen+stepSize*vec2(0,6)).a),
 max(texture2D(imageTex,screen+stepSize*vec2(-6,0)).a,texture2D(imageTex,screen+stepSize*vec2(6,0)).a));
 rad=max(rad,smoothstep( .26,.7,fg)*8.);
 if(rad>.72){
  float sum=1.;
  int ct=rad>3.?32:9;
  vec2 u=vec2(1.,0.);
  for(int j=1;j<=32;j++){
    if(j>ct)break;
    u=mat2(-.7374,.6755,-.6755,-.7374)*u;
    vec4 b=texture2D(imageTex,screen+stepSize*rad*u*sqrt(float(j)/float(ct)));
    float w=(.62+dot(b.rgb,b.rgb)) * mix(smoothstep(.0,.64*origin.a+.001,b.a+.024),1.,smoothstep(.28,.67,origin.a)*.62);
    sum+=w;c+=b.rgb*w;
  }
  c/=sum;
 }
 c=mix(c,max(vec3(.005,.029,.079),c*vec3(.998,.989,.970)+vec3(-.017,-.008,.011)),1.-line);
 vec2 q=screen-.5;
 c*=1.-.625*dot(q,q);
 c=clamp((c-.032)*1.11+.015,0.,1.);
 c+=.017*(n(gl_FragCoord.xy+floor(t*30.)*2.)-.5);
 vec2 titleUV=vec2(screen.x/stepSize.x/360.,1.-(1.-screen.y)/stepSize.y/74.);
 if(titleUV.x<1.&&titleUV.y>0.){
  vec4 label=texture2D(caption,titleUV);
  c=mix(c,label.rgb,label.a);
 }
 gl_FragColor=vec4(c,1.);
}`
