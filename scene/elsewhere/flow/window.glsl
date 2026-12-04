// A single horizon moves from the train window to the white of the eye.
vec3 vista(vec2 p,float t,float fold,float reflection){
  p.y+=.005*sin(t*2.3)+p.x*.005*cos(t*1.3);
  vec3 c=mix(sky,vellum,ramp(.37,.7,p.y)*.95);
  c=ridge(c,p,.716,-t*.213);
  if(p.y>.792){
    c=mix(teal,cobalt,.48+.26*sin(t*.494));
    vec2 z=p*vec2(53.,763.)+vec2(0,t*9.);
    float fleck=noise(z)*.6+noise(z*.267)*.4-abs(p.x-reflection)*.71;
    c=mix(c,vellum,ramp(.49,.788,fleck+.044*note));
  }
  c=mix(c,coal,flight(p-vec2(.282,.544),t,7));
  float u=mod(.35+p.x+t*.838,1.868);
  vec3 nearView=tree(c,(vec2(u,p.y)-vec2(.13,.504))/.74);
  float wire=p.y-.026*cos(u*3.36);
  if(abs(wire-.25)<.001||abs(wire-.258)<.001)nearView=mix(nearView,coal,.56);
  if(u<.012)nearView=teal*.5;
  nearView+=.045*step(.82,fract(p.x+.38*p.y-.185*t));
  return mix(nearView,c,fold);
}
float rounded(vec2 v,vec2 halfsize,float radius){
  vec2 q=abs(v)-halfsize+radius;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
}
// The glint belongs to the same tilted coordinate system as the engraved iris.
vec3 glisten(vec3 c,vec2 iris,float at){
  float dt=beat-at;
  if(dt<0.||dt>1.32)return c;
  vec2 g=abs(iris-vec2(-.077,-.048));
  float streak=exp(-8.7*g.x-136.*g.y)+exp(-125.*g.x-15.*g.y);
  return mix(c,cream,sat(streak*exp(-3.4*dt)));
}
vec4 eyeFrame(float t){
  return vec4(.49+.064*sin(.93*t)+.005*snare,.399,.941,.776);
}
vec2 pupil(vec4 frame,float look){
  return vec2((frame.x+frame.z)*.5,.534)+.242*vec2(look,-.116-.083*look);
}
vec3 journey(vec2 p,vec3 outside){
  // Unfold the map into a carriage window. Camera motion stops at full size.
  float grow=ramp(33.,36.,beat);
  vec2 lo=vec2(.024,.022),hi=vec2(.37,.546-.044*smooth01((beat-28.)*.163));
  vec2 pos=mix(.5*(lo+hi),vec2(.5,.594),grow);
  vec2 halfsize=mix(.5*(hi-lo),vec2(.441,.471),grow);
  vec2 pt=(p-pos)*vec2(.441,.471)/halfsize+vec2(.5,.594);
  float t=beat-36.;
  float tilt=ramp(38.8,43.36,beat);
  float fold=ramp(39.72,43.74,beat);
  float tuck=ramp(45.18,48.,beat);
  float leave=ramp(53.58,56.,beat);
  vec4 box=eyeFrame(beat-48.);
  float shift=.17*sin(.82*(beat-48.));
  vec2 center=mix(vec2(.637,.41),vec2(.503,.519),tilt);
  center=mix(center,pupil(box,shift),tuck);
  center=mix(center,vec2(.515,.473),leave);
  float look=shift*tuck*(1.-leave);
  float scale=mix(.441,.242,tuck);
  vec2 local=(pt-center)/scale+vec2(look,-.116-.083*look);
  vec2 iris=local-vec2(look,-.116);
  iris.y+=.083*local.x;
  float lift=blink(beat,50.04)*blink(beat,53.14);
  vec3 eye=gaze(local,lift,look,mix(sky*1.27,ochre*1.13,tuck));
  eye=glisten(glisten(eye,iris,44.),iris,48.);
  if(beat<44.){
    vec3 cover=notelet(p,coal,ochre,1984.);
    cover=mix(outside,cover,grow);
    cover=mix(cover,coal,fold);
    float win=rounded(p-pos,halfsize,.044*grow);
    float arch=max(.0,1.-local.x*local.x);
    float ly=local.y+.083*local.x;
    float lid=scale*max(abs(local.x)-1.,max(-.332*arch-ly,ly-.228*arch));
    // Bow the lintel and sill towards each other. Interpolating two
    // distances instead would create sharp corners halfway through.
    float d=win;
    if(fold>0.){
      vec2 middle=mix(pos,center+scale*vec2(0.,.116-.083*local.x-.052*arch),fold);
      vec2 extent=mix(halfsize,scale*vec2(1.,.28*arch),fold);
      float fillet=min(extent.y,.044*(1.-fold)+.105*sin(3.14159*fold));
      d=rounded(p-middle,extent,fillet);
    }
    vec3 scene=vista(pt+vec2(0,.13*fold),t,ramp(38.8,40.3,beat),center.x);
    vec2 ray=(pt-center)/scale;
    float r=length(mix(ray,iris,fold));
    float rim=mix(.265,.164,fold);
    // The lunar disc contracts to the pupil. Its illuminated edge is
    // eclipsed from the right. Radial fibres grow just outside the rim.
    float ring=ramp(40.14,42.77,beat);
    float edge=mix(rim,.386,ring);
    float dark=pow(sat((beat-41.12)/2.88),.86);
    vec3 threads=eye;
    if(lid>0.&&r<.4)
      threads=mix(coal,sky,.14+.34*tex(vec2(atan(iris.y,iris.x)*62.,r*12.)).b);
    scene=mix(scene,eye,ramp(42.,44.,beat));
    scene=mix(scene,threads,ring*ramp(edge+.009,edge-.004,r));
    float eclipse=length(iris-vec2(.45,.23)*(1.-dark));
    float light=mix(1.,ramp(rim-.004,rim+.016,eclipse),ramp(0.,.15,dark));
    vec3 disc=mix(mix(coal,eye,ramp(43.90,44.,beat)),cream,light);
    scene=mix(scene,disc,ramp(rim+.006,rim-.004,r));
    if(grow<1.){
      vec2 map=(p-pos)*(.5*(hi-lo))/halfsize+.5*(hi+lo);
      float distanceToMoon=length(pt-center)+.18*(hill(pt*11.)-.49);
      float clear=ramp(-.13,.13,1.24*grow-.18-distanceToMoon);
      scene=mix(chart(map+vec2(.007*(beat-28.),0)),scene,clear);
    }
    vec3 wall=mix(cover,eye,ramp(.57,1.,fold));
    float lip=ramp(.007,.009,d)*ramp(.019,.015,d);
    wall=mix(wall,ochre*.73,lip*grow*(1.-fold));
    eye=mix(scene,wall,ramp(-.001,.002,d));
  }
  // Landscape fragments remain above and below the lashes before the
  // entire page folds into the small colour plate among the flowers.
  float seams=ramp(41.26,44.,beat)*(1.-tuck);
  if(seams>0.){
    if(p.y<.166*seams||p.y>1.25-.402*seams){
      vec2 offset=vec2(p.x,p.y>.8?p.y-.24:p.y+.836);
      eye=mix(vista(offset,t,.18,.503),teal,p.y<.2?.56:.18);
    }
    if(p.x>1.-.19*seams&&p.y>.773)eye=chart(p);
    eye=mix(eye,vellum,.48*seams*border(p,vec4(.052,.11,.949,1.158)));
  }
  if(tuck>0.){
    vec4 frame=mix(vec4(-.014,-.015,1.014,1.265),box,tuck);
    frame+=vec4(center-pupil(box,shift),center-pupil(box,shift))*leave;
    vec3 field=pressed(p,beat-48.);
    if(inside(p,frame)){
      float band=(pt.y-center.y)/scale;
      vec3 tint=mix(russet,cobalt,ramp(.05,1.09,band))*(.5+.55*yval(field));
      field=mix(eye,tint,tuck*ramp(.255,.835,abs(band-.123)));
      field+=.047*tuck*(.46+.54*sin((p.x-p.y)*1120.));
    }
    eye=mix(field,vellum,.71*border(p,frame));
  }
  if(leave>0.){
    vec2 end=p-center+vec2(.515,.473);
    vec3 night=endpaper(end,0.);
    // Only the iris stays exposed while the dusk plate replaces the flowers.
    float r=length(pt-center);
    float swell=ramp(-.142,.142,1.34*leave-.19-r+.21*(hill(pt*9.)-.52));
    float insideIris=ramp(.09,.081,r);
    eye=mix(eye,night,swell*mix(1.,ramp(.36,.99,leave),insideIris));
  }
  return eye;
}
