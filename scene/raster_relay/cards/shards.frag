#version 330
in vec2 sourceUV;
in vec3 bary;
in float light,back,opening;
out vec4 frag;
uniform sampler2D image;
uniform vec4 view;
uniform vec3 reverseInk;
void main(){
    vec2 st=view.xy+(sourceUV-vec2(.5,.43))*vec2(1.,view.w/1.7777778)/view.z;
    vec3 front=texture(image,clamp(st,.001,.999)).rgb;
    float tone=dot(front,vec3(.26,.59,.15));
    vec3 reverse=mix(vec3(.09,.06,.11),reverseInk,tone*.62+.24);
    vec3 c=mix(front,reverse,back)*light;
    vec3 width=max(fwidth(bary),vec3(.0001));
    vec3 edge=smoothstep(vec3(0.),width*1.28,bary);
    float rim=1.-min(min(edge.x,edge.y),edge.z);
    c=mix(c,vec3(.98,.87,.65),rim*opening*.90);
    frag=vec4(c,1.);
}
