#version 300 es
precision highp float;
uniform float beat, flower;
uniform int shadow;
out vec3 world, lightpos;
out vec4 petal;
mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  // 48 x 32 quads per petal. The outside of the corolla unfurls first.
  int id=gl_InstanceID;
  const int offsets[9]=int[9](0,3,7,12,17,23,30,37,45);
  int k=0;
  for(int j=0;j<8;j++)if(id>=offsets[j])k=j;
  float n=float(offsets[k+1]-offsets[k]),i=float(id),g=float(k)/7.;
  int quad=gl_VertexID/6;
  const ivec2 corner[6]=ivec2[6](ivec2(0,0),ivec2(1,0),ivec2(1,1),
    ivec2(0,0),ivec2(1,1),ivec2(0,1));
  vec2 uv=vec2(ivec2(quad%48,quad/48)+corner[gl_VertexID%6])/vec2(48.,32.);
  float u=uv.x*2.-1.,v=uv.y;
  float open=smoothstep(-.01,.99,flower*1.42-.45*(1.-g)+.048*sin(i*8.));
  float a=float(id-offsets[k])*6.283/n+float(k)*2.4+.1*sin(i*14.);
  float phase=i*72.53;
  float w=u*5.11/n*(.55+.45*sin(v*2.05));
  float rad=.078+.75*pow(g,1.14);
  float bulge=sin(v*2.63);
  float rClosed=rad*(.14+.39*sin(v*3.03));
  float rOpen=rad*(.082+.59*v+.25*bulge+.303*pow(v,8.));
  // Asymmetry makes one corner curl over its neighbour, like a spiral.
  float r=mix(rClosed,rOpen,open);
  r*=1.+u*(.4-.30*g)-.18*u*u+.066*sin(phase);
  float roll=pow(v,5.)*open;
  float wave=.43*sin(phase+u*5.)+.34*sin(phase*.4+u*10.+beat*.31)+.2*sin(u*19.+i);
  r+=roll*rad*(.048*wave+.009*sin(37.*u+i));
  float h=mix(.82,.80-.452*g,open);
  float z=h*(v-.075*u*u*v)+.088*bulge;
  z-=open*(.062+.054*g)*pow(v,13.)*(1.+.49*cos(4.1*u+i));
  z+=v*v*(.036*sin(phase)+.074*u+.03*g*wave+.0015*sin(52.*u+i));
  float angle=a+w+.28*v+.39*v*(1.-open)+.084*sin(beat*.69+i)*g*v*v;
  vec3 p=vec3(r*cos(angle),r*sin(angle),z-.45);
  p.xy=spin(beat*.115+flower*.43)*p.xy;
  p.yz=spin(.22+.29*sin(beat*.44)+1.04*(1.-flower)*smoothstep(0.,.5,1.-flower))*p.yz;
  p.xz=spin(.18*sin(beat*.35))*p.xz;
  world=p;
  petal=vec4(u,v,i,g);
  vec3 L=normalize(vec3(-.61,.72,.69)),S=normalize(cross(vec3(0,1,0),L));
  lightpos=vec3(dot(p,S),dot(p,cross(L,S)),-dot(p,L))*.85;
  gl_Position=vec4(shadow==1?lightpos:p*vec3(.89,.89,-.85),1);
}
