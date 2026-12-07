uniform sampler2D inked;
vec3 readPlate(vec2 p){return texture(inked,clamp(p,.0001,.9999)).rgb;}
float luma(vec3 col){return dot(col,vec3(.32,.56,.12));}
void main(){
  vec2 px=gl_FragCoord.xy,stepUV=1./vec2(textureSize(inked,0));
  float fine=grainAt(px+17.)-.5;
  vec2 p=uv+stepUV*vec2(fine,grainAt(px+55.)-.5)*.93;
  float blueHour=pullback();
  // Drag the last wet, cyan impression sideways in short groups of scanlines.
  float band=grainAt(vec2(floor(px.y/5.),3.));
  p.x+=blueHour*(.0025+.014*impulse(44.,.83))*pow(band,7.)*sin(uv.y*18.+.21*t);
  vec3 c=readPlate(p);
  vec3 rim=readPlate(p+stepUV*vec2(-1.3,1.0));
  float edge=pct((luma(c)-luma(rim))*4.);
  c.r=mix(c.r,rim.r,.52);
  c.b=mix(c.b,readPlate(p+stepUV*vec2(1.17,-.6)).b,.49);
  c=clamp(c,0.,1.);
  float l=luma(c),tooth=noise(px*.37)-.5;
  float dither=(sin(dot(px,vec2(2.05,.82)))*sin(dot(px,vec2(-.77,2.11))))*.022;
  vec3 dust=vec3(fine,grainAt(px+71.)-.5,grainAt(px+113.)-.5);
  c=mix(c,vec3(.014,.025,.030),.43*(1.-smoothstep(.027,.168,l)));
  // Ink does not fill every pit in the paper. Keep some chromatic speckle in the blacks.
  c+=dust*(.055+.105*smoothstep(.04,.39,l))+(tooth*.12+dither)*(l*.59+.30);
  c+=.034*(grainAt(px+vec2(3.,7.)*floor(t*9.))-.5);
  c+=edge*blueHour*vec3(.04,.12,.15);
  c=mix(c,c*c*(3.-2.*c),.18);
  paint=vec4(clamp(c,0.,1.),1.);
}
