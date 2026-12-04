// Billboards orbit the lens. Foreshortening changes both spacing and scale.
const order=['heart','cash','plant','slate','board','record','book','camera','cat','coin','pad','hat']
const sizes=[118,126,100,94,121,108,132,122,119,120,110,131]
const spin=[
 [154,11],[155,10],[156,8],[157,6.35],[158,4.86],[159,4.28],[160,3.33],[161,2.6],[162,2.2],
 [164,1.49],[166,.99],[168,.61],[171,.36],[175,.13],[179,.03],[188,-.12],
 [192,-.28],[194,-.64],[196,-1.28],[197,-1.83],[198,-2.41],[199,-3],
 [220,3.21],[221,2.43],[222,1.59],[223,1.21],[225,.93],[229,.81],[231,.46],
 [233,-.28],[235,-1.24],[236,-2.08],[253,-.3],[254,-1.62],[255,-2.18],[256,-2.4],
 [259,-2.91],[261,-3.18],[262,-3.45],[263,-4.04],[264,-5.27],
 [285,.26],[286,4.46],[287,2.49],[288,1.58],[289,.98],[290,.57],[292,.24],
 [294,.15],[296,.02],[297,-.35],[298,-.64],[299,-1.28],[300,-2.56],[301,-4.18]
]
function ring(){
 const flat=f>=220&&f<=285,late=f>=286
 if(f===152){
  rect(stops(ctx.createLinearGradient(180,-60,400,490),[dark,'#807c7d',paper,paper]))
  dot('#524d54',487,513,84);blur=8;return
 }
 if(f===153){rect(stops(ctx.createLinearGradient(0,212,0,485),[dark,'#461521','#bc1019','#f6aa16',paper]));return}
 rect(f<157?'#231d21':f===157?'#918883':f===285?dark:paper)
 let phase=track(f,spin)[0]
 const rx=late?167:flat?199:205
 const ry=late?key(286,149,290,163,298,169):flat?16:key(154,62,158,90,168,104,191,122,199,12)
 const p=late?key(286,.39,290,.09,299,.02,301,.19):flat?.455:key(154,.54,168,.397,188,.41,199,.45)
 const tilt=key(154,-.28,158,-.28,165,-.12,173,0,285,0,286,-.14,290,0)
 const scale=key(154,.51,157,.91,159,.95,164,1,285,1,286,.95,291,.84,301,.72)
 const cy=late?232:flat?204:key(154,412,155,299,157,234,168,229,192,232,199,222)
 const pts=order.map((name,i)=>{
   const theta=(i-phase)*TAU/12,z=Math.cos(theta),k=1/(1-p*z)
   const x=-rx*Math.sin(theta)*Math.sqrt(1-p*p)*k,y=ry*(z-p)*k
   return {name,z,x:320+x*Math.cos(tilt)-y*Math.sin(tilt),y:cy+x*Math.sin(tilt)+y*Math.cos(tilt),
    size:sizes[i]*scale*k}
 })
 let light=-1,flame=0
 for(let [at,i] of [[173,11],[177,0],[183,1],[189,2]])if(f>=at&&f<at+4){light=i;flame=1-u(at,at+4)}
 for(const {name,x,y,size} of pts.slice().sort((a,b)=>a.z-b.z)){
   icon(name,x,y,size, f===154?-28:0,undefined,f<158?1:0)
 }
 if(f<158){
   ctx.globalCompositeOperation='lighter'
   glow(298,cy+ry,240,115,f===157?'#190808':'#cd6413')
   if(f<157)glow(318,cy+ry,128,64,'#ffed9a')
   ctx.globalCompositeOperation='source-over'
 }
 if(f===285){ctx.globalCompositeOperation='saturation';rect('#999');ctx.globalCompositeOperation='source-over'}
 if(flat){
   const wind=Math.abs(phase-track(f-1,spin)[0])
   for(let j=0;j<5;j++)dot(red,rand(j*8+f)*640,j%2?100+30*rand(j):358,Math.min(wind,1)*105*rand(j),.75)
 }else if(f<200&&f>=158){
   const movement=[[158,349,158],[165,322,194],[168,306,220],[169,289,213],[170,384,54],[171,475,94],
    [172,474,258],[173,209,84],[174,304,73],[175,332,68],[176,337,192],[177,318,304],
    [178,276,165],[179,181,38],[180,287,35],[181,297,89],[182,180,250],[183,180,313],[184,352,184],
    [185,474,68],[186,473,83],[187,446,169],[188,117,229],[189,453,98],[190,360,196],[192,322,216],[199,311,207]]
   if(f<199)comet(movement,f<168?2:f>=191?.48:1.17,key(158,15,177,17,193,19,197,38,198,49))
   if(f>=194)for(const {name,x,y,size,z} of pts.slice().sort((a,b)=>a.z-b.z))
     if(z>.34)icon(name,x,y,size)
   if(light>=0){
    let {x,y}=pts[light];alpha(flame,()=>{glow(x,y,130,91,'#ffae21');if(flame>.8)sparks(x,y,.8,f,'#d59b29')})
   }
 }else if(late){
   comet([[285,537,252],[286,318,226],[287,90,332],[287.6,109,192],[288,546,82],[288.5,161,358],
    [289,111,92],[290,298,193],[291,319,226],[296,319,228],[299,371,284],[300,518,391],[300.6,116,67],[301,303,291]],1.24,20)
 }
 vignette=late?.12:.065
 blur=key(154,1.5,158,.3,196,.34,220,.25,262,.27,264,3,285,.45,286,4,289,.37,301,.36)
}
function comet(keys,duration,radius){
 for(let j=0;j<=48;j++){
   let a=j/48,t=f-(1-a)*duration
   let [x,y]=track(t,keys)
   alpha(.005+.13*a**5,()=>glow(x,y,radius*1.27,radius*1.27,'#181215'))
   alpha(.024+.24*a**3,()=>dot(dark,x,y,radius*(.55+.45*a)))
 }
}
function scatter(){
 rect(f===331?dark:paper)
 vignette=key(302,.16,315,.18,326,.22,330,.46,331,0)
 const pos=[
 [238,275,60,191,191],[133,424,96,91,291],[96,207,58,129,131],
 [65,217,72,181,104],[193,214,57,281,179],[263,71,61,390,84],
 [313,188,55,381,232],[414,148,50,462,210],[487,260,55,480,346],
 [486,267,63,416,354],[579,358,93,394,411],[385,217,62,264,205]]
 let sc=key(302,0,314,.04,322,.22,326,.53,329,1,330,1.07)
 const landing=[[264,167],[296,267],[267,67],[329,139],[359,222],[399,188],
 [367,302],[378,280],[302,259],[307,277],[282,273],[269,130]]
 if(f===331)glow(319,241,93,80,white)
 for(let i of [2,6,7,8,3,4,5,11,9,10,1,0]){
  let [x,y,w,a,b]=pos[i],hit={0:303,4:307,9:313,1:319}[i]
  let k=u(329,331)**2
  x=lerp(lerp(x,a,sc),landing[i][0],k);y=lerp(lerp(y,b,sc),landing[i][1],k)
  let shade=f>=hit?1:0
  icon(order[i],x,y,w*(1+sc*.14),0,undefined,shade)
  if(shade)glow(x,y,w*.51,w*.49,'#141216')
  if(f===hit||f===hit+1)scrawl(x-32,y+24,170,131,rand(f)*360,f,black,3.8)
 }
 if(f<327){
  comet([[301,345,238],[302,235,274],[303,376,390],[305,360,378],[306,266,292],[307,195,217],
    [308,362,102],[309,507,77],[311,480,66],[312,331,141],[313,488,257],[314,464,322],
    [315,354,354],[316,338,352],[317,133,388],[318,116,422],[319,145,87],[321,153,86],[325,38,156]],1.2,key(302,17,310,20,321,16,325,2))
 }
 for(let j=0;j<15;j++){
   let x=(f*rand(j)*6+rand(j+44)*641)%640,y=480*rand(j+39)
   alpha(.76,()=>dot(black,x,y,1.3,rand(j)*6,Math.sin(j+f*.12)))
 }
 if(f>=326){
  if(f>326)type('through',key(327,184,331,115),231,76,16,f===331?white:black)
  if(f<331)cursor(355,239,key(326,117,330,7),24,black)
 }
 if(f===330)scrawl(279,231,415,292,37,f,black,2)
 blur=[302,307,313].includes(f)?2.5:.32
}
