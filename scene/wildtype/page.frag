// Dimensions in page widths. The printed page runs from y=0 to 1.25.
vec3 first(vec2 p,float t){
  vec2 q=p*shape;
  vec2 s=q-vec2(.51,.64);
  float top=.18+.047*crank(t*.75);
  if(q.y<top&&t<6.){
    if(q.x>.72)return mix(red,process(q,blooms(rot(.6)*q+beat*.07)),.27+.73*smooth01(t-1.));
    return letters(q,false,ink,cream,1966.);
  }
  if(q.y>1.052-.031*kick){
    if(q.x<.42)return q.y<1.17?blue:bars(q);
    return letters(q,true,ink,gold,1903.);
  }
  vec2 src=s*(1.13-.047*t-.056*kick);
  vec3 c=blooms(src);
  float d=.31*sin(.62+t*1.18)+.04*note;
  float scan=s.x+d-.043*h(floor(q*vec2(22.,65.)));
  if(t>6.)scan-=fast((t-6.)*1.37);
  if(scan<0.)return ascii(q,c,102.,ink,mix(cream,gold,.44));
  if(scan<.055)return scraps(q,86.);
  return c;
}
vec3 reel(vec2 q,float t){
  // Bands slide past one another and exchange plates on the backbeat.
  float j=floor(q.y/.143);
  float stepper=crank(t)*.163;
  vec2 u=q+vec2((j==0.?1.:-.84)*stepper,0);
  float x=fract(u.x);
  if(j>=2.){
    if(x<.38)return q.y<.4?ink:red;
    if(x>.69)return process(q,blooms(u*1.8));
    return blooms(vec2(.58,.49)+vec2(x-.56,q.y-.38));
  }
  if(x<.23)return halftone(q,oil(u*.56),284.);
  if(x>.911)return j==0.?red:scraps(q,62.);
  return blooms(vec2(x-.56,q.y-.14)*2.4+vec2(j*.52,t*.071));
}
vec3 registerPress(vec2 p,float t){
  vec2 q=p*shape;
  float head=.214-.035*snare+.037*sin(t*.72);
  float base=.78-.087*sin(t*1.55);
  float left=.107+.137*smooth01(t-1.44)-.06*snare;
  float right=.75+.081*sin(crank(t)*1.12);
  if(q.y<head){
    if(q.x>.69)return process(q,blooms(drag(q-.84,.57)));
    return letters(q,false,ink,cream,2540.);
  }
  if(q.y>base)return reel(q-vec2(0,base),t);
  if(q.x>right)return letters(q,true,ink,cream,2360.);
  if(q.x<left)return letters(q,false,ink,gold,2900.);
  vec2 a=q-vec2((left+right)*.5,(base+head)*.5);
  vec2 center=t<2.?vec2(0.):t<3.5?vec2(.57,.5):t<5.?vec2(-.5,.56):vec2(.02,-.02);
  return blooms(center+rot(.28*t)*a*(t<5.?1.68-.22*kick:2.82-.34*kick));
}
vec3 pigment(vec2 p,float t){
  vec2 q=p*shape;
  float s=1.-smooth01((t-4.)/1.47);
  float side=(.42+.12*sin(.9*t)) * s;
  if(q.y<.6*s&&q.x<side){
    if(q.x<.157*s)return ink;
    return letters(q-vec2(.157*s,0),false,ink,gold,1739.);
  }
  if(q.y<.27*s)return q.x>.864?smooth01(.2)*ink+.96*red:scraps(q,63.);
  float hem=1.25-.39*s;
  if(q.y>hem){
    if(q.y<hem+.09){
      if(q.x<.15)return pink;
      if(q.x<.59)return mix(scraps(q,85.),cream,.48);
    }
    if(q.y>1.105&&q.x>.33&&q.x<.83)
      return letters(q.yx,false,cream,ink,1510.);
    if(q.x<.418)return red;
    return blooms((q-vec2(.69,1.02))*2.58);
  }
  if(q.y>hem-.107&&q.y>hem-.14*s&&q.x<.83*s)return bars(q);
  if(q.y>.59*s&&q.x<(.316+.081*sin(t))*s)return blue;
  vec2 a=q-vec2(.52+.14*s,.625);
  vec3 c=current(a,.36+.18*t);
  // A red corolla stays solid while the surrounding pigment is pulled away.
  if(t<6.)c=roseAt(c,a/(.11+.022*kick+.031*sin(t*1.83)),0);
  return c;
}
vec3 bloomPage(vec2 p,float t){
  vec2 q=p*shape, a=q-vec2(.51,.601);
  float lift=smooth01(t/6.);
  vec3 c=ink;
  if(q.x>.78+.17*lift)c=letters(q,true,ink,cream,3340.);
  if(q.x<.24-.19*lift)c=letters(q,false,ink,gold,2804.);
  if(abs(a.y)<.34+.22*lift && abs(a.x)<.305+lift*.192){
    c=vine(a*.92)*.97;
    if(a.x<-.17+.095*sin(t*.94))c=blue;
    if(a.y>.23)c=mix(c,red,.83);
    if(a.x>.16&&a.y<-.21)c=cream;
  }
  if(q.x>.315&&q.x<.7&&q.y>.925+.287*lift&&q.y<1.07+.287*lift)c=scraps(q,81.);
  c=roseAt(c,a/(.52+.35*lift),0);
  if(t>6.7&&p.y<fast((t-6.7)*.84))c=ascii(q,c,96.,ink,gold);
  return c;
}
vec3 laminate(vec2 p,float t){
  vec2 q=(p-.5)*shape;
  bool vertical=mod(floor(t*0.5),2.)==0.;
  vec2 axis=vertical?q:q.yx;
  float width=t<2.?.185:t<4.?.098:t<6.?.066:.19;
  float id=floor(axis.x/width+.5);
  float part=h(vec2(id,21.+floor(t*.5)));
  float offset=(.39*sin(1.27*t+id*1.2)+.2*kick*sign(id));
  vec2 a=q+(vertical?vec2(0,offset):vec2(offset,0));
  // Splices retain the same original rose at the joins, then slip out of register.
  a=mix(q,a,fast(fract(t*.5)*1.6));
  float z=t<2.?1.57:t<4.?.966:t<6.?2.42:.791;
  vec3 c=blooms(a*(z-.097*kick));
  if(axis.y*sign(part-.5)<-.37+.185*part){
    if(part<.18)return cream;
    if(part<.29)return red;
    if(part<.49)return bars(p*shape);
    return letters(p*shape,part>.7,ink,cream,1880.);
  }
  if(part<.15)c=halftone(p,c,168.);
  else if(part>.74)c=ascii(p*shape,c,106.,blue,cream);
  return c;
}
vec3 bleed(vec2 p,float t){
  // A moving scan line leaves elongated columns of pigment on the page.
  vec2 q=(p-.5)*shape;
  if(t>=4.)q=rot(1.570796)*q;
  float phase=fract(.25*t);
  float noise=h(vec2(q.x*473.,113.))+.48*h(vec2(q.x*59.,19.));
  float edge=mix(-.67,.78,smooth01(phase))+.04*noise;
  float run=clamp(q.y-edge,0.,.34+.49*noise);
  vec2 a=q-vec2(0,run);
  vec3 c=blooms(a*(1.92-.14*kick)+vec2(0,-.01));
  if(q.y>edge+.192+noise*.35){
    if(t<4.)return letters(p*shape,true,ink,gold,2106.);
    return oil(q*1.7);
  }
  if(q.y<edge-.12 && abs(q.x)>.274){
    if(q.x>.29)return letters(p*shape,false,ink,pink,1752.);
    return process(q,c);
  }
  return c;
}
vec3 loom(vec2 p,float t){
  vec2 q=p*shape;
  // Typeset from the live flower, then reprint in solid colour.
  vec2 s=q-vec2(.5,.631);
  float zoom=1.28+.29*sin(t*1.2)-.17*kick;
  vec3 base=blooms(s*zoom);
  vec2 cells=floor(q*vec2(11.,17.));
  float threshold=.21*sin(crank(t*2.)*.87)+.32;
  float band=abs(s.y+.082*sin(s.x*7.1+t*2.))+.074*h(cells);
  if(t<4.){
    if(band>threshold&&p.x<.29)return .961*red;
    if(band>threshold)return ascii(q,base,123.,ink,cream);
    return base;
  }
  vec3 c=oil(s*.8);
  if(band<threshold)c=roseAt(c,rot(t*.37)*s/.59,1);
  else if(p.x<.31)return letters(q,true,ink,cream,2890.);
  else c=process(q,base);
  return c;
}
vec3 splice(vec2 p,float t){
  if(t<1.5)return registerPress(p,3.+t);
  if(t<3.)return pigment(p,t-.75);
  if(t<4.)return laminate(p,1.+t);
  vec2 s=(p-.5)*shape;
  float zoom=mix(2.97,.74,fast((t-4.)/2.4));
  vec3 c=blooms(rot(.44*t)*s*zoom);
  if(t>=5. || abs(s.x)>.294){
    float id=floor((p.y+crank(beat)*.121)*21.);
    if(h(vec2(id,floor(beat*4.)))<smooth01((t-4.)/4.))
      c=ascii(p*shape,c,76.,ink,t<6.8?gold:cream);
  }
  return c;
}
vec3 last(vec2 p,float t){
  vec2 q=(p-.5)*shape;
  vec2 s=q+vec2(.0,.086);
  float r=.28+.57*exp(-t*3.7);
  vec3 c=ink;
  if(abs(s.x)<r&&abs(s.y)<r*.98){
    c=vine(s*1.9);
    if(s.x>.15 && s.y<.021)c=letters(s,true,ink,gold,1980.);
    if(s.y>r*.74)c=s.x<.06?blue:bars(s);
    if(s.x<-.08&&s.y<-.112)c=red;
    c=roseAt(c,s/(r*.952),0);
  }
  if(t>.39){
    vec2 loc=q-vec2(0,.32);
    float typing=title(loc,.458)*step(loc.x,.46*(smooth01((t-.39)*.75)-.5));
    c=mix(c,cream,typing);
  }
  return c;
}
void main(){
  vec2 p=uv;
  p+=stain(uv*3.)*.0012;
  // A few lines are physically displaced whenever a typebar or a snare strikes.
  float v=floor(p.y*86.);
  vec2 k=vec2(v,floor(beat*4.));
  if(h(k)>.928)p.x+=(h(k+67.)-.5)*(.11*snare+.081*tick);
  vec3 c;
  if(beat<8.)c=first(p,beat);
  else if(beat<16.)c=registerPress(p,beat-8.);
  else if(beat<24.)c=pigment(p,beat-16.);
  else if(beat<32.)c=bloomPage(p,beat-24.);
  else if(beat<40.)c=laminate(p,beat-32.);
  else if(beat<48.)c=bleed(p,beat-40.);
  else if(beat<56.)c=loom(p,beat-48.);
  else if(beat<64.)c=splice(p,beat-56.);
  else c=last(p,beat-64.);
  if((beat>7.59&&beat<8.)||(beat>31.59&&beat<32.)){
    c=ink;
    if(abs(p.x-.5)<.011&&abs(p.y-.5)<.013)c=beat<8.?red:cream;
  }
  color=vec4(finish(c,uv*shape),1.);
}
