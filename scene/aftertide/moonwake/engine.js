const W=1080,H=720
const canvas=document.createElement('canvas')
canvas.width=W;canvas.height=H
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true})
if(!gl)throw Error('WebGL 2 required')
const vertex=`#version 300 es
out vec2 uv;
void main(){vec2 v=vec2((gl_VertexID&1)*2,gl_VertexID&2);uv=v;gl_Position=vec4(v*2.-1.,0,1);}`
function compile(type,source){
 const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 return s
}
function program(file){
 const p=gl.createProgram()
 gl.attachShader(p,compile(gl.VERTEX_SHADER,vertex))
 gl.attachShader(p,compile(gl.FRAGMENT_SHADER,shaders['timing.glsl']+'\n'+shaders[file]))
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 gl.useProgram(p)
 for(const [n,unit] of Object.entries({vapour:0,grain:1,skyPlate:2,moonMap:3,trees:4,inked:5}))
   gl.uniform1i(gl.getUniformLocation(p,n),unit)
 return {p,time:gl.getUniformLocation(p,'t'),cue:gl.getUniformLocation(p,'cue')}
}
function texture(unit,target,wrap){
 gl.activeTexture(gl.TEXTURE0+unit)
 const tex=gl.createTexture();gl.bindTexture(target,tex)
 for(const opt of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(target,opt,gl.LINEAR)
 const dims=[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]
 if(target===gl.TEXTURE_3D)dims.push(gl.TEXTURE_WRAP_R)
 for(const dim of dims)gl.texParameteri(target,dim,wrap)
 return tex
}
function target(unit){
 const tex=texture(unit,gl.TEXTURE_2D,gl.CLAMP_TO_EDGE)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Frame target')
 return fb
}
const stages=[[program('volume.frag'),target(2)],[program('landscape.frag'),target(5)],[program('print.frag'),null]]
const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
window.prepare=({cloud,dims,noise,moon,forest,forestSize,cues})=>{
 texture(0,gl.TEXTURE_3D,gl.CLAMP_TO_EDGE)
 gl.texImage3D(gl.TEXTURE_3D,0,gl.RGB8,...dims,0,gl.RGB,gl.UNSIGNED_BYTE,unpack(cloud))
 for(const [unit,w,h,fmt,data] of [[1,256,256,gl.RED,noise],[3,2048,1024,gl.RED,moon],[4,...forestSize,gl.RGBA,forest]]){
   texture(unit,gl.TEXTURE_2D,unit===1?gl.REPEAT:gl.CLAMP_TO_EDGE)
   gl.texImage2D(gl.TEXTURE_2D,0,fmt===gl.RED?gl.R8:gl.RGBA8,w,h,0,fmt,gl.UNSIGNED_BYTE,unpack(data))
   if(unit===4){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
 }
 window.frame=n=>{
   for(const [s,fb] of stages){
     gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.useProgram(s.p)
     gl.uniform1f(s.time,n/30);gl.uniform2fv(s.cue,cues[n])
     gl.drawArrays(gl.TRIANGLES,0,3)
   }
   if(gl.getError()!==gl.NO_ERROR)throw Error('Render error at '+n)
   return canvas.toDataURL('image/jpeg',.984).split(',')[1]
 }
}
