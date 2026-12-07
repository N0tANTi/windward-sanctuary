#version 300 es
precision highp float;
uniform sampler2D tex;
uniform float frame;
out vec4 outColor;
float h(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.1099,.1381));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float bloomAt(float t,float center,float r){return 1.-smoothstep(0.,r,abs(t-center));}
void main(){
  vec2 uv=gl_FragCoord.xy/vec2(textureSize(tex,0));uv.y=1.-uv.y;
  float b=frame*.1;
  float whip=bloomAt(b,4.,.47)+bloomAt(b,9.05,.80)+bloomAt(b,13.98,.34)+bloomAt(b,16.,.40)+bloomAt(b,20.,.41)+bloomAt(b,34.10,.86)+bloomAt(b,39.80,.78)+bloomAt(b,50.,1.2);
  vec2 radial=uv-vec2(.49,.48);
  vec2 off=vec2(.20,0.)/vec2(640.,480.)+radial*(.00062+.005*whip);
  vec3 c=vec3(texture(tex,uv+off).r,texture(tex,uv).g,texture(tex,uv-off).b);
  vec3 wide=textureLod(tex,uv,3.5).rgb;
  c+=max(wide-c,0.)*vec3(.15,.095,.065)+max(textureLod(tex,uv,5.8).rgb-.61,0.)*vec3(.061,.037,.025);
  c=mix(c,textureLod(tex,uv-radial*.012*whip,1.7).rgb,whip*.13);
  vec2 seed=vec2(mod(frame,41.)*11.,mod(frame,47.)*61.);
  float grain=h(gl_FragCoord.xy+seed)-.5;
  float fibre=h(floor(uv*vec2(630.,475.))+seed)-.5;
  c+=.032*grain+.017*fibre;
  c*=1.-.085*smoothstep(.22,.75,length(radial));
  outColor=vec4(clamp(c,0.,1.),1.);
}
