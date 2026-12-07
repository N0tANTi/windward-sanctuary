// Each pass uses the same time in seconds. The second can sample any row of the first.
const canvas=document.querySelector('canvas')
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true})
if(!gl)throw Error('WebGL 2 unavailable')
const vertex=`#version 300 es
out vec2 uv;
void main(){
  vec2 pos=vec2((gl_VertexID&1)*2,gl_VertexID&2);
  uv=pos;
  gl_Position=vec4(2.*pos-1.,0.,1.);
}`
function shader(type,source){
  const s=gl.createShader(type)
  gl.shaderSource(s,source)
  gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  return s
}
function pass(body){
  const program=gl.createProgram()
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex))
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,document.querySelector('#common').textContent+'\n'+body))
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  return program
}
function texture(unit,target,wrap){
  gl.activeTexture(gl.TEXTURE0+unit)
  const value=gl.createTexture()
  gl.bindTexture(target,value)
  for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(target,filter,gl.LINEAR)
  const dims=[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]
  if(target===gl.TEXTURE_3D)dims.push(gl.TEXTURE_WRAP_R)
  for(const dim of dims)gl.texParameteri(target,dim,wrap)
  return value
}
const volume=pass(document.querySelector('#cloud').textContent)
const finish=pass(document.querySelector('#coast').textContent)
const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
window.prepare=({data,dimensions,noise})=>{
  texture(0,gl.TEXTURE_3D,gl.CLAMP_TO_EDGE)
  gl.texImage3D(gl.TEXTURE_3D,0,gl.RGB8,...dimensions,0,gl.RGB,gl.UNSIGNED_BYTE,unpack(data))
  texture(1,gl.TEXTURE_2D,gl.REPEAT)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,unpack(noise))
  const sky=texture(2,gl.TEXTURE_2D,gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,canvas.width,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  const target=gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER,target)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,sky,0)
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Sky buffer incomplete')
  for(const program of [volume,finish]){
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program,'grain'),1)
    gl.uniform1i(gl.getUniformLocation(program,'vapour'),0)
    gl.uniform1i(gl.getUniformLocation(program,'skyPlate'),2)
  }
  window.drawFrame=n=>{
    for(const [program,framebuffer] of [[volume,target],[finish,null]]){
      gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer)
      gl.useProgram(program)
      gl.uniform1f(gl.getUniformLocation(program,'t'),n/24)
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
    return canvas.toDataURL('image/jpeg',.984).split(',')[1]
  }
}
