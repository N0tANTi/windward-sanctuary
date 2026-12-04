vec3 watch(vec2 p,float t){
  vec4 redsheet=vec4(.282-.054*sin(.4*t),.02,.975,.944);
  vec4 leaf=vec4(.057,.077,.879,1.23);
  vec3 c=coal;
  if(inside(p,redsheet)){
    c=russet*(.75+.37*noise(p*8.));
    c=mix(c,coal,.86*max(.0,yval(vine(p))-.12));
  }
  if(inside(p,leaf)){
    float drift=ramp(6.12,8.,t);
#ifdef FLOW
    drift=ramp(6.06,7.32,t);
#endif
    vec2 anchor=mix(vec2(.484,.391),vec2(.257,.456),drift);
    vec2 loc=(p-anchor)/(.199+.023*sin(t*.41)+.141*drift);
    float lift=blink(t,2.49)*blink(t,6.04);
    vec3 hue=mix(ochre,russet*1.37,ramp(5.,7.,t));
    float look=-.17+.29*smooth01((t-2.36)*3.)+.044*cos(t*1.3);
    c=gaze(loc,lift,look,hue);
    if(p.y>.55){
      float edge=.99-.38*p.x+.12*(hill(p*9.)-.47);
      if(p.y>edge)c=ridge(mix(teal,cobalt,.32),p,1.118,.09*t);
      c=tree(c,(p-vec2(-.218+.013*t,.577))/.839);
      c=mix(c,vellum,.62*flight(p-vec2(.367,.94),t,4));
    }
  }else if(p.x>.89&&p.y>.952)c=notelet(p-vec2(.888,.951),coal,vellum,1984.);
  if(p.x<.022)c=notelet(p.yx,c,sky,2738.);
  float edge=max(border(p,leaf),border(p,redsheet)*.68);
  c=mix(c,vellum,.51*edge);
  return c;
}
vec3 orchard(vec2 p,float t){
  vec2 a=p+vec2(.015*sin(.97*t+p.y*3.),.012*cos(t*.76));
  a=mix(a,vec2(.292,.421)+(a-vec2(.292,.421))*.84,ramp(2.,8.,t));
  vec3 c=sky;
  if(p.x<.588&&p.y<.843)c=tapestry(p);
  if(p.x>.35&&p.y>.642){
    c=chart(p);
    vec3 brush=vine(p*.643);
    c=mix(c,brush,ramp(.37,.638,hill(a*9.))*.455);
    c=mix(c,sky,ramp(.3,.67,hill(a*5.))*.59);
  }
  if(p.y>.691&&p.x<.47)c=tree(c,(p-vec2(-.19,.65))/.85);
  if(p.y>.814&&p.x<.27)c=sky;
  c=plate(c,a*vec2(1.11,1.26),vec2(1,0));
  c=pom(c,(a-vec2(.292,.421))/.131,t);
  c=pom(c,(a-vec2(.544,.21))/.098,t+1.);
  c=pom(c,(p-vec2(.829,.52+.023*cos(t*.95)))/.045,t);
  if(a.x<.79&&a.y>.274){
    c=roseAt(c,rot(1.)*(a-vec2(.536,.622))/.207,0);
    c=roseAt(c,rot(-.51)*(a-vec2(.365,.583))/.129,0);
    c=roseAt(c,rot(2.56)*(a-vec2(.369,.749))/.078,1);
  }
  // A trail of red and gold petals scatters over the map and into the sky.
  vec2 da=a-vec2(.56,.727);
  da.x+=.48*da.y-.024*sin(t);
  if(a.y>.69&&p.x>.307){
    float n=hill((da+vec2(0,-.022*t))*34.);
    float z=n-length(da*vec2(1.,.69))*.98;
    if(z>.319)c=mix(coal,russet,n*1.29);
    else if(z>.279)c=ochre;
  }
  if((p.x>.733&&p.y<.177)||(p.y>1.094&&p.x>.257&&p.x<.402))
    c=notelet(p-vec2(p.y<.2?.724:.257,0),coal,vellum,2491.);
  c=mix(c,coal,ruled(p,.135)*.258);
  c=mix(c,coal,flight((p-vec2(-.04,1.102))*.57,t,5));
  return c;
}
vec3 returnView(vec2 p,float t){
  vec3 c=coal;
  vec2 g=(p-vec2(.52,.493))/(.37+.046*sin(t*.7));
  c=gaze(g,blink(t,2.94),-.08+.114*sin(t*.53),sky);
  if(p.y<.168||p.y>.847){
    vec2 a=vec2(p.x,p.y>.8?p.y-.205:p.y+.92);
    c=windowView(a,t+8.,teal);
    if(p.y<.168)c=mix(c,teal,.59);
  }
  if(p.x>.799&&p.y>.631)c=chart(p);
  return mix(c,vellum,.41*border(p,vec4(.087,.107,.926,1.143)));
}
vec3 pressed(vec2 p,float t){
  float w=.42+.16*cos(t*.57);
  vec2 a=p-vec2(.44,.647);
  vec3 c=vine(a);
  c=roseAt(c,(a+vec2(.014,.209))/.349,0);
  c=roseAt(c,rot(-1.04)*(a+vec2(.37,.011))/.155,1);
  c=roseAt(c,rot(.7)*(a+vec2(.109,-.328))/.282,0);
  c=roseAt(c,(a-vec2(.561,.353))/.312,1);
  float z=yval(c);
  c=mix(coal,c*1.11,ramp(.113,.279,z));
  c=mix(c,ochre,ramp(.461,.59,z)*.54);
  float lines=.46+.54*sin((p.x-p.y)*1120.);
  c=mix(c,vec3(.833,.385,.435),.44*ramp(.31,.53,z)*ramp(.16,.45,c.r-c.b));
  c=mix(c,coal,.41*ramp(.37,.25,z));
  c=mix(c,vellum,.51*lines*z);
  if(p.x<.167&&p.y<w)c=teal;
  if(p.x>.74&&(p.x<.89||p.y>.192)&&p.y<.368)c=vellum;
  if(inside(p,vec4(.172,.647,w+.17,.961)))c=coal;
  if(p.x>w+.052&&p.y<.171&&p.x<.719)c=coal;
#ifndef FLOW
  vec4 frame=vec4(.49+.064*sin(.93*t)+.005*snare,.399,.941,.776);
  if(inside(p,frame)){
    vec3 iris=gaze((p-vec2((frame.x+frame.z)*.5,.534))/.242,
        blink(t,2.03)*blink(t,5.38),.17*sin(.82*t),ochre*1.13);
    float shadow=ramp(.19,.041,abs(p.y-.535));
    vec3 wall=mix(russet,cobalt,ramp(.519,.771,p.y))*(.52+.64*z);
    c=mix(wall,iris,shadow)+lines*.065;
  }
  c=mix(c,vellum,.84*border(p,frame));
#endif
  if(p.y>1.156)c=notelet(p,vellum,coal,1472.);
  return c;
}
vec3 endpaper(vec2 p,float t){
  float settle=1.-exp(-t*.93);
  vec3 c=coal;
  vec4 spread=vec4(.043,.031,.954,1.218);
  if(inside(p,spread)){
    float rise=.473-.093*settle;
    c=mix(cobalt,teal,p.y*.33);
    c=mix(c,vellum,ramp(.088,.086,length(p-vec2(.515,rise))));
    c=ridge(c,p,.889,.081*t);
    if(p.y>.99){
      float s=hill(vec2(p.x*42.,p.y*416.-2.*t));
      c=mix(teal*.75,sky,ramp(.33,.71,s));
    }
    c=tree(c,(p-vec2(-.33,.665))/.78);
    c=mix(c,coal,flight(p-vec2(.383,.443),t,7));
    float letter=title(p-vec2(.499,.615),.581);
    c=mix(c,vellum,letter*ramp(.19*p.x,.97+.97*p.x,t));
    if(p.x>.802&&p.y>1.05)c=chart(p);
    if(p.x>.742&&p.y<.129)c=notelet(p,coal,ochre,2440.);
    if(p.x<.233&&p.y<.093)c=russet;
  }
  return mix(c,vellum,.33*border(p,spread));
}
#ifndef FLOW
void main(){
  vec2 p=uv*shape;
  // Stagger a page turn across its columns. At the centre the reveal meets the chord.
  float h0=hill(p*14.);
  float slice=floor(p.x*4.);
  float glide=.23*sin(slice*4.19)+.63*(p.y-.625)+.086*(h0-.5);
  float change=floor(beat/4.+.5);
  if(change==4.||change==11.)glide=.72*(p.x-.5)-.21*sin(floor(p.y*4.)*2.21);
  if(change==2.)glide=.38-.854*length(p-vec2(.288,.424))+.126*(h0-.5);
  if(change==6.||change==9.)glide=.44-1.04*length(p-vec2(.55,.61))+.21*(h0-.5);
  if(change==12.||change==14.)glide=-glide;
  float cut=beat+glide;
  vec3 c;
  if(cut<8.)c=watch(p,beat);
  else if(cut<16.)c=orchard(p,beat-8.);
  else if(cut<24.)c=crossing(p,beat-16.,false);
  else if(cut<28.)c=crossing(p,beat-24.,true);
  else if(cut<36.)c=windowView(p,beat-28.,notelet(p,coal,ochre,1984.));
  else if(cut<44.)c=shore(p,beat-36.);
  else if(cut<48.)c=returnView(p,beat-44.);
  else if(cut<56.)c=pressed(p,beat-48.);
  else c=endpaper(p,max(0.,beat-56.));
  // Fleeting glints on the spine of the moving sheets.
  if(cut>7.&&cut<57.){
    float section=min(min(abs(cut-28.),abs(cut-36.)),abs(cut-44.));
    if(cut<26.||cut>45.)section=min(section,abs(mod(cut+4.,8.)-4.));
    c=mix(c,vellum,.43*ramp(.018,.001,section));
  }
  color=vec4(c,1.);
}
#endif
