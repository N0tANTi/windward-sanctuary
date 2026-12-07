#version 330
in vec3 ink;
in float energy;
out vec4 frag;
void main(){
    vec2 d=gl_PointCoord*2.-1.;
    float e=max(0.,exp(-3.1*dot(d,d))-.049);
    frag=vec4(ink*energy*e,1.);
}
