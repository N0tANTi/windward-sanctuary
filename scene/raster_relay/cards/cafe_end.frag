#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2D drawing;
uniform float elapsed;

// The lid and surrounding skin share the same inverse warp. The far eye and
// the eyebrow outside the narrow feather stay on the supplied illustration.
vec2 wink(vec2 st,float amount){
    vec2 q=st*vec2(537.,760.);
    float x=(q.x-251.)/62.;
    if(x<=0.||x>=1.||amount<=0.) return st;
    float arch=sin(3.14159265*x);
    float chord=mix(197.35,199.75,x);
    float top=chord-12.45*pow(arch,1.13);
    float bottom=chord+5.20*pow(arch,.72);
    float closed=chord+2.10*arch;
    float upper=mix(top,closed-.46*arch,amount);
    float lower=mix(bottom,closed+.46*arch,amount);
    float lo=top-10.5*arch-1.,hi=bottom+11.*arch+1.;
    if(q.y<lo||q.y>hi)return st;
    if(q.y<upper)q.y=mix(lo,top,(q.y-lo)/(upper-lo));
    else if(q.y<lower)q.y=mix(top,bottom,(q.y-upper)/max(.001,lower-upper));
    else q.y=mix(bottom,hi,(q.y-lower)/(hi-lower));
    return q/vec2(537.,760.);
}

void main(){
    float settle=smoothstep(0.,1.07,elapsed);
    float width=mix(1.045,1.00,settle);
    vec2 st=vec2(.518,.260)+(uv-vec2(.562,.33))*vec2(width,width*(1448./2048.)/(16./9.));
    // The print extends just past the left trim into an unmarked pink margin.
    if(st.x<0.)st.x=-.38*st.x;
    float blink=smoothstep(.52,.65,elapsed)*(1.-smoothstep(.735,.955,elapsed));
    vec3 c=texture(drawing,wink(st,blink)).rgb;
    c=mix(c,c*vec3(1.025,.975,.945)+vec3(.016,.005,.012),.68);
    c*=1.-.067*smoothstep(.26,.96,length((uv-.50)*vec2(1.5,.9)));
    c*=1.-.10*smoothstep(1.39,1.68,elapsed);
    float paper=.92+.075*fract(sin(floor(uv.x*920.)*17.31)*4721.);
    if(uv.y<.022 || uv.y>.913)c=vec3(.112,.083,.112);
    if(abs(uv.y-.913)<.00095)c=vec3(.79,.68,.63)*paper;
    frag=vec4(clamp(c,0.,1.),1.);
}
