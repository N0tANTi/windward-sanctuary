uniform vec2 grid;
out vec3 waterPos;
void main(){
  int row=int(grid.y)+1;
  vec2 coord=vec2(gl_VertexID/row,gl_VertexID%row)/grid*2.-1.;
  vec2 extent=coord*(4.8+66.*coord*coord);
  vec2 xz=vec2(eye.x*.57,eye.z*.91)+extent;
  waterPos=vec3(xz.x,waveHeight(xz),xz.y);
  gl_Position=projectPoint(waterPos);
}
