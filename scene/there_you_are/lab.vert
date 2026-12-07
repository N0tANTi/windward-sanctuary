#version 330
in vec3 pos,normal,pivot;
in vec2 texcoord;
in float slot;
uniform mat4 viewProj;
uniform float time;
out vec3 wp,wn;
out vec2 uv;
flat out int material;
void main(){
    wp=pos; wn=normal;
    float angle=pivot.z<0. ? .19*sin(time*6.+pivot.x*10.)+.045*sin(time*19.) : time*pivot.z*2.;
    float c=cos(angle),s=sin(angle);
    mat2 rot=mat2(c,s,-s,c);
    wp.xz=pivot.xy+rot*(wp.xz-pivot.xy);
    wn.xz=rot*wn.xz;
    material=int(slot+.5); uv=texcoord;
    gl_Position=viewProj*vec4(wp,1.);
}
