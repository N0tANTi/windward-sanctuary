in vec2 q;
flat in vec3 rgb;
flat in float light,spike;
out vec4 color;
void main(){
 float r=spike>.5?dot(sqrt(abs(q)),vec2(.85)):dot(abs(q),vec2(.81));
 color=vec4(rgb,light*sat((1.-r)*3.));
}
