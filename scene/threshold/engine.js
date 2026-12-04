const get=id=>document.getElementById(id),screenCanvas=get('screen')
const gl=screenCanvas.getContext('webgl2',{alpha:false,antialias:false})
if(!gl)throw Error('Enable WebGL 2 and hardware acceleration')
const quad=`void main(){
 gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
}`
const common=get('common.glsl').textContent.trim()+'\n'
function program(name){
 const id=gl.createProgram(),u={}
 for(let [suffix,kind] of [['vert',gl.VERTEX_SHADER],['frag',gl.FRAGMENT_SHADER]]){
   const shader=gl.createShader(kind)
   gl.shaderSource(shader,common+(get(name+'.'+suffix)?.textContent||quad))
   gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(name+' '+gl.getShaderInfoLog(shader))
   gl.attachShader(id,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(id)
 if(!gl.getProgramParameter(id,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(id))
 for(let i=0;i<gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS);i++){
   let key=gl.getActiveUniform(id,i).name
   u[key]=gl.getUniformLocation(id,key)
 }
 return ()=>{
   gl.useProgram(id)
   gl.uniform1f(u.f??null,f)
   gl.uniform4fv(u.hit??null,cues[f])
   gl.uniform2f(u.res??null,screenCanvas.width,screenCanvas.height)
   return u
 }
}
const stage=program('stage'),shard=program('shard'),form=program('form'),lens=program('lens')
function texture(){
 const tex=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
 return tex
}
const letters=texture()
{
 const {out,W,H}=letterMap()
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,W,H,0,gl.RED,gl.UNSIGNED_BYTE,out)
 gl.generateMipmap(gl.TEXTURE_2D)
}
function mesh(w,h){
 const vao=gl.createVertexArray()
 const indices=new Uint32Array(w*h*6)
 for(let i=0;i<w;i++)for(let j=0;j<h;j++){
   const k=i*(h+1)+j
   indices.set([k,k+h+1,k+h+2,k,k+h+2,k+1],6*(i*h+j))
 }
 gl.bindVertexArray(vao)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
 gl.bindVertexArray(null)
 return {vao,w,h}
}
const main=mesh(384,240),stack=mesh(136,24),bead=mesh(44,32),neckMesh=mesh(196,512),shell=mesh(160,44)
const frame=gl.createFramebuffer(),depth=gl.createRenderbuffer(),plate=texture()
function size(w){
 w=Math.floor(w/16)*16
 const h=w*9/16
 screenCanvas.width=w;screenCanvas.height=h
 gl.viewport(0,0,w,h)
 gl.bindTexture(gl.TEXTURE_2D,plate)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h)
 gl.bindFramebuffer(gl.FRAMEBUFFER,frame)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,plate,0)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer incomplete')
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
}
let f=0
const full=()=>gl.drawArrays(gl.TRIANGLES,0,3)
function paint(i){
 f=Math.max(0,Math.min(N-1,Math.floor(i)))
 gl.bindFramebuffer(gl.FRAMEBUFFER,frame)
 gl.bindTexture(gl.TEXTURE_2D,letters)
 stage();full()
 let n=f>=390&&f<480?2700:f>=576&&f<624?1120:
       (f<48||f>=288&&f<366||f>=720)?732:0
 if(n){
    shard();gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)
    gl.disable(gl.BLEND)
 }
 const u=form()
 gl.enable(gl.DEPTH_TEST)
 gl.clear(gl.DEPTH_BUFFER_BIT)
 objects(f,cues[f],(type,style,r,rotate,xyz=[0,0,0])=>{
   const {vao,w,h}=[neckMesh,main,main,main,stack,stack,bead,shell][type]
   gl.bindVertexArray(vao)
   gl.uniform2f(u.grid,w,h)
   gl.uniform3fv(u.turn,rotate)
   gl.uniform4f(u.place,...xyz,r)
   gl.uniform1i(u.shape,type)
   gl.uniform1i(u.style,style)
   gl.drawElementsInstanced(gl.TRIANGLES,w*h*6,gl.UNSIGNED_INT,0,type===4?25:type===5?36:type===7?12:1)
 })
 gl.disable(gl.DEPTH_TEST)
 gl.bindVertexArray(null)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.bindTexture(gl.TEXTURE_2D,plate)
 gl.generateMipmap(gl.TEXTURE_2D)
 lens();full()
}
window.film={size,frame(i){
 paint(i)
 const error=gl.getError()
 if(error)throw Error('WebGL '+error)
 return screenCanvas.toDataURL('image/jpeg',.987).split(',')[1]
}}
