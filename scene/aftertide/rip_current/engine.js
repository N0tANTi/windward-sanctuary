const W=1080,H=648
const canvas=document.createElement('canvas')
canvas.width=W;canvas.height=H
const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true})
if(!gl)throw Error('WebGL 2 required')
function program(vs,fs){
  const p=gl.createProgram()
  for(const [type,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const s=gl.createShader(type)
    gl.shaderSource(s,shaders['common.glsl']+'\n'+shaders[code])
    gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(code+' '+gl.getShaderInfoLog(s))
    gl.attachShader(p,s)
  }
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  const u={}
  for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
    const name=gl.getActiveUniform(p,i).name
    u[name.replace('[0]','')]=gl.getUniformLocation(p,name)
  }
  return {p,u}
}
function texture(unit,wrap){
  gl.activeTexture(gl.TEXTURE0+unit)
  const tex=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,tex)
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,wrap)
  return tex
}
function target(unit){
  const tex=texture(unit,gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  const fb=gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
  const depth=gl.createRenderbuffer()
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,W,H)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer incomplete')
  return fb
}
function grid(w,h){
  const indices=new Uint32Array(w*h*6)
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
    let k=i*(h+1)+j
    indices.set([k,k+1,k+h+2,k,k+h+2,k+h+1],(i*h+j)*6)
  }
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
  return {vao,w,h,count:indices.length}
}
const stage=program('stage.vert','stage.frag'),solid=program('solid.vert','solid.frag')
const ocean=program('ocean.vert','ocean.frag'),finish=program('stage.vert','finish.frag')
const oceanGrid=grid(248,248),shapes=[grid(248,8),grid(40,28),grid(112,14),grid(8,6),grid(108,16),grid(39,6)]
const reflect=target(2),scene=target(3)
const display=document.createElement('canvas')
display.width=W;display.height=H
const ink=display.getContext('2d')
function signature(b){
  if(b<36.35)return
  const x=51,y=H*.699,k=ease(36.35,37.48,b)
  ink.save()
  ink.fillStyle='#ff713d'
  ink.fillRect(x,y-74,Math.round(k*54),4)
  ink.fillStyle='#f0e7cc'
  ink.font='bold 66px Arial'
  for(const [row,word] of ['RIP','CURRENT'].entries()){
    const base=y+row*57,move=1-ease(36.45+row*.25,37.65+row*.25,b)
    ink.save()
    ink.beginPath();ink.rect(x-3,base-51,358,54);ink.clip()
    ink.translate(x+move*23,base+move*63)
    ink.transform(1,0,-.13,.96,0,0)
    ink.fillText(word,0,0);ink.restore()
  }
  ink.restore()
}
window.prepare=({grains,cloud,width,height})=>{
  const decode=s=>Uint8Array.from(atob(s),v=>v.charCodeAt(0))
  texture(0,gl.REPEAT)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,decode(grains))
  texture(1,gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,decode(cloud))
  for(const {p,u} of [stage,solid,ocean,finish]){
    gl.useProgram(p)
    for(const [i,name] of ['noiseTex','cloudTex','refTex','sceneTex'].entries())
      gl.uniform1i(u[name]??null,i)
  }
}
function use(prog,b,ref){
  const {p,u}=prog,[eye,aim,roll,fov]=camera(b)
  gl.useProgram(p)
  gl.uniform3fv(u.eye??null,eye);gl.uniform3fv(u.aim??null,aim)
  gl.uniform1f(u.roll??null,roll);gl.uniform1f(u.beat??null,b)
  gl.uniform1f(u.aspect??null,W/H);gl.uniform1f(u.fov??null,Math.tan(fov*Math.PI/360))
  gl.uniform1f(u.mirrorPass??null,ref?1:0);gl.uniform2f(u.resolution??null,W,H)
  return u
}
function mesh(grid,u,count){
  gl.uniform2f(u.grid,grid.w,grid.h);gl.bindVertexArray(grid.vao)
  gl.drawElementsInstanced(gl.TRIANGLES,grid.count,gl.UNSIGNED_INT,0,count)
}
function objects(b,ref){
  const u=use(solid,b,ref)
  function draw(kind,p,rotation,size,rim,count=1){
    gl.uniform1i(u.kind,kind);gl.uniform1f(u.scale,size);gl.uniform1f(u.rim,rim)
    gl.uniform3fv(u.pivot,p);gl.uniform3fv(u.angles,rotation)
    mesh(kind===6?shapes[3]:shapes[kind],u,count)
  }
  if(b<20||b>=28){
    for(let i=0;i<8;i++){
      const ring=wheel(i,b)
      draw(0,ring.pos,ring.rot,ring.size,i)
      const strike=b<9?4.2+i*.28:12.16+i*.89
      if(b>=strike&&b<strike+1.07){
        draw(6,ring.pos,[0,0,strike],ring.size*(.265+.123*i),i,32)
      }
    }
  }
  const zero=[0,0,0],ball=marble(b)
  draw(1,ball,zero,b<12?.148:b<20?.20:.15,0)
  if(b>3.9&&b<29.85){
    const start=b<20?0:20
    const spacing=b>=12&&b<20?.013:.031
    const points=Array.from({length:40},(_,i)=>marble(Math.max(start,b-i*spacing))).flat()
    gl.uniform3fv(u.tail,points)
    draw(5,zero,zero,1,0,3)
  }
  if(b>=22&&b<30.4){
    draw(4,zero,zero,1,0,4);draw(3,zero,zero,1,0,432)
  }
  if(b>=28&&b<36.5)draw(2,zero,zero,1,0,14)
}
window.renderFrame=n=>{
  const b=n/15
  gl.viewport(0,0,W,H);gl.enable(gl.DEPTH_TEST)
  gl.bindFramebuffer(gl.FRAMEBUFFER,reflect);gl.clearColor(0,0,0,0)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);objects(b,true)
  gl.bindFramebuffer(gl.FRAMEBUFFER,scene);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.disable(gl.DEPTH_TEST);use(stage,b,false);gl.drawArrays(gl.TRIANGLES,0,3)
  gl.enable(gl.DEPTH_TEST);mesh(oceanGrid,use(ocean,b,false),1);objects(b,false)
  gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);use(finish,b,false);gl.drawArrays(gl.TRIANGLES,0,3)
  const error=gl.getError()
  if(error)throw Error('WebGL error '+error)
  ink.drawImage(canvas,0,0);signature(b)
  return display.toDataURL('image/jpeg',.98).split(',')[1]
}
