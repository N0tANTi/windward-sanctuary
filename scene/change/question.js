const question=['how do you communicate','that','you’re','going','through','a','change?']
function line(x,y,warm=false){
 const widths=[255,42,59,52,77,12,78],appear=[18,22,31,38,42,46,50]
 question.forEach((word,i)=>{
  if(f>=appear[i])alpha(i&&f===appear[i]?.64:1,()=>type(word,x,y,widths[i],16,black,19))
  x+=widths[i]+4.5
 })
 if(warm)type('you',82,229,35,16,white)
}
function handwriting(){
 // Multiple partially retraced pen strokes on the first exposure.
 const lines=[
  [[179,322],[216,118],[211,168],[181,337],[185,286],[221,126]],
  [[195,216],[242,192],[201,220],[246,194]],
  [[222,326],[266,111],[225,335],[276,103],[217,364],[228,352]],
  [[328,199],[289,183],[256,202],[262,230],[287,249],[329,230],[333,204],[304,186],[275,198],[264,229],[294,241],[322,229],[326,202],[290,192]],
  [[341,116],[352,278],[350,145],[356,274],[398,201],[405,281],[431,209],[470,130]],
  [[347,152],[351,283],[402,198],[408,282],[466,145]]
 ]
 for(let k=0;k<3;k++)lines.forEach((l,n)=>brush(l.map(([x,y],i)=>[x+(rand(n+i+k)-.5)*8,y+(rand(i*32+k)-.5)*12]),k===0?7:3,black,0,1,n+k))
 brush([[178,291],[320,267],[271,275],[401,254]],1.2,'#75432d')
}
function opening(){
 rect(f===1?'#ce1016':f===2?'#e9b720':paper)
 vignette=.05;blur=.22
 if(!f){handwriting();return}
 if(f<14){
  const x=key(1,201,2,194,5,194,6,177,7,-22,8,-65,9,-153,10,-294,11,-319,12,-326,13,-327)
  const dy=key(1,237,2,188,3,44,4,39)
  for(let j of [-1,1])for(let i=-16;i<24;i++)rect('#543021',i*39+(x%39)-20,236+j*dy,19,1.6)
  type('how',x,f===1?-106:163,276,f===1?627:113)
  if(f>=6)type('do',x+307,163,170,113)
  if(f>=9)type('you',x+508,163,246,113)
  if(f===13)type('com',x+782,163,270,113)
  if(f===6)brush([[0,303],[135,291],[315,283]],6,black)
  if(f===7||f===8)brush([[x+277,177],[x+488,156],[x+497,272],[x+162,298],[x+446,287]],7,black)
  if(f===8||f===9||f===10)cursor(f===10?595:641,222,[416,216,3][f-8],114,black)
  return
 }
 if(f<18){
   blur=[2.4,1.7,.8,3.4][f-14]
   for(let j=0;j<19;j++)if(rand(j+f)>.37)rect(black,70+14*j,236,rand(j)*23,6)
   for(let j=0;j<4;j++)if(j!==1)rect(black,405,209+j*12,6,11)
   return
 }
 const x=key(18,41,20,38,23,31,38,20)
 blur=key(18,2.5,21,.38,24,.26)
 if(f<24){
  ctx.setLineDash([3,4]);path(black,'M13 194H320V273H13Z',1.3);ctx.setLineDash([])
  for(let i of [13,320])for(let j of [194,273])rect(black,i-5,j-2,10,4)
 }
 if(f<=27){
  let pen=[[156,291],[192,242],[132,283],[73,357],[75,394],[164,335],[181,332],[191,342],[206,336],[224,339],[282,264],[237,353],[267,331],[286,326],[332,246],[262,400],[310,321],[326,330],[358,295],[338,333]]
  alpha(.14,()=>local((f-21)*70,-530,-6,1.7,2,()=>{
    ctx.filter='blur('+9*art.width/W+'px)';brush(pen,10,black)
  }))
  const s=key(18,.3,22,.8,24,1,27,.6)
  local(200*(1-s)+(f>24?88*(f-24):0),320*(1-s),0,s,s,()=>brush(pen,2.7,'#704635',u(24,28),u(17,24)))
 }
 line(x,229)
 if(f>=27&&f<31)brush([[337,246],[384,268],[455,362],[542,350],[563,247],[505,180],[338,108],[321,195],[322,220]],4,black,u(28,31),u(26,29))
 if(f>=31&&f<=33)brush([[304,221],[329,208],[272,366],[321,308]],4,black)
 if(f===34||f===35)brush([[384,245],[371,222],[314,232],[339,256],[405,244]],4,black)
 if(f===36||f===37)brush([[310,217],[75,212],[58,228],[70,195]],3,black)
}
function sparks(x,y,scale,seed,color=red){
 for(let j=0;j<10;j++)local(x,y,360*rand(j+seed),scale,scale,()=>{
   let r=70+rand(j+seed*11)*80
   dot(color,r,0,5+rand(j+3)*23,1+rand(j)*2)
 })
}
function change(){
 if(f<50){
  rect(f===48?'#c80c14':'#e9b829')
  let x=f===48?548:228
  star(x,240,302,300,f===48?0:17,'#ffda35',.13)
  for(let j of [-1,1])local(540,239,0,1,j,()=>{
   brush([[-87,16],[-101,21],[-59,32],[-120,54],[-40,47],[-52,55],[-163,122],[-104,107],[-19,98],[-25,105],[0,127]],6,white)
  })
  line(20,229);type('change',544,83,78,237,dark,16)
  icon('coin',543,240,39);ctx.globalCompositeOperation='difference';dot('#ffffff',543,240,17);ctx.globalCompositeOperation='source-over'
  blur=f===49?5:.4;return
 }
 const x=key(50,119,53,66,58,8,64,-12,72,-8,90,-13)
 const a=key(50,-128,52,-20,54,3,60,22,72,42,86,45)
 const q=u(80,92),sx=key(50,495,82,478,86,436,89,377,91,297,92,180)
 const w=key(50,810,55,575,69,505,82,486,86,384,89,302,92,152)
 rect(dark);glow(sx-106,208,w*.92,w*1.07,'#663223')
 wash(sx,243,w,w*1.06,...(f<89?['#f0f1ef','#eae9e8','#b2afb1','#70646977','#34252c00']:
  f===89?['#ffdec7','#ecc8b6','#854449','#240e1000']:['#ec9562','#d8583c','#a10a19','#46001900']))
 const rim=f>=90?'#eb152e':'#2efeea',core=f<56?'#39f2ea':f<89?'#224add':f<91?'#53247b':'#c71126'
 ctx.save();ctx.shadowBlur=12*art.width/W;ctx.shadowColor=rim
 star(x,240,345-q*53,330-q*62,a,stops(ctx.createRadialGradient(0,0,0,0,0,1),[core,core,rim,rim]),.04)
 ctx.restore()
 line(19,229,f>=84)
 const motion=1-u(50,72)
 if(f<82)for(const [i,n,X,Y,size,r] of [[0,'book',326,154,42,-19],[1,'slate',468,160,32,-25],[2,'coin',425,290,38,13],[3,'camera',496,382,42,4]]){
   let A=r-106*motion**2+5*Math.sin(f*.19+i)
   let xx=X+motion**3*[22,8,36,31][i],yy=Y+motion**3*[25,19,-13,-41][i]
   if(f<79)icon(n,xx,yy,size,A)
   else for(let j=0;j<65;j++){
    ctx.save();ctx.beginPath();ctx.rect(xx+rand(j*8)*55-28,yy+rand(j)*50-25,7,5);ctx.clip()
    icon(n,xx+(rand(j)-.5)*(f-78)*4,yy,size,A);ctx.restore()
   }
 }
 if(f<56||f>=89)scrawl(350,148,266,137,f*31,f,f%2?black:red,2)
 if(f<84){dot(red,494,112,1.5);dot(black,140,367,1.7)}
 blur=key(50,4,56,.57,62,.36,66,1.5,70,.45,89,.44,92,1.55)
}
