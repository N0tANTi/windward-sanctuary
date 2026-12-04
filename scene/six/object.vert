#version 330
in vec2 pos;
out vec2 uv;
out float light;
uniform vec2 center;
uniform float zoom,theta;
uniform vec4 pose; // x, y, angle, size
uniform vec3 joint; // hinge, bank, trailing delay
uniform int kind;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
    uv=pos;
    vec3 pt=vec3(pos-.5,0.);
    light=1.;
    if(kind==1){
        float side=sign(pt.x),w=abs(pt.x);
        float a=joint.x+side*joint.y;
        vec2 hinge=rot(a)*vec2(min(.21,w),0.);
        float tip=a+joint.z*(.42+pt.y);
        vec2 bone=hinge+rot(tip)*vec2(max(0.,w-.21),0.);
        pt.x=bone.x*side;
        pt.z=bone.y;
        light=.91+.125*cos(1.8*a+.81*side);
    }
    if(kind==2){
        float u=length(pt.xy);
        float angle=joint.x+.34-1.2*u+.12*cos(19.*pt.x);
        pt.z=u*sin(angle);
        pt.xy*=cos(angle);
        light=.84+.17*cos(angle-.58*sin(pose.z));
    }
    pt.xy/=1.-pt.z*.24;
    vec2 page=pose.xy+rot(pose.z)*pt.xy*pose.w;
    gl_Position=vec4(rot(theta)*(page-center)*zoom*.002,0.,1.);
}
