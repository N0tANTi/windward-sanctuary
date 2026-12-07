in vec3 worldPoint,original;
in vec2 param;
flat in int item;
uniform int kind;
uniform float rim;
out vec4 pixel;
float grooves(float x){
  float aa=clamp(fwidth(x)*2.,0.,1.);
  return (.5+.5*cos(TAU*x))*(1.-aa)+.5*aa;
}
void main(){
  if(mirrorPass>.5&&worldPoint.y<0.)discard;
  vec3 observer=eye;
  if(mirrorPass>.5)observer.y=-observer.y;
  vec3 v=normalize(observer-worldPoint);
  vec3 n=normalize(cross(dFdx(worldPoint),dFdy(worldPoint)));
  if(dot(n,v)<0.)n=-n;
  vec3 reflection=reflect(-v,n);
  float facing=max(dot(n,v),0.),fresnel=pow(1.-facing,2.6);
  float diffuse=.48+.52*max(0.,dot(n,normalize(vec3(-.54,.80,.40))));
  vec3 c;
  if(kind==0){
    float radial=length(original.xy);
    float lunar=fbm(original.xy*3.75+.37)+.22*fbm(original.xy*17.);
    float crater=0.;
    for(int i=0;i<3;i++){
      vec2 p=original.xy*float(4+i*5);
      vec2 tile=floor(p),v0=fract(p)-vec2(.27+.42*noise2(tile*2.),.3+.44*noise2(tile*3.+15.));
      float rad=.07+.22*noise2(tile+23.);
      crater+=exp(-abs(length(v0)-rad)*55.)*.12*(.4+1.6*v0.y/rad);
    }
    vec3 bone=mix(vec3(.18,.325,.337),ivory,smoothstep(.29,.72,lunar+crater));
    float a=param.x;
    float line=grooves(radial*153.+.34*noise2(original.xy*120.));
    float sector=fract(a+.032*rim);
    bool edge=param.y>.126&&param.y<.499||param.y>.628;
    bool back=param.y>.501&&param.y<.625;
    vec3 material=bone*(1.+.12*(line-.5));
    if(back||sector>.708&&sector<.932)material=mix(coal,petrol,.28+line*.41);
    if(sector>.875&&sector<.908||rim==3.&&sector>.35&&sector<.53)material=orange*(.87+.16*line);
    if(edge)material=mix(petrol,orange,.25+.53*step(.5,fract(rim*.43)));
    float tick=step(.80,fract(a*96.))*step(.68,fract(radial*8.13-.135));
    material=mix(material,ivory,tick*.69*step(.58,sector));
    c=material*diffuse+studio(reflection)*(.11+.47*fresnel+.34*float(edge));
    float timeSinceHit=beat-(12.16+rim*.89);
    if(timeSinceHit>=0.&&timeSinceHit<1.35){
      float runner=fract(a-timeSinceHit*1.6+.09*rim);
      float spark=exp(-runner*17.)+.64*exp(-abs(runner-.5)*29.);
      c+=mix(orange,ivory,.6)*spark*exp(-timeSinceHit*1.64)*1.8;
    }
  }else if(kind==1){
    vec3 ballNormal=normalize(original);
    reflection=reflect(-v,ballNormal);
    float enamel=.52+.48*max(0.,dot(ballNormal,normalize(vec3(-.48,.75,.52))));
    c=orange*enamel+studio(reflection)*(.29+.47*fresnel);
    c+=ivory*pow(max(0.,dot(reflection,normalize(vec3(-.5,.79,.39)))),64.)*1.3;
  }else if(kind==2){
    float ribs=grooves(param.y*9.);
    c=mix(petrol,ivory,.13+.68*ribs)*diffuse+studio(reflection)*.6;
    if(item%4==0)c=mix(c,orange,.68);
  }else if(kind==3||kind==4){
    float lace=kind==4?pow(param.y,5.):.64;
    c=mix(petrol,vec3(.39,.75,.72),.22+fresnel*.59)+studio(reflection)*.64+ivory*lace*.43;
  }else if(kind==5)c=mix(orange,ivory,float(item)/3.)*(1.-.29*param.x);
  else c=mix(ivory,aqua,step(.41,hash(float(item))));
  float distanceFog=smoothstep(4.,24.,length(worldPoint-eye));
  c=mix(c,vec3(.12,.30,.32),distanceFog*.33);
  pixel=vec4(c,1.);
}
