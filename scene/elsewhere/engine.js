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
const flowing=!!get('flow.frag')
const sheets=['panels.glsl','details.glsl','travel.glsl','page.frag']
if(flowing)sheets.push('window.glsl','flow.frag')
const world=program(plane,shader+(flowing?'#define FLOW\n':'')+sheets.map(src).join('\n'))
const print=program(plane,shader+src('ink.frag'))
function sampler(p,name,u){
  const tex=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,tex)
  const filter=u===4?gl.NEAREST:gl.LINEAR
  for(const v of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,v,filter)
  gl.useProgram(p);gl.uniform1i(gl.getUniformLocation(p,name),u)
  return tex
}
for(let [unit,name,draw,n] of [[0,'foliage',leaves,2048],[1,'atlas',layout,2048],[2,'rags',grain,512]]){
  sampler(world,name,unit)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pageTexture(n,draw))
  if(unit===1){
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  }
}
const R=896
function target(isDepth){
  const tex=isDepth?sampler(rose,'depthMap',4):sampler(world,'corolla',3)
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
const field=gl.createFramebuffer(),px=960
gl.bindFramebuffer(gl.FRAMEBUFFER,field)
const image=sampler(print,'imageMap',5)
gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,px,px*1.25)
for(let id of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,id,gl.CLAMP_TO_EDGE)
gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,image,0)
gl.uniform1i(gl.getUniformLocation(print,'rags'),2)
sampler(world,'car',6)
gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,1600,1000)
sampler(world,'etch',7)
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,engraving())
let f=0
function size(w){screenCanvas.width=w;screenCanvas.height=w*5/4}
function paint(frame){
  f=Math.max(0,Math.min(N-1,Math.round(frame)))
  const b=f/15
  let petal=.84+.122*Math.sin(b*.47)
  if(b>=47&&b<56)petal=Math.min(.97,.24+.135*(b-47))
  if(flowing&&b>=44&&b<=56)petal=Math.min(.97,.26+.116*Math.max(0,b-46))
  if(flowing?(b>=13&&b<28):(b>14&&b<34)){
    trains(b)
    gl.activeTexture(gl.TEXTURE6)
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,rail)
  }
  petal+=.013*cues[f][0]
  gl.enable(gl.DEPTH_TEST);gl.viewport(0,0,R,R)
  for(const [p,fb] of [[depth,map],[rose,plate]]){
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.useProgram(p)
    gl.uniform1f(gl.getUniformLocation(p,'beat'),b*.61)
    gl.uniform1f(gl.getUniformLocation(p,'flower'),petal)
    gl.uniform1i(gl.getUniformLocation(p,'shadow'),p===depth?1:0)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.drawArraysInstanced(gl.TRIANGLES,0,48*32*6,45)
  }
  gl.disable(gl.DEPTH_TEST)
  gl.bindFramebuffer(gl.FRAMEBUFFER,field);gl.useProgram(world)
  gl.viewport(0,0,px,px*1.25)
  gl.uniform1f(gl.getUniformLocation(world,'beat'),b)
  gl.uniform4fv(gl.getUniformLocation(world,'music'),cues[f])
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.viewport(0,0,screenCanvas.width,screenCanvas.height)
  gl.useProgram(print)
  gl.uniform1f(gl.getUniformLocation(print,'beat'),b)
  gl.uniform4fv(gl.getUniformLocation(print,'music'),cues[f])
  gl.drawArrays(gl.TRIANGLES,0,3)
}
window.film={size,frame(i){paint(i);return screenCanvas.toDataURL('image/jpeg',.982).split(',')[1]}}
