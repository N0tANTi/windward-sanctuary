in vec2 screenUV;
out vec4 pixel;
void main(){
  vec2 p=screenUV*2.-1.;
  vec3 ray=normalize(basis()*vec3(p.x*fov*aspect,p.y*fov,1.));
  vec3 c=daylight(ray);
  float az=atan(ray.x,-ray.z);
  float land=.018+.05*fbm(vec2(az*14.,7.2))+.021*sin(az*8.+1.);
  if(ray.y<land){
    float bushes=fbm(vec2(az*131.,ray.y*466.));
    c=mix(coal,vec3(.246,.253,.16),.14+.67*pow(bushes,2.));
    if(ray.y<.002)c=vec3(.09,.247,.256);
  }
  pixel=vec4(c,1.);
}
