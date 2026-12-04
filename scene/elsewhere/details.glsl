uniform sampler2D car,etch;
const vec3 coal=vec3(.099,.102,.098),vellum=vec3(.921,.871,.749),
  cobalt=vec3(.078,.193,.555),russet=vec3(.784,.178,.115),
  ochre=vec3(.88,.671,.401),lilac=vec3(.627,.616,.742),
  sky=vec3(.516,.698,.828),teal=vec3(.123,.292,.354);
float ramp(float a,float b,float x){return smooth01((x-a)/(b-a));}
float noise(vec2 p){return tex(p).r;}
float hill(vec2 p){
  float v=noise(p)*.55;
  for(int i=1;i<5;i++){
    p=rot(.44)*p*2.13+21.;
    v+=noise(p)*pow(.5,float(i))*.53;
  }
  return v;
}
bool inside(vec2 p,vec4 r){return p.x>=r.x&&p.y>=r.y&&p.x<=r.z&&p.y<=r.w;}
float border(vec2 p,vec4 r){
  vec2 d=max(r.xy-p,p-r.zw);
  return 1.-ramp(.00035,.0017,abs(max(d.x,d.y)));
}
float ruled(vec2 q,float cell){
  vec2 edge=abs(fract(q/cell+.5)-.5)*cell;
  return 1.-ramp(.00015,.0017,min(edge.x,edge.y));
}
vec3 notelet(vec2 p,vec3 bg,vec3 fg,float size){
  float v=rows(p+vec2(0,.005*beat),size,false);
  return mix(bg,fg,v*(.17+.91*tex(p*74.).g));
}
vec3 plate(vec3 c,vec2 p,vec2 id){
  if(!inside(p,vec4(.001,.001,.999,.999)))return c;
  vec4 a=texture(etch,(id+p)*.5);
  return mix(c,a.rgb,a.a);
}
vec3 tree(vec3 c,vec2 p){
  p+=vec2(.026*sin(beat*.89+p.y*6.)*(1.-p.y),.005*cos(p.x*7.+beat));
  p.x=.82*(p.x-.45)+.45;
  return plate(c,p+stain(p)*.009,vec2(0));
}
vec3 chart(vec2 p){
  vec2 v=p+stain(p)*.003;
  float alt=hill(v*5.8)+.14*v.y;
  vec3 c=mix(vellum,vec3(.719,.787,.653),ramp(.28,.69,alt));
  float line=ramp(.16,0.,abs(fract(alt*39.)-.5));
  c=mix(c,teal,line*.32);
  float river=v.x+.33*v.y+.7*(alt-.53);
  c=mix(c,teal,.5*(1.-ramp(.001,.006,abs(river-.27))));
  return mix(c,coal,ruled(p,.113)*.24);
}
float flight(vec2 q,float time,int n){
  float coverage=0.;
  for(int j=0;j<n;j++){
    float z=float(j),span=.008+.004*cos(9.*z);
    vec2 p=q-vec2(.088*time-.039*z,.023*sin(z*2.7)-.014*time+.008*sin(time+z));
    p=rot(.24*cos(z))*p/span;
    if(abs(p.x)>1.)continue;
    float y=(.44*sin(time*4.3+z*z)-.19)*abs(p.x)-.12*sin(3.141*abs(p.x));
    coverage=max(coverage,1.-ramp(.123,.256,abs(y-p.y)+abs(p.x)*.118));
  }
  return coverage;
}
vec3 tapestry(vec2 p){
  vec2 a=abs(p-vec2(.283,.363));
  float edge=min(.3-a.x,.447-a.y);
  vec2 q=rot(.785)*p*26.;
  vec2 core=fract(q)-.5;
  float r=length(core),phi=atan(core.y,core.x);
  float flower=abs(cos(phi*4.))*.34+.136;
  float line=min(abs(r-flower),abs(.5-max(abs(core.x),abs(core.y))));
  float nested=sin(389.*edge);
  float m=ramp(.068,.012,line);
  if(edge<.104&&nested>.06)m=ramp(.25,.45,nested)*(1.-ramp(.85,1.,nested));
  return mix(coal,ochre,m*(.46+.31*noise(p*384.)));
}
vec3 pom(vec3 c,vec2 p,float t){
  p=rot(.28*sin(t))*p;
  float phi=atan(p.y,p.x),r=length(p)*(1.+.024*cos(6.*phi));
  if(r>.983)return c;
  vec3 n=vec3(p,sqrt(1.-r*r));
  float l=dot(n,vec3(.64,-.48,.51));
  l+=.28*(hill(p*7.)-.46)+.12*(tex(p*vec2(102.,9.)).r-.5);
  c=mix(coal,vec3(.633,.076,.045),ramp(-.42,.66,l));
  c=mix(c,russet*1.17,ramp(.54,.941,l));
  c=mix(c,vellum,.81*ramp(.924,1.014,l));
  vec2 core=(p+vec2(.18,.405))*vec2(1.,1.29)+.06*stain(p*.17);
  float tip=pow(.5+.5*cos(6.*atan(core.y,core.x)),4.);
  float d=length(core)-.171-tip*(.26+core.y*.4);
  if(d<0.)c=mix(coal,ochre,.46*ramp(-.053,.004,d)*step(.05,core.x));
  float r0=length(core+vec2(.05,.085));
  if(r0<.124)c=mix(russet,ochre,ramp(.096,.124,r0)*.73)*(.84+.29*noise(core*49.));
  if(r0<.082)c=mix(coal,ochre,.43*noise(core*114.));
  return c;
}
float blink(float t,float at){
  return ramp(.016,.31,abs(t-at));
}
vec3 gaze(vec2 p,float openness,float shift,vec3 hue){
  p.y+=.083*p.x;
  float arch=max(0.,1.-p.x*p.x);
  float low=.228*arch,high=low-.56*arch*openness;
  float hatch=.5+.5*sin(201.*(p.x+p.y)+noise(p*47.)*3.);
  if(abs(p.x)>1.2)return coal;
  float d=min(p.y-high,low-p.y);
  vec3 lit=mix(vellum,sky,.28),c=coal;
  if(d>0.){
    vec2 v=p-vec2(shift,-.116);
    float r=length(v),a=atan(v.y,v.x);
    c=mix(coal,lit,(.11+.32*hatch)*ramp(.0,.23,d));
    if(r<.386){
      float threads=tex(vec2(a*62.,r*12.)).b;
      float fan=(.56+v.y)*(.31+threads*.84+.16*cos(a*112.+r*17.));
      c=mix(coal,hue,sat(fan*ramp(.397,.341,r)));
      c=mix(c,vellum,ramp(.72,.94,threads)*.53);
      c=mix(c,coal,ramp(.193,.148,r+.012*threads));
      c+=.49*lit*exp(-abs(.362-r)*229.)*hatch;
      c*=.54+.55*ramp(.01,.13,p.y-high);
      if(length(v-vec2(-.077,-.048))<(.032+.006*note)||length(v-vec2(.048,-.081))<.014)c=cream;
    }
  }else{
    bool up=p.y<high;
    float dist=-d;
    float limb=exp(-pow(abs(p.x+.39),2.)*9.);
    float spread=up?.187:.079;
    float light=(.73*limb+.085)*ramp(spread+.052,spread*.47,dist);
    light*=ramp(.035,.057,dist);
    light+=.49*exp(-abs(dist-.024)*133.)+.14*exp(-abs(dist-spread)*95.);
    float strand=p.x*21.1/(1.+dist*(up?1.75:.83))-dist*dist*36.;
    strand+=noise(vec2(strand*.84,2.))*.54;
    float v=h(vec2(floor(strand),up?2.:5.));
    float lash=abs(fract(strand)-.26-.38*v);
    float pick=(1.-ramp(.05,.153,lash))*ramp(.025+pow(v,.82)*.239,.018,dist);
    light=mix(light,up&&limb>.25?.04:.86,pick*.96);
    light+=.33*limb*noise(p*136.)*ramp(.245,.043,dist);
    c=mix(c,lit,sat(light*(.53+.85*hatch)*ramp(1.19,.93,abs(p.x))));
  }
  return c;
}
