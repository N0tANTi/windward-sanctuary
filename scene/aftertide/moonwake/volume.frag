uniform sampler3D vapour;
void main(){
  vec2 p=uv*vec2(aspect,1.);
  float close=lift(),late=dusk();
  // Zoom changes the depth-dependent parallax as the eye enters the cumulus.
  float zoom=.85+.54*close-.42*late+.035*sin(t*.47);
  vec2 wind=vec2(.033*sin(t*.53)+.018*t,.025*sin(t*.73));
  vec2 pos=mix(vec2(.804,.479),vec2(.40,.127),close);
  pos=mix(pos,vec2(.71,.432),late);
  pos+=vec2(-.18,.044)*pullback();
  vec2 local=(p-pos)/zoom+vec2(.52,.038);
  vec3 shadow=mix(vec3(.015,.054,.075),vec3(.135,.328,.377),close);
  vec3 middle=mix(vec3(.73,.178,.031),vec3(.64,.726,.695),close);
  vec3 lit=mix(vec3(1.38,.51,.06),vec3(1.22,1.17,1.05),close);
  shadow=mix(shadow,vec3(.016,.043,.049),late);
  middle=mix(middle,mix(vec3(.28,.337,.337),vec3(.047,.38,.42),pullback()),late);
  lit=mix(lit,mix(vec3(.92,.71,.44),vec3(.39,.756,.78),pullback()),late);
  vec3 col=vec3(0);float alpha=0.;
  for(int i=0;i<64;i++){
    float z=1.-(float(i)+.5)/64.;
    vec2 q=local;
    q.x+=wind.x+.11*(z-.5)*sin(.24*t)+.026*sin(8.*z+.94*t+2.*q.y);
    q.y+=wind.y+.021*cos(q.x*5.+z*2.+.85*t);
    float curl=(.55+.86*move(3.7,10.))*(1.-close);
    vec2 d=q-vec2(.62,.233);
    q=vec2(.62,.233)+rotate(curl*exp(-dot(d,d)*18.))*d;
    // A crosswind rolls the exposed edge of the tower; the back stays in shadow.
    vec2 ed=q-vec2(.99,.38);
    q=vec2(.99,.38)+rotate(.84*sin(b()*.32)*exp(-dot(ed,ed)*34.)*(.22+.78*z))*ed;
    vec3 at=vec3((q.x+.18)/1.56,q.y/.701,z);
    if(any(lessThan(at.xy,vec2(0.)))||any(greaterThan(at.xy,vec2(1.))))continue;
    vec3 sampleCloud=texture(vapour,at).rgb;
    // A lower cloud deck accumulates against the hills when the tower rises.
    vec2 baseUV=vec2((p.x+.11+.03*t)/1.76,(p.y-horizon()+.022)/.285);
    if(close>.001&&baseUV.y>.003&&baseUV.y<.99){
      vec3 bank=texture(vapour,vec3(fract(.84-baseUV.x+.08*z),baseUV.y,z)).rgb;
      if(bank.r*close>sampleCloud.r)sampleCloud=vec3(bank.r*close,bank.g*.82,bank.b);
    }
    float a=1.-exp(-sampleCloud.r*.43);
    if(a<.002)continue;
    float light=pct(sampleCloud.g*(.30+.97*sampleCloud.b));
    vec3 pigment=mix(shadow,middle,pow(light,.74));
    pigment=mix(pigment,lit,pow(light,3.05));
    col+=(1.-alpha)*a*pigment*(.86+.14*z);
    alpha+=(1.-alpha)*a;
    if(alpha>.996)break;
  }
  paint=vec4(col,alpha);
}
