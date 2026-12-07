uniform sampler2D skyPlate;
vec4 cloudAt(vec2 p){return texture(skyPlate,clamp(p/vec2(1.5,1.),vec2(.001),vec2(.999)));}
vec3 bezier(float f,vec3 a,vec3 b,vec3 c,vec3 d){
  float m=1.-f;
  return m*m*(m*a+3.*f*b)+f*f*(3.*m*c+f*d);
}
float wave(float yAbove,float x){
  float distance=.25/max(.012,yAbove+.010);
  vec2 s=vec2(x-.76,1.)*distance;
  float swell=terrain(s*vec2(4.7,6.9)-vec2(.11*t,.27*t));
  float chop=terrain(s*vec2(22.,51.)-vec2(.48*t,.76*t));
  float riffle=cell(s*vec2(98.,164.)-vec2(t*.82,t*.43));
  float face=sin(48.*distance+1.42*t+11.*swell+4.3*chop+3.8*s.x);
  float wavelet=sin(103.*distance-t*1.1+10.*chop-2.*s.x);
  float detail=ease(.006,.09,yAbove);
  return .58*swell+.19*chop+detail*(.185*face+.107*wavelet+.152*(riffle-.49));
}
vec3 water(vec2 p,float ground,vec3 under){
  float below=ground-p.y,fade=ease(-.003,.005,below);
  if(fade==0.)return under;
  float height=clamp(below/.49,0.,1.);
  float waves=wave(below,p.x);
  float lit=clamp(.58+.85*waves,0.,1.);
  vec3 c=mix(vec3(.018,.106,.149),vec3(.053,.385,.422),lit*(.53+.4*height));
  float dusk=night();
  c=mix(c,vec3(.01,.05,.063)+vec3(.026,.19,.23)*max(0.,waves),dusk);
  float path=p.x-luminary().x-.026*sin(41.*below+t*.42);
  float reflection=exp(-path*path/(.00065+.092*height*height));
  float ridge=ease(.35,.69,waves);
  c+=reflection*ridge*mix(vec3(.99,.495,.117),vec3(.68,.86,.83),phase())*(.3+.73*height);
  c+=.16*vec3(.43,.79,.84)*ease(.48,.64,waves)*ease(.025,.12,below);
  return mix(under,c,fade);
}
vec3 coastPoint(float f,float lift){
  vec3 farPoint=mix(vec3(.64,horiz()-.002,.0014),vec3(.485,.551,.001),lift);
  vec3 second=mix(vec3(.39,horiz()-.083,.002),vec3(1.09,.408,.015),lift);
  vec3 third=mix(vec3(-.72,.322,.022),vec3(.84,.827,.036),lift);
  vec3 nearPoint=mix(vec3(1.36,-.08,.040),vec3(1.68,.776,.018),lift);
  vec3 v=bezier(f,farPoint,second,third,nearPoint);
  v.y+=sin(f*15.+t*.47)*(.003+.021*lift)*sin(PI*f);
  v.y+=.09*lift*sin(2.8*PI*f+.2)*sin(PI*f);
  return v;
}
vec3 beach(vec3 c,vec2 p){
  float lo=0.,hi=1.;
  for(int i=0;i<9;i++){
    float m=(lo+hi)*.5;
    if(coastPoint(m,0.).y>p.y)lo=m;else hi=m;
  }
  vec3 coast=coastPoint(.5*(lo+hi),0.);
  float distance=(p.x-coast.x);
  float below=horiz()-p.y;
  if(below<.003)return c;
  float factor=ease(.002,.035,below)*(1.-ease(2.65,7.9,t));
  float grainy=terrain(p*vec2(36.,119.)+vec2(0.,t*.16));
  float curl=distance/max(.05,.14+5.6*lo*lo);
  float high=.007*sin(t*1.28+p.y*24.)+.004*(grainy-.5);
  vec3 sand=mix(vec3(.009,.018,.024),vec3(.234,.138,.086),exp(-abs(curl+.034)*22.)*grainy);
  sand+=vec3(.47,.314,.15)*exp(-abs(curl-high+.014)*48.)*(.33+grainy);
  vec3 wash=mix(sand,c,ease(-.013,.025,curl-high));
  wash+=vec3(.94,.755,.47)*exp(-abs(curl-high-.010)*133.)*(.56+.51*grainy);
  float lace=sin(291.*curl+11.*grainy+t*.64);
  wash+=vec3(.59,.67,.53)*ease(.39,1.,lace)*exp(-abs(curl-high-.027)*60.)*grainy;
  return mix(c,wash,factor);
}
vec3 filament(vec2 p){
  float lift=ease(2.25,7.4,t), hold=1.-ease(8.4,10.84,t);
  if(hold<.001)return vec3(0.);
  vec3 a=coastPoint(0.,lift);
  float closest=2.,along=0.,side=0.,width=.004;
  for(int i=1;i<=43;i++){
    float f=float(i)/43.;
    vec3 b=coastPoint(f,lift);
    vec2 segment=b.xy-a.xy;
    float k=clamp(dot(p-a.xy,segment)/dot(segment,segment),0.,1.);
    vec2 d=p-mix(a.xy,b.xy,k);
    float dist=length(d);
    if(dist<closest){
      closest=dist;along=(float(i)-1.+k)/43.;
      side=dist*sign(segment.x*d.y-segment.y*d.x);
      width=mix(a.z,b.z,k);
    }
    a=b;
  }
  float widthHere=width*(.64+2.55*lift)*(.85+.15*cos(7.*along-1.3*t));
  float v=side/widthHere;
  if(abs(v)>1.06)return vec3(0.);
  float phaseLine=v*8.4+.69*sin(11.*along-.52*t)+.12*sin(24.*along+.4*t);
  float stroke=pow(.5+.5*cos(phaseLine*6.283),5.);
  stroke*=exp(-abs(v)*.55)*(1.-ease(.71,1.06,abs(v)));
  vec3 dye=mix(vec3(.096,.58,.558),vec3(.99,.38,.081),.5+.5*sin(phaseLine*1.83+along*3.));
  dye=mix(vec3(.965,.78,.465),dye,lift);
  return dye*(stroke+.094*exp(-1.8*abs(v)))*(.62+.41*lift)*hold*(.71+.29*cell(p*127.));
}
vec4 stretchCloud(vec2 p){
  vec4 normal=cloudAt(p);
  float spread=ease(6.65,9.,t)*(1.-ease(10.7,13.,t));
  float rain=ease(10.75,13.5,t)*(1.-.68*ease(15.,17.9,t));
  // Select short rows from the illuminated cloud face and advance their ends.
  float line=floor(p.y*490.), bank=floor(p.y*39.);
  float random=n2(vec2(line,17.)),group=n2(vec2(bank,34.));
  float side=group>.51?1.:-1.;
  float origin=mix(.83,1.15,group)+.068*sin(9.*p.y)+.07*random;
  float beyond=(p.x-origin)*side;
  float width=spread*(.038+.58*group)*(.52+.48*random);
  float pull=ease(-.001,.012,beyond)*(1.-ease(width-.018,width+.004,beyond));
  float selectRow=ease(.31,.58,max(random*.78,group*.74+random*.26));
  if(pull*spread*selectRow>.001){
    vec4 strip=cloudAt(vec2(origin+side*beyond*.032,p.y));
    float attack=t-9.;
    if(attack>=0.)strip.rgb+=strip.a*vec3(.27,.21,.126)*exp(-5.1*attack)*ease(.68,.94,random);
    normal=mix(normal,strip,pull*selectRow*spread);
  }
  // Each column keeps a sample of cloud from directly over it, like rain.
  float column=floor(p.x*670.);
  float r=n2(vec2(column,215.));
  float cap=.638+.22*sin(p.x*3.8+.17*t)+.074*cell(vec2(p.x*21.,4.))+.018*r;
  float low=cap-rain*(.105+.51*r)*(.59+.61*cell(vec2(p.x*17.5,2.)));
  float streak=ease(low-.004,low+.018,p.y)*(1.-ease(cap-.012,cap+.005,p.y));
  if(streak*rain>.001){
    vec4 src=cloudAt(vec2(p.x,cap+(p.y-cap)*.083));
    float teeth=ease(.10,.59,r)*(.51+.49*ease(.1,.81,n2(vec2(floor(column*.22),120.))));
    normal=mix(normal,src*(.7+.3*r),rain*teeth*streak);
  }
  return normal;
}
float landscape(vec2 p,int layer){
  float i=float(layer);
  float ridge=.017+.096*terrain(vec2(p.x*(2.3+i*1.9)+i*18.+.015*t,8.7+i));
  ridge*=.49+ease(.46,1.47,p.x)*1.53;
  ridge+=night()*.18*exp(-3.1*p.x)*(.56+terrain(vec2(p.x*9.+i,2.8)));
  ridge+=.0048*cell(vec2(p.x*(270.+i*80.),4.));
  return horiz()+ridge-.043*i-.035;
}
vec3 headland(vec3 c,vec2 p){
  for(int j=0;j<2;j++){
    float ridge=landscape(p,j);
    float foot=horiz()-.008-.024*float(j);
    float mask=ease(-.0013,.0013,ridge-p.y)*ease(foot-.002,foot+.003,p.y);
    float f=terrain(p*vec2(125.,216.)+float(j)*4.);
    vec3 trees=mix(vec3(.015,.037,.039),vec3(.124,.208,.154),f*f);
    float sunward=ease(.62,.76,f+.13*terrain(p*43.));
    trees=mix(trees,mix(vec3(.44,.191,.064),vec3(.159,.278,.232),night()),sunward*.8);
    trees*=j==0?1.:.72;
    c=mix(c,trees,mask);
  }
  return c;
}
void main(){
  vec2 p=uv*vec2(1.5,1.);
  float dusk=night(), swell=phase();
  float altitude=clamp((p.y-horiz())*1.62,0.,1.);
  vec3 sky=mix(vec3(.143,.341,.407),vec3(.014,.060,.087),altitude);
  sky=mix(sky,vec3(.008,.021,.033)+vec3(.018,.047,.069)*(1.-altitude),swell*.92);
  vec2 relative=p-luminary();
  float radius=discRadius(), dist=length(relative);
  sky+=vec3(.34,.132,.026)*exp(-dist*13.)*(1.-swell);
  vec2 disc=relative/radius;
  float relief=terrain(disc*3.61)+.17*terrain(disc*12.-3.);
  vec3 moon=mix(vec3(.557,.644,.653),vec3(1.,.923,.744),ease(.37,.70,relief));
  moon*=1.-.14*dot(disc,vec2(.55,-.32));
  vec3 sun=mix(vec3(1.02,.316,.061),moon,swell);
  sky=mix(sky,sun,1.-ease(radius-.0008,radius+.001,dist));
  vec3 lines=filament(p);
  sky+=lines*ease(.1,.7,swell);
  vec4 cloud=stretchCloud(p);
  vec3 skyWithCloud=sky*(1.-cloud.a)+cloud.rgb;
  skyWithCloud+=lines*(.82-.53*cloud.a)*swell;
  vec3 c=water(p,horiz(),skyWithCloud);
  c=beach(c,p);
  c=headland(c,p);
  c+=lines*(1.-ease(.18,.87,swell));
  // Final threads dissolve into reflected, broken lines below the horizon.
  float dy=horiz()-p.y;
  if(dusk>.01&&dy>0.){
    vec2 reflectAt=vec2(p.x+.008*sin(p.y*158.+t*1.82),horiz()+1.42*dy);
    vec4 reflected=stretchCloud(reflectAt);
    float ripple=ease(.12,.51,wave(dy,p.x));
    c+=reflected.rgb*dusk*ripple*vec3(.51,.55,.52)*exp(-2.2*dy);
    // The first strike paints the rain's footprint. The second catches the moon.
    for(int i=0;i<2;i++){
      float age=t-(12.+3.*float(i));
      float x=mix(.96,luminary().x,float(i));
      vec2 basin=vec2((p.x-x)*.73,(dy-.12)*3.8);
      float front=abs(length(basin)-.025-.32*age);
      if(age>=0.&&age<1.7)c+=vec3(.45,.72,.695)*ripple*exp(-age*1.95-65.*front);
    }
  }
  vec2 px=gl_FragCoord.xy;
  float fixedInk=n2(px)-.5;
  float film=n2(px+vec2(floor(t*12.)*7.,floor(t*12.)*3.))-.5;
  float screen=sin((px.x*.8+px.y*.38)*2.7)*sin((px.y*.89-px.x*.25)*2.5);
  c+=(.093*fixedInk+.035*film+.018*screen)*(.31+.66*sqrt(clamp(dot(c,vec3(.3,.58,.12)),0.,1.)));
  c+=vec3(n2(px+17.)-.5,fixedInk,n2(px+61.)-.5)*(.022+.015*dusk);
  c*=1.-.075*dot(uv-.5,uv-.5);
  paint=vec4(max(c,vec3(0.)),1.);
}
