in vec3 rgb;
in vec2 q;
flat in float radius,stretch,opacity;
out vec4 outColor;
void main(){
 float d=length(vec2(max(0.,abs(q.x)-stretch),q.y));
 float coverage=clamp(.5+(radius-d)*res.x/960.,0.,1.);
 outColor=vec4(rgb,coverage*opacity);
}
