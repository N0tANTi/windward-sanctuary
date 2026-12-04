// Each landscape continues outside its printed window for the travelling camera.
vec3 ridge(vec3 bg,vec2 p,float base,float offset){
  float d=p.y-base;
  if(d<-.23)return bg;
  float illum=hill(vec2(p.x*11.+offset,p.y*36.));
  for(int i=0;i<4;i++){
    float j=float(i),x=(p.x+offset*(.117+.16*j))*3.3;
    float f=hill(vec2(x,9.*j));
    float height=.32*f+.028*sin(x*3.1)-.19+j*.053;
    if(d>height){
      bg=mix(sky,teal,.28+.23*j);
      bg*=mix(1.,.41,j/3.)+.74*(illum-.5);
      if(illum>.65)bg=mix(bg,vellum,.16*j);
    }
  }
  return bg;
}
vec3 countryside(vec2 p,float t,bool away){
  float trip=t+.16*sin(t*.8);
  vec3 c;
  if(!away){
    c=cobalt*(.96+hill(p*3.2)*.158);
    float top=.279-.016*sin(trip*.81);
    if(p.x>.674&&p.y<top){
      c=notelet(p-vec2(.657,0),coal,ochre,1884.);
      if(p.y>.11)c=mix(c,coal,.79);
    }
    if(p.y>.818&&p.x<.301+.044*sin(trip*.53)&&p.y<1.16){
      c=ridge(lilac,p,.93,trip*.32);
      c=plate(c,vec2(p.x*2.5+.24*sin(t*.56),(p.y-.94)*4.4),vec2(0,1));
      c=tree(c,(p-vec2(-.13,1.04))*2.54);
    }
    if(p.x>.764&&p.y>.924)c=notelet(p,cobalt,vellum,1842.);
    if(p.x>.944&&p.y>1.03)c=chart(p);
    c=mix(c,vellum,.83*flight(p-vec2(.093,.475),t,5));
  }else{
    float d=.542+.033*sin(t*.67);
    c=lilac;
    if(p.x>d)c=p.y>.424?russet:notelet(p-vec2(d,0),coal,mix(vellum,russet,.57),2122.);
    if(abs(p.x-d)<.004)c=mix(sky,c,.31);
    c=mix(c,vellum,.94*ramp(.061,.059,length(p-vec2(.37,.413-.009*t))));
    c=ridge(c,p,.617,.08*t);
    if(p.y>.35)c=plate(c,vec2((p.x+.056+.02*t)*2.48,(p.y-.339)*2.5),vec2(0,1));
    if(p.y>.59){
      vec2 ground=vec2(3.*(p.x-.5),.57)/max(.045,p.y-.58)+vec2(0,t*.55);
      float s=hill(ground*3.);
      if(p.y>.667+.133*(s-.45)+abs(p.x-.503)*.3){
        c=mix(mix(vellum,sky,.33),lilac,s*.44);
        if(s>.627)c=mix(c,coal,min((s-.63)*4.,.53));
        c+=.153*(noise(ground*136.)-.5);
      }else if(p.y>.669){
        c=mix(c,teal,s);
        if(s>.652)c=russet*1.04;
      }
    }
  }
  return c;
}
vec3 track(vec3 c,vec2 p,bool away){
  vec2 pt=p+stain(p*1.4)*.0021;
  vec4 a=texture(car,vec2((sat(pt.x)*.998+.001+(away?1.:0.))*.5,sat(pt.y*.8)*.998+.001));
  // The distant end of the printed track recedes into atmospheric colour.
  float haze=away?ramp(.775,.608,p.y)*.73:ramp(.378,.282,p.y)*.41;
  vec3 paint=a.rgb*(.89+.2*noise(pt*411.));
  c=mix(c,mix(paint,away?lilac:cobalt,haze),a.a);
  return c;
}
vec3 crossing(vec2 p,float t,bool away){
  vec3 c=track(countryside(p,t,away),p,away);
  if(!away&&p.x<.285&&p.y>1.073)c=mix(c,notelet(p,coal,vellum,1982.),.57);
  return c;
}
vec3 windowView(vec2 p,float t,vec3 back){
  p.y+=.006*sin(t*2.3)+p.x*.006*cos(t*1.3);
  vec3 c=mix(sky,vellum,ramp(.37,.7,p.y)*.95);
  c=mix(c,cream,ramp(.119,.114,length(p-vec2(.637,.41))));
  c=ridge(c,p,.716,-t*.213);
  if(p.y>.792){
    c=mix(teal,cobalt,.48+.26*sin(t*.494));
    vec2 z=p*vec2(53.,763.)+vec2(0,t*9.);
    float fleck=noise(z)*.6+noise(z*.267)*.4-abs(p.x-.637)*.71;
    c=mix(c,vellum,ramp(.49,.788,fleck+.044*note));
  }
  c=mix(c,coal,flight(p-vec2(.328,.546),t,7));
  // Near objects pass much faster than the ridge or the reflected sun.
  float u=mod(.35+p.x+t*.838,1.868);
  c=tree(c,(vec2(u,p.y)-vec2(.13,.472))/.74);
  float wire=p.y-.026*cos(u*3.36);
  if(abs(wire-.339)<.001||abs(wire-.348)<.001)c=mix(c,coal,.65);
  if(u<.012)c=teal*.5;
  c+=.059*step(.82,fract(p.x+.38*p.y-.185*t));
  // Rounded edge of a railway window inset in the sheet.
  vec2 q=abs(p-vec2(.5,.594))-vec2(.397,.427);
  float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.044;
  if(d>0.)return d<.008?coal:d<.017?ochre*.73:back;
  return c;
}
vec3 shore(vec2 p,float t){
  float time=t*.57;
  vec2 q=p+stain(p*1.7)*.009;
  // Tidal lines advance, fragment into foam, and retreat from the ochre bank.
  float sand=.904+.28*q.x+.047*sin(4.38*q.x+.5);
#ifdef FLOW
  sand+=.40*(1.-ramp(24.71,27.36,beat));
#endif
  float sea=q.y-sand+.028*cos(time*3.2+4.*q.x);
  float grit=hill(q*71.);
  float foam=hill(vec2(q.x*31.,q.y*102.-time*2.91));
  float riv=.934-.628*q.y+.043*sin(21.*q.y+1.3)+.022*sin(38.*q.y)
            +.085*(hill(q*9.)-.5);
  float width=.009+.07*pow(max(.0,q.y),2.)+.027*foam+.285*ramp(.646,.84,q.y);
#ifdef FLOW
  // Invert the perspective in rail.js at every scanline. The two edges
  // move with the banks, while sleepers and water share a cross section.
  float g=ramp(22.,28.,beat);
  float sway=sin((beat-16.)*.52);
  float y=mix(p.y,.326+.686*p.y,g);
  float invD=(y-.234-.017*sway)/12.95;
  float x=.805+(-18.5-.74*sway+199.*invD)*invD;
  float w=max(.012,3.35*.93*invD);
  float settleBank=ramp(.45,1.,g);
  float meander=.934-.628*p.y+.043*sin(21.*p.y+1.3)+.022*sin(38.*p.y);
  float mid=mix(x,mix(meander,riv+p.x-q.x,settleBank),g);
  float breadth=mix(w,width,g*g);
  float lateral=(p.x-mid)/breadth;
  float lum=abs(lateral);
#else
  float lum=abs(riv-q.x)/width;
#endif
  vec3 c=coal;
  if(lum<1.1||q.y>.791){
    c=mix(teal*.436,cobalt,.216+1.16*foam);
    float light=.65*foam+.33*grit;
    if(q.y>.81){
      float line=pow(.5+.5*cos(116.*sea-time*2.1+8.*foam),4.);
      light+=.144*line+.19*ramp(.081,.0,abs(sea+.018));
    }else light+=.111*sin(78.*q.y-4.1*time)+.11*(1.-lum);
#ifdef FLOW
    // The downbeat lights a crest, which then moves towards the shore.
    float strike=beat-24.;
    if(strike>=0.)light+=.17*exp(-2.13*strike)*ramp(.32,.0,abs(q.y-.61-strike*.6));
    float dt=beat-28.;
    if(dt>=0.) light+=.23*exp(-dt*1.94)*ramp(.168,0.,abs(q.y-.694-dt*.43));
#endif
    c=mix(c,sky,ramp(.591,.756,light));c=mix(c,vellum,ramp(.71,.83,light));
    if(q.y<.791)c=mix(c,coal,ramp(.74,1.1,lum));
    if(sea>0.){
      c=mix(coal,russet,max(.0,grit-.08)*1.37+.22+.094*p.y);
      c*=.54+.46*ramp(0.,.045,sea);
      float shade=dot(p-vec2(.47,1.11),vec2(.258,1.));
      float castShadow=.55*ramp(.015,.428,p.x);
#ifdef FLOW
      castShadow*=ramp(26.,28.,beat);
#endif
      if(abs(shade)<.018&&p.x<.473)c*=1.-castShadow;
    }
  }
  float settle=smooth01(t*.163);
  vec4 map=vec4(.024,.022,.37,.546-.044*settle);
#ifdef FLOW
  if(g<1.){
    vec3 country=countryside(p,beat-16.,false);
    if(p.x<.285&&p.y>1.073)country=mix(country,notelet(p,coal,vellum,1982.),.57);
    vec3 bed=mix(country,c,ramp(.03,.9,g));
    vec2 xy=vec2(x+lateral*w,y);
    if(xy.x>0.&&xy.x<1.) bed=track(bed,xy,false);
    // First a submerged stripe between the rails, then the outer parapets.
    float fill=1.40*g-.195+.061*p.y+.17*(foam-.5);
    float wet=ramp(fill+.095,fill-.095,lum)*ramp(.279,.345,y);
    c=mix(bed,c,max(wet,ramp(.60,.99,g)));
  }
  vec3 bare=c;
  map.z=mix(.024,map.z,ramp(24.4,27.1,beat));
#endif
  if(inside(p,map))c=chart(p+vec2(.007*t,0.));
  c=mix(c,vellum,.35*border(p,map));
  if(p.x>.638&&p.y<.068)c=notelet(p-vec2(.64,0),c,vellum,2052.);
  if(p.y>1.19&&p.x<.381)c=notelet(p,c,vellum,1882.);
#ifdef FLOW
  c=mix(bare,c,ramp(24.33,25.53,beat)*(1.-step(33.,beat)));
  bare=c;
#endif
  float size=.505-.043*settle;
  vec2 body=(p-vec2(.475,1.101))/size+vec2(.482,.9);
  body.x+=.014*sin(t*2.18+body.y*18.)*exp(-185.*pow(abs(body.y-.545),2.));
  c=plate(c,body,vec2(1));
  c=mix(c,vellum,.71*flight(p-vec2(.268,.664),t,7));
  c=mix(c,vellum,ruled(p+vec2(.186,.017),.608)*.126);
#ifdef FLOW
  c=mix(bare,c,ramp(26.,28.,beat));
#endif
  return c;
}
