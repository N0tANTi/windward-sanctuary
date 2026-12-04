const gl=screenCanvas.getContext('webgl2',{alpha:false,antialias:false})
if(!gl)throw Error('需要 WebGL 2，请开启浏览器硬件加速')
const program=gl.createProgram()
function shader(kind,code){
 const s=gl.createShader(kind)
 gl.shaderSource(s,code);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 gl.attachShader(program,s)
}
shader(gl.VERTEX_SHADER,`#version 300 es
void main(){
 gl_Position=vec4(gl_VertexID==1 ? 3. : -1., gl_VertexID==2 ? 3. : -1.,0.,1.);
}`)
shader(gl.FRAGMENT_SHADER,document.querySelector('#film').textContent.trim())
gl.linkProgram(program)
if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
gl.useProgram(program)
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
const uniforms=['frame','focus','edge','rough'].map(n=>gl.getUniformLocation(program,n))
const cuts=window.story?.cuts ?? [
 [0,opening],[48,change],[93,profile],[152,ring],[200,camera],
 [220,ring],[237,book],[253,ring],[265,music],[285,ring],[302,scatter],
 [332,hand],[382,love],[414,finale]
]
function size(width){
 art.width=screenCanvas.width=width
 art.height=screenCanvas.height=width*H/W
 gl.viewport(0,0,width,width*H/W)
}
function paint(i){
 f=Math.max(0,Math.min(N-1,i))
 blur=.32;vignette=0;rough=.15
 ctx.setTransform(art.width/W,0,0,art.width/W,0,0)
 ctx.save()
 cuts.findLast(([n])=>n<=f)[1]()
 ctx.restore()
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art)
 gl.generateMipmap(gl.TEXTURE_2D)
 ;[f,blur*1.8,vignette,rough].forEach((v,j)=>gl.uniform1f(uniforms[j],v))
 gl.drawArrays(gl.TRIANGLES,0,3)
}
window.film={size,frame(i){
 paint(i)
 const err=gl.getError()
 if(err)throw Error('WebGL '+err)
 return screenCanvas.toDataURL('image/jpeg',.977).split(',')[1]
}}
if(location.hash!=='#export'){
 const q=id=>document.getElementById(id)
 const sound=q('audio'),play=q('play'),seek=q('seek')
 seek.max=N-1
 const hasAudio=sound.hasAttribute('src')
 let playing=false,base=0
 q('mute').hidden=!hasAudio
 function display(i){
  paint(i);seek.value=f;q('counter').textContent=String(f+1).padStart(3,'0')+' / '+N
 }
 function jump(i){
  display(i);base=performance.now()-f*1000/FPS
  if(hasAudio)sound.currentTime=f/FPS
 }
 function setPlay(v){
   playing=v;play.textContent=v?'暂停':'播放'
   if(v){
    jump(f>=N-1?0:f)
    if(hasAudio)sound.play().catch(()=>setPlay(false))
   }else sound.pause()
 }
 function tick(){
   if(playing){
    const sec=hasAudio?sound.currentTime:(performance.now()-base)/1000
    const i=Math.min(N-1,Math.floor(sec*FPS+.00001))
    if(i!==f)display(i)
    if(hasAudio?sound.ended:sec>=N/FPS){display(N-1);setPlay(false)}
   }
   requestAnimationFrame(tick)
 }
 function resize(){
  size(Math.min(1920,Math.max(640,Math.ceil(screenCanvas.clientWidth*devicePixelRatio/4)*4)))
  display(f||0)
 }
 onresize=resize
 play.onclick=screenCanvas.onclick=()=>setPlay(!playing)
 seek.oninput=()=>jump(+seek.value)
 q('mute').onclick=()=>{sound.muted=!sound.muted;q('mute').textContent=sound.muted?'开声':'静音'}
 q('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 onkeydown=e=>{
  if(e.code==='Space')play.click()
  else if(e.code==='ArrowRight'||e.code==='ArrowLeft'){setPlay(false);jump(f+(e.code==='ArrowRight'?1:-1))}
  else if(e.code==='Home')jump(0)
  else if(e.code==='KeyF')q('full').click()
  else if(e.code==='KeyM')q('mute').click()
  else return
  e.preventDefault()
 }
 resize();tick()
}
