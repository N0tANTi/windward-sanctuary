const canvas=document.querySelector('canvas')
const gl=canvas.getContext("webgl2",{alpha:false,antialias:false})
if(!gl)throw Error("请在开启硬件加速的 Edge 或 Chrome 中打开")
function program(v,f){
 const p=gl.createProgram()
 for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const s=gl.createShader(type)
   gl.shaderSource(s,code);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   gl.attachShader(p,s)
 }
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 const loc={}
 for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
   const name=gl.getActiveUniform(p,i).name
   loc[name]=gl.getUniformLocation(p,name)
 }
 return {p,loc}
}
const world=program(vs,fs), shadows=program(vs,depthFS),post=program(quadVS,finish), mirrored=program(vs,reflectionFS)
function tex(w,h,z=false,noise=false){
 const t=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_2D,t)
 gl.texImage2D(gl.TEXTURE_2D,0,z?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h,0,z?gl.DEPTH_COMPONENT:gl.RGBA,z?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,
   noise?Uint8Array.from({length:w*h*4},()=>rand()*256):null)
 for(const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,z?gl.NEAREST:gl.LINEAR)
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,noise?gl.REPEAT:gl.CLAMP_TO_EDGE)
 return t
}
function target(w,h,full){
 const f=gl.createFramebuffer(),depth=tex(w,h,true),c=full?tex(w,h):null
 gl.bindFramebuffer(gl.FRAMEBUFFER,f)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0)
 if(full)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,c,0)
 else {gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("无法创建深度缓冲")
 return {w,h,f,c,depth}
}
function mesh(construct){
 count=0
 const vao=gl.createVertexArray(),buf=gl.createBuffer()
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf)
 for(let i=0;i<4;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i<3?3:1,gl.FLOAT,false,48,i*12)
 }
 gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,2,gl.FLOAT,false,48,40)
 if(construct){
   construct();gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,count),gl.STATIC_DRAW)
 }
 return {vao,buf,len:count/12}
}
const fixed=mesh(()=>{architecture();forestMesh()}),mask=mesh(guardian),active=mesh()
data=new Float32Array(210000)
const noiseMap=tex(256,256,false,true),still=target(2048,2048),live=target(1536,1536)
let view,reflection,uniforms={}
function pass(dest,obj){
 gl.bindFramebuffer(gl.FRAMEBUFFER,dest?.f??null)
 gl.viewport(0,0,dest?.w??canvas.width,dest?.h??canvas.height)
 gl.clearColor(.08,.135,.139,0)
 gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
 gl.useProgram(obj.p)
 for(const [name,v] of Object.entries(uniforms)){
   let loc=obj.loc[name];if(!loc)continue
   if(v.length===3)gl.uniform3fv(loc,v)
   else if(v.length===2)gl.uniform2fv(loc,v)
   else gl.uniform1f(loc,v)
 }
 if(obj===shadows)gl.uniform1f(obj.loc.shadow,1)
 if(obj===mirrored)gl.uniform1f(obj.loc.reflected,1)
 let i=0
 for(const [key,t] of Object.entries({noiseTex:noiseMap,trees:still.depth,actors:live.depth,reflections:reflection?.c,raw:view?.c,zbuf:view?.depth})){
   if(!obj.loc[key])continue
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(obj.loc[key],i++)
 }
}
function draw(m,pr,offset=[0,0,0],turn=0){
 gl.uniform3fv(pr.loc.offset,offset);gl.uniform1f(pr.loc.turn,turn)
 gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.len)
}
gl.enable(gl.DEPTH_TEST);pass(still,shadows);draw(fixed,shadows)
function resize(){
 const ratio=min(devicePixelRatio,1920/innerWidth,1440/innerHeight)
 const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio)
 if(view&&canvas.width===w&&canvas.height===h)return
 for(const old of [view,reflection])if(old){gl.deleteFramebuffer(old.f);gl.deleteTexture(old.c);gl.deleteTexture(old.depth)}
 canvas.width=w;canvas.height=h
 const s=min(1.45,2200/w,1700/h)
 view=target(Math.round(w*s),Math.round(h*s),true)
 reflection=target(max(1,Math.round(w*.5)),max(1,Math.round(h*.5)),true)
}
function dim(s){return ease(.13,1.28,s)*(1-ease(2.46,4.45,s))}
// How far the spring's wave has travelled: one third per water ring the fox clears.
function seasonAt(s){
 return STORY.hits.reduce((v,h)=>v+ease(h,h+1.5,s),0)/3
}
function render({t,s,state,angle,pitch,span,focus,act}){
 resize()
 const eye=polar(cos(pitch),angle,sin(pitch)),right=rot(X,angle),up=cross(eye,right)
 const w=canvas.width,h=canvas.height,width=span*max(.61,w/h*9/16)
 uniforms={cutAxis:[sin(angle+.09),cos(angle+.09)],eye,right,up,focus,clock:t,omen:s,shade:dim(s),wake:ease(STORY.bloom,STORY.bloom+2.6,s),season:seasonAt(s),vanish:ease(STORY.vanish,STORY.vanish+2,s),splash:s-STORY.dive,scale:[2/width,2/width*w/h],px:[1/view.w,1/view.h]}
 const rise=ease(.98,3.67,s)
 uniforms.foxRoot=[state.x,floorY(state.x,state.z)+act.hop+act.lift,state.z]
 uniforms.foxHeading=state.dir
 uniforms.toeSplash=s-STORY.waterTouch
 const center=[0,waterY-2.02+rise*(3.43+.12*sin(s*2.73)),0]
 const turn=atan2(state.x,state.z)+.085*sin(s*1.72)
 count=0
 if(!act.hidden)fox(state.x,state.z,state.dir,state.distance,state.walk,t,act)
 for(let i=0;i<4;i++)uniforms['paw'+i]=act.hidden?[0,-10,0]:pawPositions[i]
 effects(t,s,center)
 story(t,s,center,turn,state,act)
 gl.bindBuffer(gl.ARRAY_BUFFER,active.buf)
 gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,count),gl.STREAM_DRAW)
 active.len=count/12
 for(const [dest,pr] of [[live,shadows],[reflection,mirrored],[view,world]]){
   pass(dest,pr)
   if(pr===world)draw(fixed,pr)
   if(s>1.5)draw(mask,pr,center,turn)
   draw(active,pr)
 }
 pass(null,post)
 gl.bindVertexArray(null)
 gl.drawArrays(gl.TRIANGLES,0,3)
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const at=p=>{const d=sub(p,focus);return [.5+dot(d,right)/width,.5-w/h*dot(d,up)/width]}
 return {guard:at(shift(center,0,1.82,0)),fox:at(headTop)}
}
