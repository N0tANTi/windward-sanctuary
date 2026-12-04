#version 300 es
precision highp float;
in vec3 world, lightpos;
in vec4 petal;
uniform sampler2D depthMap;
out vec4 frag;
void main(){
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec3 L=normalize(vec3(-.61,.72,.69));
  float l=dot(n,L);
  vec3 p=lightpos*.5+.5;
  float lit=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    float d=texture(depthMap,p.xy+vec2(i,j)*.00132).r;
    lit+=smoothstep(-.002,.002,d-p.z+.0024)/9.;
  }
  float u=petal.x,v=petal.y;
  float glint=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),7.);
  float rim=smoothstep(.975,1.,v);
  float col=(.3+.11*l+.07*sin(petal.z*7.1)+lit*(.105+.24*l+glint*.21))*smoothstep(.08,.85,v);
  col+=rim*.21+.12*max(0.,-l)*v;
  frag=vec4(col,u*.5+.5,v,1.);
}
