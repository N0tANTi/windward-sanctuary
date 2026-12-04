// Optional screenprint treatment for the 576 x 720 film. Keep neutral type intact.
()=>{
  const soft=program(plane,`#version 300 es
precision highp float;
uniform sampler2D sheet;
out vec4 color;
float coverage(vec3 c){return smoothstep(.10,.51,c.r-max(c.g,c.b));}
void main(){
  vec2 res=vec2(textureSize(sheet,0));
  vec2 p=gl_FragCoord.xy;
  vec3 c=texture(sheet,p/res).rgb;
  float red=coverage(c),weight=0.,sum=0.;
  vec3 halo=vec3(0);
  for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){
    vec2 d=vec2(x,y);
    float w=exp(-dot(d,d)*.21);
    vec3 s=texture(sheet,(p+d+vec2(-.64,.19))/res).rgb;
    halo+=s*w;
    weight+=w;
    sum+=coverage(s)*w;
  }
  float bloom=sum/weight;
  vec3 paint=mix(c,halo/weight,.55*red);
  paint+=vec3(.44,-.16,-.12)*max(0.,bloom-red);
  color=vec4(paint,1.);
}`)
  const tex=sampler(soft,'sheet',6)
  for(const s of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,s,gl.CLAMP_TO_EDGE)
  const w=screenCanvas.width,h=screenCanvas.height
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGB8,w,h)
  film.soft=i=>{
    paint(i)
    gl.useProgram(soft);gl.activeTexture(gl.TEXTURE6)
    gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h)
    gl.drawArrays(gl.TRIANGLES,0,3)
    return screenCanvas.toDataURL('image/jpeg',.982).split(',')[1]
  }
}
