// The face pivots above the neck. Loose hair is drawn with separate wisps.
const portrait=new Path2D(`
M352 190 Q337 181 333 163 L331 148 335 140 330 142
Q341 130 350 127 L354 120 362 117 Q365 103 379 97 L385 101 394 96 392 104 401 99 396 109
C415 112 418 97 444 105 Q466 119 482 115 L487 105 494 109 499 121
Q503 131 518 132 Q541 135 551 163 Q562 183 548 223
C544 232 566 245 548 265 L541 284 530 289
Q529 296 514 305 C502 319 494 352 508 364
Q550 404 583 536 L332 548 C354 491 368 442 397 415
Q395 393 389 382 Q383 370 382 353 Q378 337 363 337
C347 334 321 334 325 314 Q325 306 330 298 Q331 293 327 289
Q325 285 331 282 Q321 278 328 273 Q339 259 325 255
C306 245 333 234 339 225 Q341 220 342 211 L345 202 344 198 349 201 Z`)
function profile(){
 const fade=u(131,151),rise=u(93,119)
 rect(dark)
 alpha(fade**1.5,()=>rect(f<149?'#b59496':paper))
 if(f>=135)alpha(fade,()=>glow(450,246,512,627,f<145?'#807884':'#f5f3ed'))
 const [dx,dy,ang]=track(f,[[93,75,180,-54],[95,10,105,-42],[98,-21,62,-31],[101,-25,34,-17],[107,-25,15,-8],[113,-13,4,-3],[120,0,0,0],[131,13,1,1],[151,19,1,1]])
 blur=key(93,6,97,3,104,.72,119,.44,144,.5,151,.64);rough=.38
 const a=ang*Math.PI/180
 const shoulderX=459+dx+15*Math.cos(a)-212*Math.sin(a), shoulderY=220+dy+15*Math.sin(a)+212*Math.cos(a)
 wash(shoulderX,shoulderY+97,100,132,white,red,'#a0141800')
 local(459+dx,220+dy,ang,1,1,()=>{
  ctx.translate(-459,-220)
  const edge=f<98?'#551448':'#cb211c'
  ctx.save();ctx.shadowColor=f>143?'#34201a':edge;ctx.shadowBlur=7*art.width/W;path(edge,portrait);ctx.restore()
  ctx.save();ctx.clip(portrait)
  wash(449,219,135,146,...(f<98?['#c12a48','#83143a','#321155']:['#fe902d','#ed5221','#bd141e']))
  alpha(rise,()=>{
    wash(451,210,133,132,'#fbd465','#eeae29','#ed8c1fbc','#e3521900')
    glow(428,297,89,152,'#e89d27');glow(482,189,57,64,'#f4c448')
    glow(399,163,73,52,'#ffaf2c')
    alpha(.3,()=>glow(474,196,40,57,white))
  })
  glow(442,396,73,104,'#fd8e24')
  local(465,517,24,1,1,()=>wash(0,0,117,158,white,white,white,paper,paper,'#fdf2a2','#ffad1e','#ff8a1300'))
  if(f>131){
   alpha(fade*.73,()=>rect('#744759'))
   if(f>=142) {
    const k=u(142,150)
    path(dark,portrait,1+k**4*55)
    wash(467,207,172*k,186*k,'#553320','#58351d','#211b19','#26141900')
   }
   alpha(u(146,150),()=>rect(f===151?'#878687':'#201e1b'))
   if(f>=149)glow(485,480,100,91,'#0f1112')
  }
  ctx.restore()
  for(let i=0;i<11;i++){
   const t=rand(i),x=516+29*t,y=130+20*t
   brush([[x-10,y],[x,y+6*rand(i+1)],[x+10,y+10],[x+13,y+25]],1+rand(i),f>=144?black:edge)
  }
  if(f<103){
    let t=(f-93)*.96
    local(440,193,46,1,.38,()=>{
      const p=new Path2D();p.arc(0,0,160,t,t+key(93,1,97,5,101,.08))
      path('#f3a32c',p,12)
    })
    glow(243,78,41,48,'#e6a023')
  }
  if(f>=106&&f<=117){
    let rot=f<112?-25:49,r=f<112?192:183,t=(f-106)%6
    local(440,211,rot,1,1,()=>{
      let pts=Array.from({length:17},(_,i)=>[r*Math.cos(i*TAU/16),48*Math.sin(i*TAU/16)])
      brush(pts,2.8,white,[0,.05,.42,.88,.96,.98][t],[.18,.83,.92,.94,1,1][t])
    })
  }
  if(f>=98&&f<124)dot('#fff4a5',key(98,505,104,547,110,407,121,490),key(98,223,110,324,121,150),key(98,12,106,1.6))
 })
 let c=f>=145?black:white
 alpha(f>=137?key(137,.9,144,.31,148,1):1,()=>{
  type(f<128?'you dont.':'you',91,229,f<128?90:35,16,c,21)
  for(let [word,start,x,w] of [['just',130,130,35],['show',137,170,51],['it.',145,225,16]])
   if(f>=start)alpha(.55+.45*u(start,start+2),()=>type(word,x,229,w,16,c))
  if(f<=105)cursor(f<96?188:286,238,key(93,66,95,2,105,1),19,c)
 })
}
// Three articulated segments per digit. Radius decreases along the finger,
// with a wider middle joint and a rounded pad.
function finger(x,y,j,k,m,n,r,colors){
 const a=Math.atan2(k-y,j-x),b=Math.atan2(n-k,m-j)
 const rot=a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*.5
 const nodes=[[x,y,r,a],[lerp(x,j,.67),lerp(y,k,.67),r*.83,a],[j,k,r*.87,rot],
 [lerp(j,m,.56),lerp(k,n,.56),r*.69,b],[m,n,r*.66,b]]
 const side=s=>nodes.map(([x,y,r,t])=>[x-s*r*Math.sin(t),y+s*r*Math.cos(t)])
 let pts=side(1)
 for(let i=1;i<10;i++)pts.push([m+Math.cos(b+Math.PI*(.5-i*.1))*r*.66,n+Math.sin(b+Math.PI*(.5-i*.1))*r*.66])
 pts.push(...side(-1).reverse())
 const p=new Path2D()
 p.moveTo(...pts[0])
 for(let i=1;i<pts.length;i++)p.quadraticCurveTo(...pts[i-1],(pts[i-1][0]+pts[i][0])*.5,(pts[i-1][1]+pts[i][1])*.5)
 p.lineTo(...pts.at(-1));p.closePath()
 path(stops(ctx.createLinearGradient(x,y,m,n),colors),p)
}
// Joint and tip locations in the local coordinate system of the wrist.
// Digit order is thumb, index, middle, ring, little.
const poses=[
 [332,291,305,268,275, 340,251,350,202, 318,230,301,180, 288,276,277,209, 289,311,272,267],
 [337,267,312,213,287, 357,235,390,190, 348,258,365,199, 324,276,327,220, 312,307,291,274],
 [341,269,290,268,250, 375,227,400,185, 365,236,389,177, 318,252,303,203, 273,302,243,291],
 [345,313,266,323,248, 376,228,415,188, 367,224,379,173, 307,265,264,206, 276,300,232,291],
 [350,331,255,346,242, 378,224,415,186, 358,229,352,173, 301,256,247,219, 270,307,237,304],
 [358,333,253,345,242, 378,225,408,186, 351,229,332,173, 298,254,243,225, 276,300,250,304],
 [369,333,253,346,242, 379,225,405,187, 348,222,317,173, 296,254,242,229, 278,298,253,305],
 [373,337,255,355,236, 384,222,393,187, 350,221,303,176, 296,252,245,236, 286,297,268,307],
 [375,378,265,404,246, 369,224,364,184, 351,222,289,193, 298,247,252,251, 287,289,275,309],
 [377,394,275,432,258, 387,248,335,216, 349,240,303,250, 310,266,284,290, 300,298,294,315],
 [380,294,238,295,211, 358,228,338,186, 324,224,290,255, 316,256,287,283, 308,283,284,308],
 [381,301,251,258,233, 352,217,255,173, 318,224,285,236, 315,254,282,262, 310,284,294,295]
]
function hand(){
 const cool=u(371,382)
 rect(dark)
 alpha(cool**2*.65,()=>rect('#96757c'))
 let shift=key(332,20,342,5,349,0,374,0,380,-32,381,-73)
 let c=f>=378?'#d6d3cc':white
 type(f<335?'through':'through ones',92+shift,232,f<335?76:128,16,c)
 if(f>=343)type(f<349?'own':f<379?'own ability':'own ability to',419+shift,232,f<349?39:f<379?106:127,16,c)
 if(f>=343&&f<348)cursor(542,241,key(343,77,345,2,347,1),20,white)
 const [dx,dy,ang]=track(f,[[332,42,192,-6],[335,-37,54,-11],[337,-35,0,-2],[341,-10,0,1],[350,0,0,0],[376,0,0,0],[379,9,0,4],[380,0,28,-8],[381,-75,56,-29]])
 const pose=track(f,poses)
 local(317+dx,400+dy,ang,1,1,()=>{
  ctx.translate(-317,-400)
  const amber='#f4ad29',orange='#ee681c',hot='#fbd667',light=f<356?'#fff2b6':f<370?'#ffcb48':amber
  const colors=[
   ['#ef7f21','#db381e','#c92221'],['#ad1523','#dd3020','#f69024'],
   ['#e06818','#ed9826',light],['#f4a42b',hot,light],[hot,hot,light]
  ]
  let curl=u(374,377),spread=u(337,347)
  let bases=[[302+curl*42,342,21],[352+curl*20,295,18],[353+curl*18,294,20],[342+curl*10,307,19],[323,318,15]]
  const digit=i=>{
   const [x,y,r]=bases[i]
   finger(x-(1-spread)*i*2,y,...pose.slice(i*4,i*4+4),r,colors[i])
  }
  digit(0);digit(1)
  const palm=new Path2D('M262 585 Q274 453 284 383 Q272 368 285 325 Q292 299 323 264 Q351 239 '+(373+curl*24)+' 279 C'+(380+curl*32)+' 308 357 313 351 384 Q344 411 373 585 Z')
  path(stops(ctx.createLinearGradient(271,400,355,408),['#df581e',amber,'#eca025','#d32420']),palm)
  digit(2);digit(3);digit(4)
  ctx.save();ctx.clip(palm)
  wash(316+curl*10,315,68,90,hot,'#f6bd3de8','#fda42a00')
  glow(319,498,49,122,hot);ctx.restore()
  // Blend the transitions between metacarpals and phalanges.
  glow(327,309,37,30,hot)
  if(f<339)for(let j=0;j<3;j++){
    let p=new Path2D(),a=(f-332)*.93+j*1.6
    p.ellipse(310,255,72,176,j*.58-.48,a,a+1.36)
    path('#fff7ec99',p,2.5)
  }
  for(let j=0;j<3;j++){
    let x=225+60*j+5*Math.sin(f*.39+j),y=154+22*Math.sin(f*.145+j*2)-16*j
    brush([[x-5,y-9],[x,y],[x+3,y+4]],2.5,white)
  }
 })
 if(f>376)for(let j=0;j<7;j++)alpha(rand(j)*.5,()=>brush([[308-(f-376)**3*2,159+j*8],[351,202-j*5],[384+j*6,164+j*9]],1.7,white))
 rough=.43;blur=key(332,6,336,4,342,.4,377,.44,381,.9)
}
