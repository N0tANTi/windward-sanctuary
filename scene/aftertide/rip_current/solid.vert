uniform vec2 grid;
uniform vec3 pivot,angles,tail[40];
uniform float scale,rim;
uniform int kind;
out vec3 worldPoint,original;
out vec2 param;
flat out int item;
vec3 rotatePart(vec3 p){
  p.xy=spin(angles.z)*p.xy;
  p.yz=spin(angles.x)*p.yz;
  p.zx=spin(angles.y)*p.zx;
  return p;
}
vec3 annulus(vec2 uv){
  float ro=.266+.123*rim,ri=.147+.123*rim;
  const vec2 cuts[9]=vec2[9](vec2(0.,1.),vec2(1.,1.),vec2(1.09,.63),
    vec2(1.09,-.63),vec2(1.,-1.),vec2(0.,-1.),vec2(-.087,-.63),
    vec2(-.087,.63),vec2(0.,1.));
  vec2 edge=cuts[int(uv.y*8.+.5)];
  return vec3(vec2(cos(TAU*uv.x),sin(TAU*uv.x))*mix(ri,ro,edge.x),edge.y*.034);
}
vec3 sphere(vec2 uv){
  float lat=(uv.y-.5)*PI;
  return vec3(cos(lat)*cos(TAU*uv.x),sin(lat),cos(lat)*sin(TAU*uv.x));
}
vec3 spray(vec2 uv,int id){
  int event=id/108;
  float k=float(id%108),age=(beat-22.-2.*float(event))*.5;
  float angle=k*2.39996+.53*float(event),v=hash(k+22.*float(event));
  float speed=1.3+2.13*v,up=2.7+2.55*hash(k+98.);
  vec2 dir=vec2(cos(angle),sin(angle));
  float y=up*age-5.9*age*age;
  vec2 x=contact(event)+dir*(.06+speed*age)+vec2(.41,-.25)*age;
  vec3 local=sphere(uv)*(.013+.029*v);
  local.y*=1.9;local.xz+=dir*local.y*(.4+.8*age);
  return vec3(x.x,y+waterLevel(contact(event)),x.y)+local+vec3(0,(age<0.||y<0.)?-25.:0.,0);
}
vec3 crown(vec2 uv,int event){
  float age=(beat-22.-float(event)*2.)*.5;
  float u=clamp(age/.68,0.,1.),ang=TAU*uv.x;
  float flange=pow(uv.y,1.4);
  float teeth=.44+.56*pow(.5+.5*sin(ang*12.+.77*sin(ang*3.)),2.);
  float radius=.072+u*1.43+.22*flange*sin(u*PI);
  vec2 x=contact(event)+vec2(cos(ang),sin(ang))*radius;
  float y=sin(PI*pow(u,.77))*uv.y*(.41+.57*teeth)*(1.-.075*float(event));
  return vec3(x.x,waterLevel(x)+y-.042+(age<0.||age>.68?-20.:0.),x.y);
}
vec3 streamer(vec2 uv,int id){
  float j=float(id),s=uv.x;
  float arrival=smoothstep(28.2+j*.105,31.85+j*.105,beat);
  float sink=smoothstep(33.5+j*.10,36.1+j*.1,beat);
  float a=j*TAU/14.+beat*.63-3.15*s;
  float r=mix(3.85,.76+.42*sin(a+.62),s)+.25*sin(s*TAU+a);
  float h=sin(PI*s)*(.62+.95*s)+s*(1.22+.47*sin(a+s));
  float width=(uv.y-.5)*(.14+.22*s)*sin(PI*s);
  r+=width*cos(5.*s+a);
  return vec3(r*cos(a),-.11+h*arrival*(1.-sink)+width*sin(5.*s+a),r*sin(a));
}
vec3 streak(vec2 uv,int id){
  float u=uv.x*39.,k=floor(u);int i=min(38,int(k));
  vec3 at=mix(tail[i],tail[i+1],u-float(i));
  vec3 tangent=normalize(tail[i]-tail[i+1]+vec3(.0001,0.,0.));
  vec3 side=normalize(cross(tangent,normalize(vec3(.08,.96,.19))));
  vec3 up=cross(side,tangent);
  float a=TAU*uv.y+float(id)*2.09;
  float twist=.053*sin(PI*uv.x)*sin(11.*uv.x+beat);
  return at+(side*cos(a)+up*sin(a))*(.016+.017*float(id))*(1.-uv.x)
     +(side*cos(float(id)*2.09)+up*sin(float(id)*2.09))*twist;
}
vec3 ejecta(vec2 uv,int id){
  float age=beat-angles.z;
  float k=float(id),angle=TAU*(k+hash(k+.41)*.6)/32.;
  vec3 dir=normalize(vec3(cos(angle),sin(angle),.37*(hash(k+2.)-.5)));
  vec3 local=sphere(uv)*(.013+.009*hash(k+13.));
  local.xy+=dir.xy*local.z*3.3;
  float distance=scale*(.93+age*(.45+.83*hash(k)));
  return pivot+dir*distance+local*max(0.,1.-age*.89);
}
void main(){
  int rows=int(grid.y)+1;
  param=vec2(gl_VertexID/rows,gl_VertexID%rows)/grid;
  item=gl_InstanceID;
  if(kind==0){
    original=annulus(param);
    worldPoint=pivot+rotatePart(original*scale);
  }else if(kind==1){
    original=sphere(param);
    vec3 stretch=vec3(1.);
    if(beat>=22.&&beat<29.){
      float dt=beat-(22.+2.*min(3.,floor((beat-22.)*.5)));
      float compression=.38*exp(-dt*7.8)*cos(7.7*dt);
      stretch=vec3(1./sqrt(1.-compression),1.-compression,1./sqrt(1.-compression));
    }
    worldPoint=pivot+scale*original*stretch;
  }else{
    if(kind==2)worldPoint=streamer(param,item);
    else if(kind==3)worldPoint=spray(param,item);
    else if(kind==4)worldPoint=crown(param,item);
    else if(kind==5)worldPoint=streak(param,item);
    else worldPoint=ejecta(param,item);
    original=worldPoint;
  }
  gl_Position=projectPoint(worldPoint);
}
