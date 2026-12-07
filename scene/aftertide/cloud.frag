uniform sampler3D vapour;
void main(){
  vec2 p=uv*vec2(1.5,1.);
  float swell=phase(), dusk=night();
  float zoom=1.+.42*swell-.235*dusk;
  vec2 pivot=vec2(.77,.53);
  p=(p-pivot)/zoom+pivot;
  p.x+=.072*swell+.41*dusk-.009*t;
  p.y-=horiz()-.052+.024*sin(t*.32)-.16*dusk;
  float direction=.08+.10*sin(.18*t);
  vec3 skyshade=mix(vec3(.022,.090,.116),vec3(.097,.272,.32),swell);
  vec3 light=mix(vec3(1.23,.524,.096),vec3(1.045,.981,.832),swell);
  light=mix(light,vec3(.294,.703,.73),dusk*.85);
  vec3 halfTone=mix(vec3(.663,.196,.058),vec3(.47,.677,.682),swell);
  halfTone=mix(halfTone,vec3(.081,.364,.387),dusk);
  vec3 col=vec3(0.); float alpha=0.;
  float speed=.025*t;
  for(int j=0;j<64;j++){
    float z=1.-(float(j)+.5)/64.;
    vec2 drift=vec2(.008*sin(8.*z+speed*2.6),.008*cos(p.x*6.7+4.*z+speed*3.1));
    vec3 pos=vec3((p+drift+vec2(direction,.019)*(z-.5))/vec2(1.51,.686),z);
    if(pos.x<.002||pos.x>.998||pos.y<.002||pos.y>.998)continue;
    vec3 data=texture(vapour,pos).rgb;
    float a=1.-exp(-data.r*.34);
    if(a<.002)continue;
    float lightness=clamp(data.g*(.35+.87*data.b)+.035*(1.-data.r),0.,1.);
    vec3 scattering=mix(skyshade,halfTone,pow(lightness,.75));
    scattering=mix(scattering,light,pow(lightness,3.08));
    scattering+=vec3(.17,.088,.025)*pow(lightness,8.)*(1.-dusk);
    float bounce=.78+.22*z;
    col+=(1.-alpha)*a*scattering*bounce;
    alpha+=(1.-alpha)*a;
    if(alpha>.994)break;
  }
  paint=vec4(col,alpha);
}
