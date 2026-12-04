uniform int shape,finish;
in vec3 n,pt;
in vec2 st;
in float ao;
out vec4 outColor;
// Analytic studio environment with large strip lights and a deep horizon.
vec3 room(vec3 r){
 r.yz=spin(.20)*r.yz;
 r.xz=spin(f*.013)*r.xz;
 float h=r.y;
 vec3 color=mix(vec3(.035,.037,.064),vec3(.49,.58,.77),smoothstep(.04,.8,h));
 color+=vec3(1.,1.03,1.06)*smoothstep(.37,.49,h)*(1.-smoothstep(.59,.99,h));
 float side=atan(r.z,r.x);
 color+=mix(vec3(.055,.22,.91),vec3(.98,.265,.085),.5+.5*sin(side+.37))*exp(-abs(h+.04)*7.);
 color+=mix(vec3(.22,.4,.83),vec3(.93,.77,.61),.5+.5*r.z)*pow(max(0.,-h),1.4);
 float stripes=smoothstep(.977,.997,cos(side*4.+1.2))*smoothstep(-.64,-.46,h);
 color+=vec3(.47,.53,.58)*stripes;
 color+=bone*.52*exp(-pow(abs(h+.39)*37.,2.));
 color+=1.35*pow(max(0.,dot(r,normalize(vec3(.48,.23,-.73)))),62.);
 return color;
}
void main(){
 vec3 V=normalize(vec3(0.,0.,1490.)-pt);
 vec3 normal=normalize(n);
 if(dot(V,normal)<0.)normal=-normal;
 float edge=1.-dot(V,normal);
 float wrap=.51+.49*dot(normal,normalize(vec3(-.42,.84,.35)));
 vec3 R=reflect(-V,normal),env=room(R);
 vec3 c=env*ao;
 if(finish==1)c=env*vec3(.19,.46,1.14)*ao+.35*cobalt*wrap;
 if(finish==2)c=env*vec3(1.06,.32,.095)*ao+.52*verm*wrap;
 if(finish==3)c=bone*(.31+wrap*.70)*ao+.19*env;
 c+=.27*mix(ice,verm,.5+normal.x*.49)*edge;
 c+=pow(edge,4.)*.64;
 // Thin films add split colours in the dark reflections.
 c+=vec3(.086,.062,.097)*cos(R.y*25.+R.x*5.+vec3(0,2,4))*(.3+.7*edge);
 if(shape==2)c=mix(c,finish==1?ice:verm,(1.-smoothstep(.006,.021,abs(st.y-.42)))*.94);
 // Visible screenprint dots particularly on the shaded side.
 vec2 px=gl_FragCoord.xy*dim/res;
 float density=sat(dot(c,vec3(.34,.55,.11)));
 float w=.53*sqrt(1.-density);
 vec2 cell=fract(spin(.39)*px/3.7)-.5;
 c*=1.-.33*(1.-smoothstep(w-.14,w+.14,length(cell)));
 outColor=vec4(c,1.);
}
