out vec2 screenUV;
void main(){
  vec2 p=vec2((gl_VertexID&1)*2,gl_VertexID&2);
  screenUV=p;gl_Position=vec4(p*2.-1.,.99999,1.);
}
