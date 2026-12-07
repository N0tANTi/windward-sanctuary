#version 330
in vec2 st;
in float fold;
out vec4 frag;
uniform sampler2D previous;
void main(){
    vec3 a=texture(previous,st).rgb;
    float v=dot(a,vec3(.26,.58,.16));
    vec3 verso=mix(vec3(.70,.62,.55),vec3(.97,.93,.80),v);
    vec3 c=mix(a,verso,smoothstep(1.42,1.68,fold));
    c*=1.-.40*max(0.,sin(fold));
    c+=.13*exp(-abs(fold-2.02)*4.);
    frag=vec4(c,1.);
}
