#version 330
in vec2 pos;
out vec2 st;
out float fold;
uniform float progress,lean;
void main(){
    st=pos;
    vec2 ratio=vec2(1.77778,1.);
    vec2 n=normalize(vec2(1.,lean)),q=pos*ratio;
    float front=mix(2.10,-.63,progress);
    float d=max(0.,dot(q,n)-front),rad=.15;
    float angle=min(3.14159265,d/rad);
    float rolled=rad*sin(angle)-max(0.,d-rad*3.14159265);
    q+=(rolled-d)*n;
    float z=rad*(1.-cos(angle));
    q=(q-.5*ratio)/(1.-z*.42)+.5*ratio;
    gl_Position=vec4(q/ratio*2.-1.,.42-z,1.);
    fold=angle;
}
