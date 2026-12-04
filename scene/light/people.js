// Both faces look toward the same light. All coordinates here face left.
const young=`M374 159 Q359 147 388 109 C421 58 509 79 536 123 C574 186 541 251 513 290
 Q493 318 521 358 Q477 399 414 392 C415 338 404 305 393 308
 C370 310 351 309 348 299 Q344 290 350 275 Q352 270 345 268 Q338 264 345 260
 Q338 258 340 253 Q351 242 342 238 C320 232 328 225 338 218 Q359 201 355 190
 Q356 179 359 173Z`
const older=`M363 157 Q391 69 490 90 Q554 112 543 211 Q537 264 493 288
 Q491 329 514 361 Q478 407 410 386 C414 340 394 322 372 315
 Q340 309 341 295 Q345 287 343 278 Q337 274 342 270
 Q335 267 339 262 Q345 247 333 244 Q315 242 322 229
 Q344 206 343 194 Q349 175 346 171 Z`
function bust(mom,t){
 const neck=mom?older:young
 let rot=lerp(-21,12,1-Math.exp(-t*.106))+Math.sin(t*.056)*1.5
 let dx=lerp(64,-9,1-Math.exp(-t*.27)),dy=83*Math.exp(-t*.2)
 let warmth=ease(clamp(t/19))
 const swing=9*Math.sin(t*.25)*Math.exp(-t*.048)+Math.cos(t*.09)*3
 if(!mom&&f>144){dy+=u(144,152)**3*163;rot-=u(144,152)*11}
 local(450+dx,313+dy,rot,1,1,()=>{
  ctx.translate(-450,-313)
  let hair=mom?`M347 174 Q342 136 376 108 C406 74 485 67 522 103
   C548 122 553 150 551 189 C573 171 611 177 613 214 C623 255 588 291 537 272
   L511 263 L497 309 L485 284 C472 252 400 155 352 164 Z`:
   `M363 201 Q343 179 353 145 Q343 156 340 185 Q327 151 361 127
   C395 72 483 55 535 121 Q573 161 544 212 Q549 234 510 304
   L477 341 L493 277 C474 207 413 122 367 163Z`
  const pony=new Path2D('M534 143 C585 98 605 139 599 191 S568 342 620 401 Q596 391 582 365 L599 410 C530 358 557 318 547 265 Q551 219 533 193Z')
  let silhouette=new Path2D(neck);silhouette.addPath(new Path2D(hair))
  if(!mom)silhouette.addPath(pony,new DOMMatrix().translate(537,158).rotate(swing-rot*.44).translate(-537,-158))
  ctx.save()
  ctx.shadowColor=warmth>.42?'#ba1523':'#5a1d74';ctx.shadowBlur=11*art.width/640
  path('#781431',silhouette);ctx.restore()
  ctx.save();ctx.clip(silhouette)
  rect('#780c30')
  glow(470,251,179,232,'#fe4920')
  wash(425,205,135,136,'#ffd85f','#ffb22f','#fc671ef9','#e42814b0','#a7192700')
  glow(412,246,92,117,'#ffc93b')
  glow(349,211,51,79,'#fe8224')
  glow(460,371,58,119,'#ffbb26')
  glow(486,180,90,115,'#ff8924')
  glow(563,196,58,96,'#eb4520')
  alpha(.45,()=>glow(437,184,59,75,'#fff4b0'))
  if(mom)alpha(.38,()=>glow(456,142,124,83,milkText))
  // A cold afterimage gives way to the lit cheek.
  alpha(1-warmth,()=>{
    rect('#2b1553')
    glow(494,177,152,177,'#2e2bad')
    wash(361,262,140,165,'#ff7834','#df1236','#d5114f00')
  })
  ctx.restore()
  if(mom){
   // Wire rims and a few silver strands distinguish the returning mother.
   path('#651923','M345 194 L322 184 Q321 218 330 221 L336 219 L339 188 L433 203',3.6)
   path('#ffdb8f','M325 190 L329 216 M341 190 L375 195',1.6)
   dot('#fff7b5',439,252,3.9)
   for(let j=0;j<5;j++)alpha(.16+rand(j)*.28,()=>brush([[352+j,159-j*3],[419,99-j*4],[486,110-j*3],[542,188]],1+j*.53,milkText))
   for(let j=0;j<5;j++)brush([[550,201],[579,179-j*2],[611+j,224],[593,259]],1.2,'#bd3b37')
   brush([[540,236],[568,202],[603,158]],3,yellow)
   dot(milkText,602,159,4)
  }else{
   local(537,158,swing-rot*.44,1,1,()=>{
    for(let j=0;j<5;j++)brush([[2,3],[50,-22],[70+j,74],[59,202],[72+13*j,257+j*2]],1+rand(j)*2,'#af1929')
    path('#f47d2a','M-5 -27L4 -30 22 16 14 26Z')
   })
   for(let j=0;j<6;j++)brush([[394,109],[352+j*2,135-j*5],[338-j*1.5,194-j*2]],1+rand(j)*2,'#e6331e')
   alpha(.36,()=>brush([[382,113],[413,167],[421,235],[405,274]],4,'#ce3917'))
  }
  brush([[359,202],[353,204],[348,199]],2,'#82151b')
  dot(yellow,359,202,2)
  // The coat stays nearly upright while the head pitches back.
  local(456,358,-rot*.81,1,1,()=>{
    let coat=new Path2D(mom?'M-114 240 L-93 71 Q-79 36 -65 27 L-69 5 L52 -30 L65 -8 Q109 12 161 240Z':
    'M-129 242 Q-112 101 -64 48 Q-90 8 -55 17 Q-23 16 50 -24 Q88 -10 106 48 Q124 92 136 242Z')
    ctx.clip(coat);rect('#aa1430',-180,-81,420,459)
    wash(25,134,128,148,milkText,milkText,'#ffffb0','#ffb02f','#ef351c','#c0231400')
    brush([[-87,39],[-31,15],[27,-1],[73,4]],3.4,'#ffbb54')
    if(mom)brush([[36,-27],[8,29],[-54,137],[-75,204]],15,'#991a21')
    alpha(1-warmth,()=>rect('#7d1140',-180,-81,420,459))
  })
 })
}
const milkText='#fff1dc'
function gaze(mom){
 const t=mom?f-410:f-93
 rect(dark)
 let x=mom?482:158
 glow(x,136,279,295,'#321c2d')
 local(mom?640:0,0,0,mom?-1:1,1,()=>bust(mom,t))
 let z=1-u(144,152)
 const width=mom?key(410,83,438,106,459,113,462,128):key(93,104,118,87,143,93,151,129)
 const cx=mom?x:158+162*(1-z)**2,cy=mom?136:136+95*(1-z)**2
 if(!mom&&f>=147)alpha(.94*u(146,151)**2,()=>rect('#ece6de'))
 lit(cx,cy,width)
 star(cx+width*.46,cy-width*.27,20,26,t*2,yellow)
 // Three glints follow the melody across the imaginary sight line.
 if(t<30)local(mom?640:0,0,0,mom?-1:1,1,()=>{
   for(let j=0;j<3;j++){
     const p=clamp((t-6*j)/17)
     brush([[198,148],[239,154-j*8],[350,194],[432,285],[378,264]],j===0?2.2:1.3,yellow,clamp(p-.3),p)
   }
 })
 specks(x,139,243,194,yellow,13)
 if(mom)han('妈，抬头。',x+9,273,33,milkText,1.5)
 else if(f>=97&&f<149){
   han('妈给我留着灯。',x+8,269,27,milkText,1)
   if(f<=106)rect(milkText,263-192*(1-u(97,106)),252,192*(1-u(97,106)),35)
 }
 rough=.35;blur=.32+3.9*Math.exp(-t*.41)
}
function daughter(){gaze(false)}
function mother(){gaze(true)}
