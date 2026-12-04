uniform int shape;
uniform vec2 grid;
uniform vec3 turn;
uniform vec4 place;
out vec3 pos,norm,model;
out vec2 uv;
flat out float copy;
float tension(vec3 h){
 // Icosahedral spike directions. A second set grows between them on snare hits.
 vec3 w=abs(h);
 vec3 p=w*.525731+w.yzx*.850651;
 vec3 q=pow(p,vec3(32.+18.*sin(f*.078)));
 vec3 sub=pow(w,vec3(67.));
 return dot(q,vec3(.73))+.34*dot(sub,vec3(.58+hit.y));
}
// Twelve Voronoi patches, centred on the tips of the preceding solid.
// At either end of b we meet the neighbouring patch; at PI we go
// through the aperture from the inner skin to the outer one.
vec3 shell(float a,float b){
 int i=gl_InstanceID;
 vec3 z=vec3(.525731*(i%2==0?1.:-1.),.850651*(i%4<2?1.:-1.),0.);
 vec3 x=normalize(vec3(-z.x,z.y,0.)-.447214*z);
 vec3 v=x*cos(a)+cross(z,x)*sin(a);
 float limits=atan(.6184/cos((fract(5.*a/TAU+.5)-.5)*TAU/5.));
 float aperture=.37+.078*sin(.117*f)+.035*hit.z;
 if(f<450.)aperture=mix(.043,.456,go(431.,438.));
 float q=(b-PI)*.5;
 float ang=mix(aperture,limits,1.-cos(q));
 vec3 h=z*cos(ang)+v*sin(ang);
 if(i>=8)h=h.yzx;
 else if(i>=4)h=h.zxy;
 float r=.62+.103*sin(q)+.46*(1.-go(430.,436.))*tension(h);
 r+=.029*sin(9.*h.y+3.*h.z+f*.08)*sin(h.x*11.-f*.105);
 h.yz=rot(.44*sin(f*.083)*h.x)*h.yz;
 return r*h;
}
vec3 form(float a,float b){
 vec2 d=cis(a);
 if(shape==7)return shell(a,b);
 if(shape==0){
   float x=(b-PI)*.96,ax=abs(x);
   float dist=max(.001,ax-gap());
   float lobes=1.7*(1.-exp(-1.03*pow(dist,1.84)));
   float twist=5.*a+3.*x+f*.054;
   float wrink=(.032+.051*hit.y)*sin(3.7*ax+twist)
       +.024*sin(twist*2.-ax*8.+.09*f);
   float ripple=sin(ax*34.+f*.62)*exp(-sq((ax-.63)*2.3));
   float R=(neck()+lobes)*(1.+wrink)+ripple*.022*hit.x;
   float y=.031*sin(10.*x+.34*f)*exp(-.45*ax)*hit.y;
   return vec3(x,y+d.x*R,R*d.y*.85);
 }
 if(shape==4){
   // A helix assembled from independent superellipsoidal glass fins.
   float i=float(gl_InstanceID)-12.;
   vec2 rim=sign(d)*pow(abs(d),vec2(.58))*vec2(.93,.50);
   float curve=.49+.55*sqrt(max(0.,1.-sq(i/13.)));
   float theta=i*(.118+.124*sin(.106*f))+f*.058;
   vec2 xz=rot(theta)*rim*curve*(.53+.47*cos(b));
   float h=.027*sin(b)/(1.1-.61*abs(cos(b)));
   return vec3(xz.x,h+i*(.066+.029*hit.x),xz.y);
 }
 if(shape==5){
   // Octagonal diaphragms approaching the eye. Wrap behind the vanishing point.
   float z=fract((float(gl_InstanceID)+.26*(f-576.)+.21*hit.x)/36.);
   float radius=.83/cos(mod(a+.392699,PI/4.)-.392699);
   vec2 P=d*(radius+.034*cos(b));
   P=rot(-f*.024+.7*sin(10.*z)+.74*z)*P;
   P+=vec2(sin(z*9.+f*.026),cos(z*7.+f*.028))*.23;
   return vec3(P,5.27-30.*(1.-z)+.044*sin(b));
 }
 float lat=(b-PI)*.49998;
 vec3 h=vec3(cos(lat)*d,sin(lat));
 if(shape==1){
    float ripple=sin(h.y*34.+3.*h.z+1.2*sin(h.x*7.)-f*.33);
    float bend=.035*sin(h.z*6.+h.x*3.)*cos(h.y*5.+.074*f);
    return h*(.78+bend+ripple*(.012+.036*hit.y+.017*hit.x));
 }
 if(shape==2){
   float amount=1.03+.81*hit.x;
   float open=go(426.,433.)*(1.-go(441.,443.));
   float r=.492+.23*open+(amount-.84*open)*tension(h);
   r+=.029*sin(9.*h.y+3.*h.z+f*.08)*sin(h.x*11.-f*.105);
   h.yz=rot(.44*sin(f*.083)*h.x)*h.yz;
   return r*h;
 }
 if(shape==3){
   // A continuous, deeply lobed ribbon rather than separate flat petals.
   float t=2.*a-.043*f;
   vec2 t2=rot(t)*vec2(.37*cos(b),.11*sin(b));
   float p=sin(15.*a+b-.114*f);
   t2*=1.+.07*sin(6.*a+f*.046)+(.03+.08*hit.z)*p;
   return vec3(d*(.56+.07*sin(4.*a+t)+t2.x),t2.y+.27*cos(4.*a-.026*f));
 }
 return h;
}
vec3 orient(vec3 v){
 v.xz=rot(turn.y)*v.xz;
 v.yz=rot(turn.x)*v.yz;
 v.xy=rot(turn.z+(shape==0?axisTilt():0.))*v.xy;
 return v;
}
void main(){
 int w=int(grid.y)+1;
 uv=vec2(float(gl_VertexID/w),float(gl_VertexID%w))/grid;
 copy=float(gl_InstanceID);
 float a=uv.x*TAU,b=uv.y*TAU;
 model=form(a,b);
 vec3 da=form(a+.001,b)-form(a-.001,b);
 vec3 db=form(a,b+.001)-form(a,b-.001);
 norm=orient(normalize(cross(da,db)));
 pos=place.xyz+orient(model)*place.w;
 float W=1.-pos.z/5.4;
 gl_Position=vec4(pos.xy*2./size2,W*1.001-.017,W);
}
