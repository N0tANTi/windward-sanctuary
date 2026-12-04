uniform sampler2D bed;
vec3 blooms(vec2 p){return texture(bed,.5+p*vec2(.5,-.5)).rgb;}
float rows(vec2 p,float size,bool hex){
  vec2 m=p*size;
  m.x=mod(m.x,1024.)+(hex?1024.:0.);
  m.y=mod(m.y,hex?1536.:2048.);
  return textureLod(atlas,m/2048.,.25).r;
}
float glyph(vec2 p,vec2 cells,float value){
  float j=floor(15.*sat(value));
  vec2 s=vec2(1024.+64.*j,1536.)+vec2(7.,0.)+fract(p*cells)*vec2(50.,64.);
  return textureLod(atlas,s/2048.,.6).r;
}
vec3 letters(vec2 p,bool hex,vec3 bg,vec3 fg,float scale){
  float a=rows(p+vec2(0,.051*crank(beat*1.8)),scale,hex);
  return mix(bg,fg,a*(.67+.43*tex(p*27.).g));
}
vec3 ascii(vec2 p,vec3 c,float size,vec3 bg,vec3 fg){
  vec2 cells=size*vec2(1.,.71);
  float lum=yval(c);
  float v=lum*1.29+.24*h(floor(p*cells));
  float m=glyph(p,cells,v);
  float brightness=smoothstep(.13,.54,lum);
  float ghost=pow(brightness,2.7)*.36;
  return mix(bg,fg,min(1.,ghost+m*(.32+1.18*brightness)));
}
vec3 scraps(vec2 p,float d){
  vec2 k=floor(p*d);
  float i=h(floor(k/4.)+floor(beat))+.4*h(k+floor(beat*2.));
  vec3 c=i>.86?cream:ink;
  if(i>.52&&i<.98){
    float v=glyph(p,vec2(d),h(k+floor(beat*2.)));
    c=mix(c,c.g>.5?ink:gold,v);
    if(fract(p.x*d)<.05||fract(p.y*d)<.05)c=mix(c,gold,.41);
  }
  return c;
}
vec3 bars(vec2 p){
  // Irregular horizontal run lengths, from the stagger of typewriter keys.
  float j=floor(p.y*96.);
  float x=p.x*16.+sign(h(vec2(j,22.))-.5)*crank(2.*beat)*2.;
  float n=h(vec2(j,floor(x)))+.32*h(vec2(j,floor(x*.25)));
  if(fract(p.y*96.)<.065)return gold*.86;
  return n<.71?blue:n<.96?cream:n<1.05?red:n<1.15?gold:darkgreen;
}
vec3 halftone(vec2 p,vec3 c,float s){
  vec2 k=abs(fract(p*vec2(.86,1.)*s)-.5);
  float i=smoothstep(.32,.49,max(k.x*.87,k.y));
  return mix(c*1.21,ink,i*.79);
}
float title(vec2 p,float w){
  vec2 q=p/w+vec2(.5,.2);
  if(q.x<0.||q.x>1.||q.y<0.||q.y>.4)return 0.;
  return textureLod(atlas,vec2(.5,.8)+.5*q,0.).r;
}
vec3 process(vec2 p,vec3 c){
  float y=yval(c)+.082*(tex(p*92.).r-.5);
  vec3 outInk=mix(blue*.71,darkgreen,smoothstep(.09,.2,y));
  outInk=mix(outInk,gold,smoothstep(.25,.34,y));
  outInk=mix(outInk,red,smoothstep(.345,.419,y));
  return halftone(p,mix(outInk,cream,smoothstep(.67,.84,y)),246.);
}
vec3 current(vec2 p,float x){
  vec2 bend=drag(p,x);
  vec3 c=blooms(bend*1.56);
  vec3 wet=oil(p);
  float flow=tex(bend*6.13).r;
  return mix(c,wet,.09+.82*smoothstep(.17,.59,flow));
}
