const get=id=>document.getElementById(id)
const screenCanvas=get('screen')
const gl=screenCanvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true})
if(!gl)throw Error('WebGL 2 required')
function program(vert,frag){
  const p=gl.createProgram()
  for(let [mode,code] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
    const s=gl.createShader(mode)
    gl.shaderSource(s,code);gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(p,s)
  }
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  return p
}
const src=id=>get(id).textContent.trim()
const geom=src('rose.vert'),depth=program(geom,'#version 300 es\nvoid main(){}')
const rose=program(geom,src('petal.frag'))
const plane=`#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID&1)*2,gl_VertexID&2);
  uv=vec2(p.x,1.-p.y);
  gl_Position=vec4(p*2.-1.,0.,1.);
}`
const shader=src('color.glsl')+'\n'
const beds=program(plane,shader+'void main(){color=vec4(garden(uv*2.-1.),1.);}')
const print=program(plane,shader+src('panels.glsl')+'\n'+src('page.frag'))
function sampler(p,name,u){
  const tex=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,tex)
  const filter=u===4?gl.NEAREST:gl.LINEAR
  for(const v of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,v,filter)
  gl.useProgram(p);gl.uniform1i(gl.getUniformLocation(p,name),u)
  return tex
}
for(let [unit,name,draw,n] of [[0,'foliage',leaves,2048],[1,'atlas',type,2048],[2,'rags',grain,512]]){
  sampler(print,name,unit)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pageTexture(n,draw))
  if(unit===1){
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  }
}
const R=location.hash==='#export'?1280:896
function target(isDepth){
  const tex=isDepth?sampler(rose,'depthMap',4):sampler(print,'corolla',3)
  const fb=gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  gl.texStorage2D(gl.TEXTURE_2D,1,isDepth?gl.DEPTH_COMPONENT24:gl.RGBA8,R,R)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,isDepth?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
  if(isDepth){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
  else{
    const rb=gl.createRenderbuffer()
    gl.bindRenderbuffer(gl.RENDERBUFFER,rb)
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,R,R)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb)
  }
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Render target unavailable')
  return fb
}
const map=target(true),plate=target(false)
const field=gl.createFramebuffer(),tileSize=R*1.5
gl.bindFramebuffer(gl.FRAMEBUFFER,field)
const fieldMap=sampler(print,'bed',5)
gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,tileSize,tileSize)
gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,fieldMap,0)
gl.useProgram(beds)
for(let [n,u] of [['foliage',0],['rags',2],['corolla',3]])gl.uniform1i(gl.getUniformLocation(beds,n),u)
let f=0
function size(w){screenCanvas.width=w;screenCanvas.height=w*5/4}
function paint(frame){
  f=Math.max(0,Math.min(N-1,Math.round(frame)))
  const b=f/20
  let petal=.79+.14*Math.sin(b*1.38)+.065*cues[f][0]
  if(b>=24&&b<32)petal=Math.min(1,.05+(b-24)*.183)
  if(b>=64)petal=.91-.13*Math.cos((b-64)*.83)
  gl.enable(gl.DEPTH_TEST);gl.viewport(0,0,R,R)
  for(const [p,fb] of [[depth,map],[rose,plate]]){
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.useProgram(p)
    gl.uniform1f(gl.getUniformLocation(p,'beat'),b)
    gl.uniform1f(gl.getUniformLocation(p,'flower'),petal)
    gl.uniform1i(gl.getUniformLocation(p,'shadow'),p===depth?1:0)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.drawArraysInstanced(gl.TRIANGLES,0,48*32*6,45)
  }
  gl.disable(gl.DEPTH_TEST)
  gl.bindFramebuffer(gl.FRAMEBUFFER,field);gl.useProgram(beds)
  gl.viewport(0,0,tileSize,tileSize)
  gl.uniform1f(gl.getUniformLocation(beds,'beat'),b)
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.viewport(0,0,screenCanvas.width,screenCanvas.height)
  gl.useProgram(print)
  gl.uniform1f(gl.getUniformLocation(print,'beat'),b)
  gl.uniform4fv(gl.getUniformLocation(print,'music'),cues[f])
  gl.drawArrays(gl.TRIANGLES,0,3)
}
window.film={size,frame(i){paint(i);return screenCanvas.toDataURL('image/jpeg',.982).split(',')[1]}}
