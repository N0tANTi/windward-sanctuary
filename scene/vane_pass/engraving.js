// Object-space marks survive camera motion. Filter the pen strokes before
// they drop below one pixel, leaving the larger patches of ink in the distance.
export const engraving=`
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.5453);}
float field(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),
             mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);
}
float stroke(float n,float width){
  float aa=max(.0001,fwidth(n));
  return (1.-smoothstep(width,width+aa*.65,abs(fract(n+.5)-.5)))*(1.-smoothstep(.23,.60,aa));
}
vec3 etch(vec3 base,vec3 p,vec3 n,float kind,float lit){
  vec2 uv=abs(n.y)>.74?p.xz:vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
  vec3 ink=vec3(.105,.103,.145);
  float broad=field(uv*.16),tooth=field(uv*1.23);
  float scuff=field(uv*vec2(2.9,.43)+broad*2.);
  float shade=1.-lit;
  if(kind>.5&&kind<1.5){
    float strata=uv.y*.71+uv.x*.055+field(uv*vec2(.11,.21))*.83;
    float bedding=stroke(strata,.024)*smoothstep(.30,.66,broad);
    float fault=stroke(uv.x*.102+field(uv*vec2(.28,.37))*.37,.008)*smoothstep(.33,.58,tooth);
    float shale=smoothstep(.63,.69,broad+.12*(tooth-.5));
    base=mix(base,base*vec3(.79,.69,.74),shale*.66);
    base=mix(base,vec3(1.,.775,.49),stroke(strata-.055,.022)*.38);
    base=mix(base,ink,clamp(.64*bedding+.72*fault,0.,.88));
  }else if(kind>1.5){
    vec2 tile=uv*.36;
    tile+=vec2(field(tile*.46),field(tile*.58+7.))*.86;
    float split=stroke(tile.x+.45*tile.y,.013)*smoothstep(.48,.68,broad);
    float drift=field(uv*vec2(.31,.065));
    base=mix(base,base*vec3(.76,.70,.73),smoothstep(.50,.69,drift)*.54);
    base=mix(base,ink,split*.51);
  }else{
    float chip=smoothstep(.78,.84,scuff)*smoothstep(.37,.68,tooth);
    base=mix(base,mix(ink,vec3(.90,.66,.42),.55),chip*.49);
  }
  float h=stroke(uv.x*2.25+uv.y*3.35+.28*broad,.041);
  float cross=stroke(uv.x*3.47-uv.y*1.68,.032);
  float worn=smoothstep(.40,.68,scuff);
  base=mix(base,ink,worn*shade*(h*.57+cross*.23*shade));
  return base;
}`;
