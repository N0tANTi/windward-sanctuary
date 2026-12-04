function bubble(x,y,w,h,c,dir){
 local(x,y,0,dir,1,()=>{
  rect(c,-w/2+6,-h/2,w-12,h)
  rect(c,-w/2,-h/2+6,w,h-12)
  for(let i=0;i<4;i++)rect(c,-w/2-24+i*6,-6,6,6+i*6)
 })
}
function message(){
 rect(f<288?paper:deep)
 const k=key(285,.24,287,.63,290,1,332,1,338,.8)
 if(f<292)furniture.forEach((name,i)=>{
  let t=u(284,292),a=i*2.4
  if(name!=='phone')icon(name,320+Math.cos(a)*t*605,240+Math.sin(a)*t*560,115*(1-t),t*64)
 })
 let drift=u(332,339)**2
 const x=key(285,320,289,309,293,149,299,139,332,139,338,231),y=232-60*drift
 glow(x,y,343,271,'#323390')
 star(x,y,276,298,key(285,64,298,27,332,13),'#7193ff',.05)
 const buzz=f<298||f>307&&f<314
 icon('phone',x+(buzz?4*Math.sin(2.6*f):0),y,117*k,key(285,41,295,-11,332,-6,338,0),193*k)
 if(buzz)for(let s of [-1,1])local(x,y,-9,s,1,()=>{
   brush([[72,-32],[82,0],[73,30]],4,ice);brush([[83,-16],[91,1],[85,20]],2.3,ice)
 })
 if(f>=292){
  let k=key(292,.62,295,1.05,298,1,334,1,338,.01)
  local(x+86,240,0,k,k,()=>{
    han('妈',47,-63,23,ice)
    bubble(186,1,321,79,milkText,1)
    han(f<304?'今晚加班':'今晚加班，别等我。',f<304?116:194,0,29,deep,2)
    if(f===303)rect(deep,212,-11,54,22)
  })
 }
 blur=key(285,1,287,3,292,.23,335,.35,338,2.4)
}
function rocker(on){
 local(236,166,0,1,1,()=>{
  // Enamel bevel, brass screws and a recessed rocker.
  const rim=on?'#db9a53':'#7984ab',shade=on?'#633430':'#353852'
  rect('#131424',-76,-76,152,152)
  rect(rim,-73,-73,146,144)
  path(shade,'M65 -68L73 -73V71H-73L-67 63Z')
  rect(on?'#ffde92':'#a2aed4',-67,-68,134,132)
  rect(on?'#ffe9b2':'#c2c5d5',-65,-67,131,3)
  for(let s of [-1,1]){
   dot(shade,s*54,-2,4.4);dot(rim,s*54,-3,3.7)
   path('#442d3d','M'+(s*54-2)+' -1 l5 -4',1.3)
  }
  rect(shade,-38,-51,76,100)
  rect('#231b27',-35,-48,70,95)
  let k=on?1:0
  let front=stops(ctx.createLinearGradient(0,-46,0,43),
     on?['#b5673d','#fcc978','#ffedb0']:['#f8e3ca','#9299c5','#74708f'])
  rect(shade,-31,-44,62,89)
  rect(front,-31,-44+k*6,62,81)
  rect('#ffefc3',-31,-44+k*6,62,k?1:4)
  rect(on?'#ed4930':shade,-10,-31+k*6,20,4)
 })
}
const palm=new Path2D(`
M417 569 Q386 466 349 421 C330 398 308 399 294 379 L256 325
 Q250 313 249 299 L242 276 Q238 260 249 260 C270 261 273 289 280 301
 Q302 332 305 304 L304 252 L342 245 Q345 220 359 220 Q375 218 382 239
 Q386 220 404 232 Q415 239 418 251 Q421 242 432 247 Q447 254 456 278
 C472 309 463 353 461 371 Q464 412 592 542 Z`)
function reach(on){
 const [dx,dy,r,bend]=track(f,[
  [339,88,277,7,41],[344,48,135,12,27],[352,17,58,9,9],[360,5,18,4,0],
  [366,2,8,3,0],[370,1,7,2,0],[375,0,0,0,13],
  [378,0,0,0,17],[381,1,5,1,11],[388,19,33,5,18],[395,121,264,16,42]])
 // Index finger flexes against the switch while the other three fold into the palm.
 const finger=new Path2D(`M305 319 Q307 280 288 245 L271 ${211+bend}
 Q253 ${186+bend} 227 ${152+bend} C209 ${127+bend} 232 ${111+bend} 250 ${132+bend}
 L289 ${174+bend*.6} Q304 ${188+bend*.5} 310 204 L355 257 L370 292 Z`)
 const all=new Path2D(palm);all.addPath(finger)
 local(402+dx,415+dy,r,1,1,()=>{
  ctx.translate(-402,-415)
  ctx.shadowBlur=6*art.width/640;ctx.shadowColor=on?'#fff093':'#661836'
  path('#c92421',all);ctx.shadowBlur=0
  ctx.clip(all)
  glow(412,409,115,228,'#ffad2f')
  wash(357,311,126,130,'#ffd764','#ffaf22','#ea3820bb','#cd042b00')
  local(295,206,52,1,1,()=>wash(0,0,142,39,'#ffbe38','#ffdb5a','#ff991fe3','#cf301b00'))
  for(let [x,y] of [[360,241],[398,249],[431,266]]){
    glow(x,y,23,59,'#ffc433')
    brush([[x-15,y-19],[x-8,y+6],[x+1,y+31]],2,'#b62722')
  }
  glow(258,294,24,47,'#ffd563')
  glow(237,143+bend,68,86,'#fff8b6')
  alpha(.72,()=>{
   local(238,143+bend,-36,1,1,()=>{
    path('#ffe58f','M-10 10V-9Q0 -18 10 -9V11Q2 16 -10 10Z')
    path('#e48d27','M-10 4Q-11 14 5 13',1.4)
   })
   brush([[286,201+bend*.6],[295,195+bend*.6],[303,196+bend*.6]],1.4,'#cf6121')
  })
  if(!on)alpha(key(339,1,345,.72,362,.25,375,.17),()=>{
    rect('#31185c');glow(342,313,133,144,'#d10e33')
  })
  if(on)alpha(.48,()=>glow(251,187,194,324,milkText))
 })
}
function switchOn(){
 let on=f>=375
 rect(on?'#571d27':dark)
 if(on){
   let k=key(375,.37,378,1.4,390,1.2,395,1.85)
   wash(237,166,476*k,360*k,'#fffdcc','#ffd035','#eb6722','#fb1f2300')
   star(234,150,632,590,6+(f-375)*.9,milkText,.09)
   if(f<382)rays(235,150,u(374,382),yellow)
 }else glow(235,161,192,178,'#26285c')
 rocker(on);reach(on)
 if(on){
   star(225,144,key(375,106,379,51,391,4),key(375,145,381,38,391,5),f*3,white)
   for(let i=0;i<2;i++)brush([[194,152],[107,86+i*19],[129,182],[278,248],[484,116+i*34],[473,9]],2.9,white,u(378,389),u(373,384))
 }
 specks(264,222,422,374,on?white:ice,11)
 rough=.29;blur=key(339,3.3,347,.48,369,.23,375,.27,390,.28,395,2.7)
}
function reply(){
 const s=f<400?'妈':f<403?'妈，':'妈，抬头。'
 const k=key(396,1.4,398,1,405,1,409,.61)
 rect(f===396?orange:dark)
 local(key(396,320,404,320,409,477),key(396,235,405,240,409,272),0,k,k,()=>{
  bubble(-2,0,308,97,yellow,-1)
  han(s,10,0,46,black,3)
 })
 blur=key(396,2,397,.32,407,.36,409,1.6)
}
function home(){
 let t=f-463
 let a=key(463,0,474,.22,504,.39,512,.46,517,.66,520,1)
 rect(paper)
 const x=320+162*Math.exp(-.44*t),y=239-101*Math.exp(-.43*t)
 let S=key(463,138,466,65,477,47,502,42,516,48,520,86,525,77,551,80)
 if(t<4)alpha(1-t/4,()=>glow(x,y,500,410,'#ffce46'))
 let kk=key(463,1.4,470,1.15,523,1.12,551,1.13)
 local(320,240,-2,kk,kk,()=>{
  if(a<1){
   const marks=[[[-107,-96],[-94,100]],[[-117,-76],[111,-101]],[[111,-101],[95,102]],[[-101,90],[102,79]]]
   for(let j=0;j<4;j++){
    let [l,r]=marks[j],ang=j*Math.PI/2+Math.PI+(a-1)*3.4
    let k=1-a,X=(l[0]+r[0])*.5,Y=(l[1]+r[1])*.5
    let sx=lerp(X,248*Math.cos(ang),k),sy=lerp(Y,202*Math.sin(ang),k)
    local(sx,sy,(j%2?-1:1)*k*283,.06+.94*a**4,.06+.94*a**4,()=>{
     brush([[l[0]-X,l[1]-Y],[2,1],[r[0]-X,r[1]-Y]],10/(.19+a),black)
    })
    if(t<9||f>501)local(sx,sy,j*72+Math.floor(f/2)*53,1,1,()=>{
      brush([[0,1],[7,-6],[12,6],[-41,20],[-30,2],[4,-1],[11,7]],.9,red,0,.7+rand(f)*.3)
    })
   }
   specks(0,0,492,413,black,7)
  }else{
    write(outline,1);write(inset,1)
    if(f<534)brush([[-95,35],[103,-7],[142,-69],[5,39],[-145,80],[-107,51]],1.8,red,u(520,534),1)
    if(f>=525)local(126,59,1,1,1,()=>{
      rect('#cf3220',-14,-26,28,52)
      han('留',0,-12,21,white);han('灯',0,11,21,white)
    })
  }
 })
 lit(x,y-4,S,t<10?.91:.41)
 if(f>514)star(x+S*.43,y-S*.43,key(515,0,520,32,524,16,551,8),key(515,0,520,40,528,19,551,12),25+(f-514),orange)
 blur=key(463,2.3,469,.18,515,.2,519,1.2,520,.3)
 vignette=.075
}
