#version 330
in vec2 uv;
out vec4 frag;
uniform vec2 origin;
uniform vec3 colour;
uniform float age,seed,weight;
const float tau=6.2831853;
float rand(float n){return fract(sin(n*73.19+seed)*4179.83);}
float line(float d,float halfWidth){
    float aa=max(.0006,fwidth(d));
    return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(d));
}
void main(){
    vec2 q=(uv-origin)*vec2(1.777778,1.);
    float r=length(q);
    float angle=atan(q.y,q.x);
    float wave=0.;
    for(int j=0;j<3;j++){
        float t=age-float(j)*.13;
        if(t<=0.)continue;
        float radius=.085+.77*log(1.+t*1.7);
        float g=.5+.5*cos(angle*(3.+float(j))+seed+t*.58);
        float d=r-radius-.013*sin(angle*7.+t*2.)-.006*sin(angle*13.);
        wave+=line(d,.0025+.004*exp(-t*2.2))*smoothstep(.18,.69,g)*exp(-t*1.23);
    }
    float glints=0.;
    // Three depth planes of tapered moving ink streaks.
    for(int j=0;j<3;j++){
        float depth=float(j);
        float lanes=48.+depth*11.;
        float pos=fract(angle/tau+.5+.15*depth)*lanes;
        float lane=floor(pos)+depth*91.;
        float offset=(rand(lane)-.5)*.55;
        float width=.016+.086*rand(lane+33.);
        float across=(fract(pos)-.5-offset)*max(.06,r);
        float t=age-(.03+.37*rand(lane+14.));
        if(t<=0.)continue;
        float tip=t*(.30+rand(lane+4.)*1.04);
        float len=(.021+.17*rand(lane+11.))*(1.+t*.18);
        float along=(tip-r)/len;
        float brush=line(across,width*.30*clamp(along*1.7,0.,1.));
        glints+=brush*smoothstep(0.,.13,along)*(1.-smoothstep(.47,1.,along))*
                exp(-t*.69)*smoothstep(.10,.28,r);
    }
    float alpha=clamp(wave*.81+glints*1.32,0.,1.)*weight;
    frag=vec4(mix(colour,vec3(1.,.96,.83),min(glints,.81)),alpha);
}
