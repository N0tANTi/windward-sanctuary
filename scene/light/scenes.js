// Function declarations are hoisted. The shared renderer reads this score.
window.story={count:552,cuts:[
 [0,question],[48,street],[93,daughter],[152,orbit],[198,detail],
 [219,orbit],[230,detail],[251,orbit],[263,detail],[285,message],
 [339,switchOn],[396,reply],[410,mother],[463,home]
]}
const deep='#111222',orange='#f45126',yellow='#ffcc48',ice='#83daff'
const pane=()=>'pane'+Math.round(2+1.9*Math.sin(f*.168))
function han(s,x,y,h,c=black,space=0,weight=.025){
 ctx.save()
 ctx.font='bold 100px "Microsoft YaHei", "PingFang SC", sans-serif'
 ctx.textAlign='center'
 // Consistent baseline, including punctuation and isolated narrow strokes.
 let m=ctx.measureText('回')
 local(x,y,0,h/100,h/100,()=>{
   ctx.fillStyle=c;ctx.strokeStyle=c;ctx.lineWidth=100*weight;ctx.lineJoin='round'
   let pos=-(s.length-1)*(100+space*100/h)/2
   for(let ch of s){
    let dy=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
    if(weight)ctx.strokeText(ch,pos,dy)
    ctx.fillText(ch,pos,dy);pos+=100+space*100/h
   }
 })
 ctx.restore()
}
const outline=[
 [[-108,-96],[-100,-23],[-94,100],[-97,66]],
 [[-121,-77],[-54,-88],[63,-99],[111,-101],[107,-51],[96,73],[94,105]],
 [[-101,91],[-11,81],[112,78],[73,79]]
]
const inset=[
 [[-44,-42],[-39,0],[-37,43]],
 [[-47,-31],[16,-40],[42,-39],[37,37]],
 [[-41,34],[-15,31],[44,29]]
]
function write(strokes,progress,c=black){
 strokes.forEach((pts,i)=>{
  const k=clamp(progress*3-i)
  if(!k)return
  for(let j=0;j<5;j++){
   let path=pts.map(([x,y],n)=>[x+(rand(n+39*j)-.52)*12,y+(rand(n+i+j*7)-.5)*9])
   brush(path,j===1?10:2+j*.4,c,0,k,i+j)
  }
 })
}
function specks(x,y,w,h,c,count=12,seed=0){
 for(let i=0;i<count;i++){
  const n=i+seed, Y=(rand(n*32)-f*.002*(1+rand(n))+10)%1
  const life=Math.sin(Math.PI*Y)
  alpha(life,()=>dot(c,x+(rand(n)-.5)*w,y+(Y-.5)*h,(1+rand(i)*.8)*life,life*2,rand(i)*5))
 }
}
function rays(x,y,t,c){
 for(let j=0;j<14;j++){
  const r=(.1+rand(j+9))*(85+350*t)
  local(x,y,j*137,1,1,()=>dot(c,r,0,(1-t)*(8+rand(j)*39),2.2*(1-t)))
 }
}
function lit(x,y,w,halo=1){
 alpha(halo,()=>{
  wash(x,y,w*1.88,w*1.85,'#ffe185','#fb702873','#e2232818','#bf102a00')
  glow(x,y,w*.82,w*.75,'#ffa02b')
 })
 icon(pane(),x,y,w)
 alpha(halo*.3,()=>{
  ctx.globalCompositeOperation='lighter';glow(x,y,w,w,'#f27b1a')
 })
}
function question(){
 rect(paper);vignette=.08
 if(f<6){
  local(320,240,-2,1.13,1.13,()=>{
   write(outline,1);write(inset,1)
   brush([[-114,44],[-12,35],[59,26],[4,27],[130,6]],1.2,orange,0,u(-3,4))
  })
 }else if(f<21){
  const color=f===6?red:f===7?yellow:paper
  rect(color)
  let x=key(6,336,9,320,12,312,14,38,16,-74,19,-114,20,-165)
  for(let y of [171,306])for(let i=-1;i<17;i++)rect(black,i*44+x%44,y,18,1.35)
  local(x,237,-.7,1,f===6?3:f===7?1.38:1,()=>{
    han('还要走',0,0,153,black,1,.05)
    han('多远',400,0,150,black,0,.044)
    brush([[214,85],[548,58],[481,77],[585,74]],7,red,0,u(13,17))
    if(f<16)rect(black,247, -70,311,141)
  })
  blur=f===14?1.5:.27
 }else{
  let k=key(21,3.1,23,.96,26,1)
  local(320,240,0,k,k,()=>{
   han('还要走多远，才到家？',7,0,34,black,1)
   if(f<26)rect(black,39,-17,135*(1-u(22,26)),36)
   let trail=[[-332,118],[-202,96],[-85,102],[-30,34],[39,81],[113,58],[99,34],[72,89],[193,39],[185,-36],[75,-35],[61,18],[166,6],[290,-121],[188,-84],[-136,-100]]
   const e=u(24,47)
   brush(trail,2.5,red,Math.max(0,e-.51),e)
  })
  blur=key(21,4,24,.23)
 }
}
function street(){
 const k=key(48,4,50,2.53,54,1.3,60,1.06,80,.97,87,.99,92,1.23)
 const x=key(48,320,54,164,63,148,88,148,92,156)
 const y=key(48,240,60,153,87,145,92,127)
 rect(f===48?red:deep);vignette=.23
 if(f===48){
   star(320,241,504,318,-12,yellow)
   local(320,236,12,1,1,()=>write(outline,1,white))
   icon(pane(),319,236,94);return
 }
 wash(418,310,431,371,'#72a9fe','#324ab2','#181c4700')
 specks(440,111,362,235,white,25)
 local(x,y,key(49,21,54,-4,81,0),k,k,()=>{
  ctx.translate(-149,-145)
  dot('#ffeca1',515,101,18);dot('#20244e',523,95,17)
  star(458,123,12,14,22,white)
  // Rooflines, a distant water tank and the cable that becomes the line of sight.
  for(let i=0;i<14;i++){
   let xx=296+i*33,yy=372-85*rand(i)
   rect('#202452',xx,yy,49,270)
   for(let a=0;a<5;a++)if(rand(i*9+a)>.45)rect('#7373ac',xx+11,yy+16+14*a,7,7)
  }
  path(deep,'M526 482L530 330 575 312V266L603 258V169L800 103V600H526Z')
  path('#11121e','M-160 -155L316 52L327 531H-130Z')
  path('#27224e','M316 56L366 105L380 522H322Z')
  path('#666497','M317 55L330 518M220 10L318 54L372 105',1.7)
  for(let r=-2;r<5;r++)for(let j=-2;j<2;j++){
    if(r===0&&j===0)continue
    local(149+j*108,145+r*110+j*(23-r*7),0,1-j*.11,1-j*.08,()=>{
     ctx.transform(1,.19-r*.07,0,1,0,0)
     rect('#39304d',-34,-35,68,71);rect('#1f203c',-31,-32,62,66)
     path('#363359','M-25 28L3 -31H21L-10 28Z')
     rect('#121322',-1,-34,4,68);rect('#111423',-31,-13,62,4)
     rect('#453756',-38,34,75,3)
    })
  }
  path('#10111c','M289 54Q444 167 706 -16M300 60Q516 213 706 3M510 323L681 205',2)
  local(149,145,0,1,1,()=>{
   ctx.transform(1,.18*(1-u(86,92)),0,1,0,0)
   lit(0,0,76)
  })
  star(181,125,key(50,221,60,56,90,25),50,18+f*.5,yellow)
 })
 if(f>=56)han(f<62?'抬头':'抬头就知道。',f<62?415:482,230,29,white,1.6)
 if(f>82)brush([[622,546],[482,333],[343,285],[399,339],[149,145]],2.3,yellow,0,u(83,92))
 blur=key(49,5,56,.42,86,.44,92,2)
}
const furniture=['bowl','key','clock','umbrella','shoes','door','flask','bag','phone']
function orbit(){
 let a=key(152,8,156,4,162,1.6,172,.83,187,.62,192,.53,197,0,219,8.25,224,6,229,5,
           251,5,255,3.2,258,1.5,262,-1.2)
 let pitch=key(152,23,154,80,168,145,188,153,197,18,219,9,226,37,229,18,251,22,262,105)
 rect(f===152?red:f===153?yellow:paper);vignette=.1
 let lean=key(152,-.4,162,-.15,189,.1,197,.0,219,.08,229,0,251,-.05,262,.32)
 let items=furniture.map((name,i)=>{
  let t=(i-a)*TAU/9,z=Math.cos(t),p=.344,r=1/(1-p*z)
  let x=-211*Math.sin(t)*r, y=pitch*(z-p)*r
  return {z,x:320+x,y:240+y+x*lean,w:r*[121,100,86,107,92,81,60,92,58][i],name}
 })
 items.push({name:'window',z:0,x:320,y:231,w:key(152,159,158,66,173,77,190,77,197,67,259,70,262,148)})
 let trail=[]
 for(let i=0;i<28;i++){
  let t=f*.21+i*.15
  trail.push([320+239*Math.sin(t),240+pitch*Math.cos(t)+239*lean*Math.sin(t)])
 }
 brush(trail,2,orange)
 if(f<196)star(...trail.at(-1),35,35,42+f*2,red,.17)
 for(let {name,x,y,w,z} of items.sort((l,r)=>l.z-r.z)){
  if(name==='window')lit(x,y,w,.57)
  else icon(name,x,y,w,name==='key'?-24:name==='umbrella'?17:0)
 }
 if(f===152||f===153)rays(320,237,u(151,154),dark)
 specks(316,248,593,404,black,7)
 blur=key(152,3,157,.32,193,.27,197,1.6,219,1.2,222,.41,229,1,251,1,256,.46,262,2)
}
function detail(){
 let shot=f<219?0:f<251?1:2,t=f-[198,230,263][shot]
 let x=184+138*Math.exp(-.78*t)-t*.31
 rect(dark);glow(x,239,304,277,shot===1?'#35241f':'#381b27')
 if(t<=4)rays(x,234,t/5,t<2?red:orange)
 if(shot===0){
   let h=t<9?147:t<13?183:140
   icon('bowl',x,270,214,t<9?-8:-2,h)
   for(let i=0;i<3;i++)local(x-52+i*48,238+4*i,0,1,1,()=>{
    const pts=Array.from({length:16},(_,j)=>[j*.9+Math.sin(j*.58-t*.4+i)*j,-j*(9-i)])
    brush(pts,3.5,white,.1,Math.min(t*.2,1))
   })
   star(x+81,205,42,47,t*4,red,.27)
 }else if(shot===1){
   let scale=t<7?.54:1
   path(stops(ctx.createLinearGradient(0,348,0,480),[yellow,orange,red]),
    'M'+(x+scale*26)+' 340h25L389 480H-101Z')
   icon('door',x,229,172*scale,0,237)
   star(x+12,248,26,46,30,white,.18)
 }else{
   star(x,239,253,300,-16+t*1.22,red,.05)
   lit(x,239,t<10?169:194)
   star(x+83,181,61,51,42,yellow,.14)
 }
 let s=['面还热。','门没锁。','灯没关。'][shot]
 let y=236
 if(t>=2)han(s,462,y,39,white,2.2,.039)
 if(t<=8)rect(white,551-166*Math.exp(-.57*Math.abs(t-1)),y-24,166*Math.exp(-.57*Math.abs(t-1)),48)
 else rect(white,553,y-23,2,46)
 blur=.31+2.9*Math.exp(-t)
 specks(319,211,601,375,white,5)
}
