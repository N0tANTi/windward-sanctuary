#version 300 es
precision highp float;
uniform sampler2D tex;
uniform float frame;
out vec4 outColor;
float speck(vec2 p){vec3 s=fract(p.xyx*vec3(.1031,.11369,.13787));s+=dot(s,s.yzx+19.19);return fract((s.x+s.y)*s.z);}
void main(){
  vec2 uv=gl_FragCoord.xy/vec2(textureSize(tex,0));uv.y=1.-uv.y;
  vec2 r=uv-.5;
  float beat=frame/9.;
  float rush=exp(-.25*pow(beat-22.,2.))+exp(-.34*pow(beat-40.,2.));
  vec2 fringe=r*(.00125+.008*rush);
  vec3 c=vec3(texture(tex,uv+fringe).r,texture(tex,uv).g,texture(tex,uv-fringe).b);
  vec3 glow=textureLod(tex,uv,4.).rgb;
  c+=max(glow-c,0.)*vec3(.16,.19,.25);
  c+=max(textureLod(tex,uv,6.).rgb-.52,0.)*vec3(.08,.074,.058);
  c+=.022*(speck(gl_FragCoord.xy+mod(frame,12.))-.5);
  outColor=vec4(c,1.);
}
