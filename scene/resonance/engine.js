const screenCanvas=document.querySelector('#screen')
const gl=screenCanvas.getContext('webgl2',{alpha:false,antialias:false})
if(!gl)throw Error('请在支持 WebGL 2 的浏览器中打开并启用硬件加速')
const N=600,FPS=24,POINTS=32768
const get=id=>document.getElementById(id)
const common=get('common.glsl').textContent.trim()+'\n'
const quad=`void main(){
 gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
}`
function program(name){
 const id=gl.createProgram()
 for(let [mode,src] of [[gl.VERTEX_SHADER,get(name+'.vert')?.textContent||quad],
                         [gl.FRAGMENT_SHADER,get(name+'.frag').textContent]]){
   const s=gl.createShader(mode)
   gl.shaderSource(s,common+src)
   gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(name+' '+gl.getShaderInfoLog(s))
   gl.attachShader(id,s);gl.deleteShader(s)
 }
 gl.linkProgram(id)
 if(!gl.getProgramParameter(id,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(id))
 const u={}
 for(let j=0;j<gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS);j++){
   let n=gl.getActiveUniform(id,j).name
   u[n]=gl.getUniformLocation(id,n)
 }
 return ()=>{
   gl.useProgram(id)
   if(u.f)gl.uniform1f(u.f,f)
   if(u.level)gl.uniform2fv(u.level,levels[f]??[.25,.2])
   if(u.res)gl.uniform2f(u.res,screenCanvas.width,screenCanvas.height)
   return u
 }
}
const field=program('field'),motes=program('motes'),metal=program('metal'),finish=program('finish')
function texture(){
 const tex=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
 return tex
}
function buffer(which,data){
 gl.bindBuffer(which,gl.createBuffer());gl.bufferData(which,data,gl.STATIC_DRAW)
}
const particleVAO=gl.createVertexArray(),meshVAO=gl.createVertexArray()
const atlasTexture=texture()
{
 const letters=makeType()
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,letters)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.bindVertexArray(particleVAO)
 buffer(gl.ARRAY_BUFFER,targets(letters,POINTS))
 gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0)
 gl.enableVertexAttribArray(0)
 gl.vertexAttribDivisor(0,1)
}
const faceCount=512*96*6
{
 const indices=new Uint16Array(faceCount)
 for(let i=0;i<512;i++)for(let j=0;j<96;j++){
   const k=i*97+j
   indices.set([k,k+97,k+98,k,k+98,k+1],6*(i*96+j))
 }
 gl.bindVertexArray(meshVAO)
 buffer(gl.ELEMENT_ARRAY_BUFFER,indices)
 gl.bindVertexArray(null)
}
const frame=gl.createFramebuffer(),z=gl.createRenderbuffer(),plateTex=texture()
function size(w){
 const h=w*3/4
 screenCanvas.width=w;screenCanvas.height=h
 gl.viewport(0,0,w,h)
 gl.bindTexture(gl.TEXTURE_2D,plateTex)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.bindRenderbuffer(gl.RENDERBUFFER,z)
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h)
 gl.bindFramebuffer(gl.FRAMEBUFFER,frame)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,plateTex,0)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z)
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer incomplete')
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
}
let f=0
const full=()=>gl.drawArrays(gl.TRIANGLES,0,3)
function paint(i){
 f=Math.max(0,Math.min(N-1,Math.floor(i)))
 gl.bindFramebuffer(gl.FRAMEBUFFER,frame)
 gl.bindTexture(gl.TEXTURE_2D,atlasTexture)
 field();full()
 if(f>=36&&f<144 || f>=288&&f<375 || f>=384&&f<444){
  motes()
  gl.bindVertexArray(particleVAO)
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,POINTS)
  gl.disable(gl.BLEND)
 }
 if(f>=144&&f<312){
  const u=metal()
  gl.bindVertexArray(meshVAO)
  gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT)
  sculpture(f,(shape,mat,x,y,z,r,a,b,c,p)=>{
    gl.uniform4f(u.placement,x,y,z,r)
    gl.uniform3f(u.angles,a,b,c)
    gl.uniform1i(u.shape,shape)
    gl.uniform1i(u.finish,mat)
    gl.uniform1f(u.phase,p)
    gl.drawElements(gl.TRIANGLES,faceCount,gl.UNSIGNED_SHORT,0)
  })
  gl.disable(gl.DEPTH_TEST)
 }
 gl.bindVertexArray(null)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.bindTexture(gl.TEXTURE_2D,plateTex)
 gl.generateMipmap(gl.TEXTURE_2D)
 finish();full()
}
window.film={size,frame(i){
 paint(i)
 let error=gl.getError()
 if(error)throw Error('WebGL '+error)
 return screenCanvas.toDataURL('image/jpeg',.983).split(',')[1]
}}
