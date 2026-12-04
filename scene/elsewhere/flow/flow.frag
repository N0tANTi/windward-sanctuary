// 96 BPM, 15 frames per beat. Each movement anticipates the phrase onset.
void main(){
  vec2 p=uv*shape;
  vec3 c=coal;
  if(beat<8.)c=watch(p,beat);
  float slide=ramp(13.32,16.,beat);
  if(beat>=6.88&&beat<16.){
    vec3 gardenPage=orchard(p+vec2(.29*slide,0.),beat-8.);
    float open=ramp(6.88,8.,beat);
    float r=length(p-vec2(.278,.411));
    float spread=ramp(-.12,.12,1.56*open-r-.19+.159*(hill(p*12.)-.52));
    float core=ramp(.102,.143,r);
    c=mix(c,gardenPage,spread*mix(ramp(.34,1.,open),1.,core));
  }
  if(beat>=13.32&&beat<22.){
    vec3 path=crossing(p,beat-16.,false);
    float curve=p.x+.23*p.y-.22*sin(p.y*4.6)+.18*(hill(p*8.)-.5);
    float clear=ramp(-.18,.18,curve-1.89+2.4*slide);
    c=mix(c,path,clear);
  }
  if(beat>=22.&&beat<36.)c=shore(p,beat-28.);
  if(beat>=33.&&beat<56.)c=journey(p,c);
  if(beat>=56.)c=endpaper(p,beat-56.);
  color=vec4(c,1.);
}
