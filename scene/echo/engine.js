const get=id=>document.getElementById(id)
const screenCanvas=document.querySelector('canvas'), sheet=document.createElement('canvas')
const ctx=sheet.getContext('2d',{alpha:false})
const gl=screenCanvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true})
if(!gl) throw Error('WebGL 2 required')
const program=gl.createProgram()
function compile(type,source){
  const s=gl.createShader(type)
  gl.shaderSource(s,source);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s)
}
compile(gl.VERTEX_SHADER,`#version 300 es
void main(){
  gl_Position=vec4(float((gl_VertexID&1)*4-1),float((gl_VertexID&2)*2-1),0.,1.);
}`)
compile(gl.FRAGMENT_SHADER,get('lens.frag').textContent.trim())
gl.linkProgram(program)
if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
gl.useProgram(program)
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
for(const v of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,v,gl.LINEAR)
for(const v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,v,gl.CLAMP_TO_EDGE)
const clock=gl.getUniformLocation(program,'phase')
const optic=gl.getUniformLocation(program,'lens')
let f=0, sphere
function size(w){
  screenCanvas.width=sheet.width=w
  screenCanvas.height=sheet.height=Math.round(w*9/16)
  gl.viewport(0,0,w,sheet.height)
}
function paint(index){
  f=Math.max(0,Math.min(N-1,Math.round(index)))
  const s=sheet.width/1280
  ctx.setTransform(s,0,0,s,sheet.width/2,sheet.height/2)
  ;[bass,air,tap,hit]=cues[f]
  b=(f+.49)*7/180
  sphere=[0,0,0,0]
  draw()
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,sheet)
  gl.uniform1f(clock,b)
  gl.uniform4fv(optic,sphere)
  gl.drawArrays(gl.TRIANGLES,0,3)
}
window.film={size,frame(i){paint(i);return screenCanvas.toDataURL('image/jpeg',.98).split(',')[1]}}
