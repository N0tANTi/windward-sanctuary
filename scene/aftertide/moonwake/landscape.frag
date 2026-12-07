uniform sampler2D skyPlate,moonMap,trees;
vec4 cloudAt(vec2 p){
  return textureLod(skyPlate,clamp(p/vec2(aspect,1.),vec2(.0002),vec2(.9998)),0.);
}
float lane(float x){return grainAt(vec2(floor(x),31.));}
float threadArc(float x){
  return .61+.21*smoothstep(.78,1.38,x)-.071*cos(7.*x+.42*t)+.035*sin(12.*x-.57*t);
}
vec4 windPlate(vec2 p){
  vec4 c=cloudAt(p);
  float stretch=move(1.1,6.8)*(1.-move(9.1,13.2));
  if(stretch>0.){
    // Locally advect cloud pigment along the bend. Each moving fibre
    // inherits its colour from a different height of the same lit cloud.
    float y=p.y-threadArc(p.x);
    float seed=lane(y*503.);
    float span=.80*stretch*(.49+.51*noise(vec2(y*16.,3.)));
    float head=.66+.07*sin(.7*t)+.092*sin(23.*y);
    float distance=p.x-head;
    float admission=smoothstep(-.16,.16,distance)*(1.-smoothstep(span-.08,span+.04,distance));
    float mask=1.-smoothstep(.021,.146,abs(y));
    vec2 samplePos=vec2(head+.13*seed+distance*(.036+.12*seed),
                        threadArc(head)+y*.93+.065*(seed-.45));
    vec4 dye=cloudAt(samplePos);
    float seam=sin(290.*y+2.*sin(9.*p.x-.4*t));
    vec3 pigment=mix(lake,ochre,.5+.5*seam);
    dye.rgb+=pigment*(.17+.46*seed)*dye.a;
    c=mix(c,dye,mask*admission*stretch);
  }
  return c;
}
float extrusion(){
  float hit=0.;
  for(int i=0;i<4;i++){
    float start=14.+float(i)*4.;
    hit+=.57*recoil(start,2.37,1.24);
  }
  return move(11.35,15.)*(1.-move(27.8,30.))*max(.0,.64+hit+.074*cue.y);
}
vec4 tornCloud(vec2 p,float horizontal,float vertical){
  vec4 c=windPlate(p);
  if(horizontal>.001){
    // Separate broad pieces of the cloud before their narrow edges catch up.
    float shelf=floor(p.y*14.);
    float lag=lane(shelf+41.)*.78;
    float clock=b()-14.-lag;
    float age=mod(max(clock,0.),4.);
    float snap=smoothstep(0.,.64,age)*(1.-smoothstep(1.05,2.87,age));
    float travel=horizontal*snap*step(0.,clock)*(.039+.217*lane(shelf+13.));
    vec2 displaced=p-vec2(travel*sign(lane(shelf+38.)-.5),.018*travel*sin(shelf));
    c=cloudAt(displaced);
    float row=floor(p.y*47.),fibre=floor(p.y*557.);
    float mass=lane(row*.89), small=lane(fibre);
    float mode=step(.41,mass);
    float signX=mix(-1.,1.,step(.47,lane(row+83.)));
float edge=mix(.53,.98,lane(row+54.))+.133*sin(13.*p.y+.38*t);
    float lengthX=horizontal*(.18+.91*mass)*(.77+.23*small);
    float extra=(p.x-edge)*signX;
    float mask=smoothstep(-.008,.008,extra)*(1.-smoothstep(lengthX-.009,lengthX+.003,extra));
    vec2 pull=vec2(edge+signX*extra*(.018+.061*small),p.y);
    pull.y+=.009*(small-.5);
    vec4 strip=cloudAt(pull);
    vec4 copy=cloudAt(p-vec2(signX*lengthX,.0));
    vec4 dragged=mix(strip,copy,.12+.12*small);
    dragged.rgb*=.85+.30*small;
    c=mix(c,dragged,mask*mode);
  }
  if(vertical>.001){
  float stratum=floor(p.x*31.+.37*sin(.63*t)),thread=floor(p.x*719.);
    float fine=lane(thread+91.),area=lane(stratum+15.);
    float cap=.642+.11*cos(4.*p.x+.37*t)+.078*sin(11.*p.x-.21*t)+.043*area;
    float direction=(area>.53?1.:-1.),extra=direction*(p.y-cap);
    float depth=vertical*(.105+.71*fine)*(.74+.39*area);
    float inside=smoothstep(-.005,.005,extra)*(1.-smoothstep(depth-.008,depth+.003,extra));
    vec4 strand=cloudAt(vec2(p.x,cap+direction*extra*(.041+.15*fine)));
    strand.rgb*=.68+.47*fine;
    c=mix(c,strand,inside*smoothstep(.05,.66,max(.83*area,fine*.96))*vertical);
  }
  return c;
}
vec4 lunar(vec2 p,float cutX,float cutY){
  vec2 center=moonCenter();float radius=moonSize();
  float strip=lane(p.y*97.+12.),column=lane(p.x*166.);
  vec2 q=p-center;
  q.x-=cutX*pow(strip,8.)*.46*(strip>.91?-1.:1.);
  q.y+=cutY*pow(column,9.)*(.42+.22*lane(p.x*99.));
  float stripID=lane(floor((p.x-center.x)/.015)+91.);
  float start=40.0+2.35*stripID;
  float fall=smoothstep(start,44.0,b());
  float retract=1.-smoothstep(44.2+stripID*.58,46.7+stripID*1.25,b());
  q.y+=fall*fall*retract*(center.y-horizon()+.014)*smoothstep(.12,.79,stripID);
  vec2 d=q/radius;float rr=dot(d,d);
  if(rr>1.024)return vec4(0);
  float z=sqrt(max(0.,1.-rr));
  float lon=atan(d.x,z)+.067*t-.42;
  float lat=asin(clamp(d.y,-1.,1.));
  float sampleValue=textureLod(moonMap,vec2(.5+lon/(2.*PI),.5-lat/PI),0.).r;
  float rocky=smoothstep(.49,.836,sampleValue+.022*(grainAt(p*811.)-.5));
  float duskInk=pullback();
  vec3 rock=mix(mix(vec3(.34,.386,.382),vec3(.11,.327,.337),duskInk),
                 mix(vec3(1.06,1.,.855),vec3(.49,.84,.857),duskInk),rocky);
  rock*=.86+.16*z-.09*d.x;
  vec3 hot=mix(vec3(.98,.275,.036),vec3(1.,.55,.079),pct(d.y*.58+.53));
  return vec4(mix(hot,rock,lift()),1.-smoothstep(.993,1.008,sqrt(rr)));
}
vec4 ridge(vec2 p,int depth){
  float layer=float(depth);
  float elevation=(.023+.012*layer)+lift()*.222+dusk()*(.090+.047*layer);
  float valley=.47+.61*pow(abs(p.x-.79)*1.13,1.14);
  float autumn=lift()*(1.-dusk());
  valley=mix(valley,.56+.70*smoothstep(.13,1.28,p.x),autumn);
  valley+=.66*dusk()*exp(-p.x*2.39);
  float band=elevation*valley;
  float shoreNoise=fbm(vec2(p.x*6.3+.023*t,layer*9.));
  float floorY=horizon()-.004-.019*layer+(.014+.027*dusk())*(shoreNoise-.53);
  float h=(p.y-floorY)/band;
  if(h<0.||h>1.)return vec4(0);
  vec2 coord=vec2(p.x*(.37+.071*layer)+.063+.067*layer+.118*sin(.14*t+.82*layer),1.-h);
  vec4 forest=texture(trees,coord);
  vec3 c=forest.rgb*(.73+.62*lift());
  c=mix(c,c*vec3(1.14,.78,.52),dusk()*(1.-pullback())*.81);
  c=mix(c,mix(soot,cyan,smoothstep(.17,.84,dot(c,vec3(.6,.3,.1)))*.68),pullback()*.91);
  if(depth==0)c=mix(c,vec3(.13,.205,.203),.27);
  return vec4(c,forest.a);
}
float shoreline(float f){
  return .67-.51*sin(f*PI*1.19)-.12*sin(f*PI*2.01)+.88*f*f*f;
}
vec3 sea(vec2 p){
  float below=horizon()-p.y;
  float perspective=.28/max(.006,below+.015);
  vec2 terrainPos=vec2((p.x-.7)*perspective,perspective);
  float swell=fbm(terrainPos*vec2(4.,8.)-vec2(.16*t,.35*t));
  float chop=fbm(terrainPos*vec2(36.,89.)+vec2(-.59*t,-.74*t));
  float crest=sin(74.*perspective+14.*swell+4.8*chop+t*1.47);
  float detail=smoothstep(.002,.07,below);
  float glint=pct(.45+.26*crest*detail+.68*(swell-.5)+.74*(chop-.46));
  vec3 c=mix(mix(vec3(.003,.13,.159),vec3(.009,.031,.047),dusk()),
             mix(vec3(.032,.42,.437),vec3(.089,.265,.287),dusk()),smoothstep(.17,.74,glint));
  float dx=p.x-moonCenter().x+.088*(swell-.5)*detail;
  float reflected=exp(-dx*dx/(.00064+.073*below*below));
  c+=reflected*(.17+.90*smoothstep(.41,.74,glint))*mix(ochre,paper,lift());
  // A sheet of lunar ink breaks at the surface and sends three rings downstream.
  for(int i=0;i<3;i++){
    float age=(b()-44.-float(i)*2.)*3./7.;
    if(age<=0.||age>3.)continue;
    vec2 plane=vec2((p.x-(1.02+.07*float(i)))*.75,(below-.09-.018*float(i))*2.38);
    float delta=length(plane)-age*.34;
    float ring=exp(-abs(delta+.054*(chop-.49))*86.)*exp(-age*1.97);
    c+=mix(paper,cyan,.37)*ring*(.43+.56*glint);
  }
  float coast=1.-move(8.,13.6);
  if(coast>.001){
    float depth=clamp(below/max(.01,horizon()),0.,1.);
    float f=pow(depth,.76);
    float x=shoreline(f)+(.012+.025*f)*sin(t*1.02+depth*7.);
    float d=(p.x-x)/(.45+f*1.95);
    vec3 sand=mix(soot,vec3(.696,.45,.22),exp(-abs(d+.016)*30.)*(.39+swell));
    vec3 wash=mix(sand,c,smoothstep(-.003,.038,d));
    float edge=d-.018-.013*(chop-.5);
    wash+=mix(ochre,paper,.70)*exp(-abs(edge)*141.)*(.51+.69*chop);
    wash+=paper*.52*exp(-abs(d-.048)*67.)*smoothstep(.01,.74,cos(336.*d+14.*chop+.6*t));
    c=mix(c,wash,coast*smoothstep(.003,.023,below));
  }
  return c;
}
void main(){
  vec2 p=uv*vec2(aspect,1.);
  // A brief perspective lurch follows ink being pulled through the gate.
  p=(p-vec2(.51,.57))*(1.-.082*recoil(12.,2.8,1.5)-.096*recoil(28.,2.4,1.41))+vec2(.51,.57);
  float h=extrusion();
  float v=move(26.8,31.3)*(1.-.81*move(49.,55.6))*(.94+.058*cue.x);
  float k=pct((p.y-horizon())*1.61);
  vec3 sky=mix(vec3(.144,.29,.33),vec3(.004,.031,.047),k);
  sky=mix(sky,soot*.50,lift()*.97);
  sky+=vec3(.25,.099,.022)*exp(-length(p-moonCenter())*9.)*(1.-lift());
  vec4 disc=lunar(p,.67*h,v*(.34+.60*move(40.,44.)*(1.-move(45.,50.))));
  sky=mix(sky,disc.rgb,disc.a);
  vec4 cloud=tornCloud(p,h,v);
  vec3 c=cloud.rgb+sky*(1.-cloud.a);
  if(v>.001){
    // Light from the lunar plate catches in suspended drops above the moon.
    vec2 moon=moonCenter();
    float thin=lane(p.x*617.),clump=noise(vec2(26.*p.x-.13*t,6.));
    float curtain=exp(-abs(p.x-moon.x-.047*sin(t*.54))*(8.+11.*clump));
    float threads=pow(thin,4.)*(.28+.72*clump);
    float reflectedGlow=curtain*threads*smoothstep(moon.y-.026,moon.y+.13,p.y);
    c+=mix(ochre,cyan,pullback())*reflectedGlow*v*(.51+.16*cue.x);
  }
  if(p.y<horizon()){
    c=sea(p);
    if(dusk()>.001){
      float below=horizon()-p.y;
      float w=fbm(vec2(p.x*58.,below*315.-3.*t));
      vec2 samplePos=vec2(p.x+.085*(w-.52),horizon()+below*(1.32+.13*w));
      vec4 down=tornCloud(samplePos,0.,v*.88);
      c+=down.rgb*dusk()*(.063+.27*smoothstep(.46,.70,w));
      vec4 reflection=lunar(samplePos,.05,v);
      c+=reflection.rgb*reflection.a*(.17+.65*smoothstep(.55,.71,w))*dusk();
      vec4 coastRef=ridge(vec2(p.x+.042*(w-.47),horizon()+below*.88),1);
      c=mix(c,mix(soot,coastRef.rgb,.39),coastRef.a*dusk()*(.63-.39*w)*exp(-6.4*below));
    }
  }
  for(int i=0;i<2;i++){vec4 treesAt=ridge(p,i);c=mix(c,treesAt.rgb,treesAt.a);}
  paint=vec4(c,1.);
}
