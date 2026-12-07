in vec3 waterPos;
uniform vec2 resolution;
out vec4 pixel;
void main(){
  vec2 p=waterPos.xz;
  // Smooth the derivatives across triangles on fast-moving wave crests.
  float eps=.021;
  float dx=waveHeight(p+vec2(eps,0))-waveHeight(p-vec2(eps,0));
  float dz=waveHeight(p+vec2(0,eps))-waveHeight(p-vec2(0,eps));
  vec3 normal=normalize(vec3(-dx,2.*eps,-dz));
  vec3 v=normalize(eye-waterPos);
  float dist=length(eye-waterPos);
  float detail=1.-smoothstep(8.,44.,dist);
  vec2 uv=p*vec2(4.2,10.3)-vec2(.37,-.48)*beat;
  float noise=fbm(uv);
  normal=normalize(normal+detail*vec3((noise-.5)*.24,0.,(fbm(uv*1.35+13.)-.5)*.23));
  vec3 ray=reflect(-v,normal);
  vec3 sky=daylight(ray);
  float fresnel=pow(1.-max(0.,dot(v,normal)),3.2);
  vec3 sea=mix(vec3(.014,.118,.153),vec3(.03,.312,.33),.19+.54*noise);
  sea=mix(sea,sky,.17+.59*fresnel);
  vec2 ref=gl_FragCoord.xy/resolution+detail*normal.xz*vec2(.032,.043);
  vec4 bounce=texture(refTex,clamp(ref,.001,.999));
  sea=mix(sea,bounce.rgb,bounce.a*(.32+.57*fresnel));
  float glint=dot(ray,normalize(vec3(-.42,.35,-.82)));
  sea+=vec3(.88,.60,.32)*pow(max(glint,0.),76.);
  float crease=0.;
  for(int i=0;i<4;i++){
    float age=(beat-22.-2.*float(i))*.5;
    if(age<0.||age>2.1)continue;
    float s=length(p-contact(i))-age*2.37;
    crease+=exp(-11.*abs(s+.15*(noise-.5))-age*1.42);
  }
  sea=mix(sea,ivory,clamp(crease*(.36+.85*noise),0.,.94));
  float wake=sin((p.y+.21*p.x)*37.+7.*noise-.97*beat);
  sea+=vec3(.21,.33,.31)*smoothstep(.78,.99,wake)*smoothstep(.48,.76,noise)*detail;
  pixel=vec4(sea,1.);
}
