uniform sampler2D imageMap;
vec3 layer(vec2 q){return texture(imageMap,vec2(q.x,1.-q.y)).rgb;}
void main(){
  vec2 p=uv*shape;
  vec3 n=tex(p*852.)-.5;
  vec2 point=uv+(stain(p)*.0018+n.xy*.0027)/shape;
  vec3 c=layer(point);
  vec3 bleed=vec3(0.);
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
    bleed+=layer(point+vec2(i,j)*.002/shape)/9.;
  c=mix(c,bleed,.31);
  c.r=mix(c.r,layer(point-vec2(.0016,.00055)).r,.4);
  // Pinholes, flecking and a fine screen break up the edge of the ink.
  float l=yval(c);
  float pulp=tex(p*332.).b-.5;
  float tooth=tex(p*46.).g-.5;
  float fiber=tex(rot(.37)*p*vec2(683.,148.)).r-.5;
  c+=(n.z*.155+pulp*.082+tooth*.038+fiber*.039)*min(.97,l*1.72+.21);
  c=mix(c,cream,.37*step(.997,h(p*1003.))*step(.57,tex(p*27.).b));
  float sc=dot(p,vec2(-.27,1.));
  c+=step(.9974,fract(sc*6.6))*smoothstep(.51,.78,tex(p*9.).g)*.25;
  c+=.047*(h(p*1647.+floor(beat*4.))-.5);
  c=mix(vec3(.038,.038,.047),c,.937);
  float vermilion=smoothstep(.24,.69,c.r-max(c.g,c.b));
  c=mix(c,vec3(.533,.205,.177),.17*vermilion);
  color=vec4(c,1.);
}
