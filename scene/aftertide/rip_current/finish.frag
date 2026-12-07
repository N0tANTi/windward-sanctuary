in vec2 screenUV;
uniform sampler2D sceneTex;
uniform vec2 resolution;
out vec4 pixel;
void main(){
  vec2 q=screenUV,offset=q-.5;
  float rush=max(exp(-abs(beat-12.)*5.),exp(-abs(beat-20.)*5.))+exp(-abs(beat-28.5)*6.);
  float pass=beat>12.&&beat<19.?exp(-fract((beat-12.16)/.89)*4.):0.;
  vec2 pull=(.014*rush+.004*pass)*offset;
  vec3 base=texture(sceneTex,q).rgb;
  vec3 c=base*.53+texture(sceneTex,q+pull).rgb*.30+texture(sceneTex,q+2.*pull).rgb*.17;
  c.r=mix(c.r,texture(sceneTex,q+pull*.28+vec2(.00059,0)).r,.45);
  c.b=mix(c.b,texture(sceneTex,q-pull*.4).b,.41);
  vec2 p=gl_FragCoord.xy;
  float grain=texture(noiseTex,(p+.5+floor(beat*7.)*vec2(3,15))/256.).r-.5;
  float screen=cos(dot(p,vec2(2.62,1.12)))*cos(dot(p,vec2(-.93,2.84)));
  c+=(grain*.067+screen*.018)*(.48+.51*sqrt(max(0.,dot(c,vec3(.3,.59,.11)))));
  pixel=vec4(c*(1.-.10*dot(offset,offset)),1.);
}
