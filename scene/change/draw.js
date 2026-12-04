const W=640,H=480,N=window.story?.count ?? 489,FPS=24000/1001,TAU=Math.PI*2
const paper='#ececeb',dark='#141314',black='#201617',red='#dc1819',white='#fff6ed'
const screenCanvas=document.querySelector('#screen'), art=document.createElement('canvas')
const ctx=art.getContext('2d',{alpha:false}),icons=makeIcons()
let f,blur,vignette,rough
const clamp=x=>Math.min(1,Math.max(x,0)),lerp=(a,b,t)=>a+(b-a)*t
const u=(a,b,x=f)=>clamp((x-a)/(b-a)),ease=t=>t*t*(3-2*t)
function track(x,rows){
 let i=0
 while(i+1<rows.length&&rows[i+1][0]<=x)i++
 let a=rows[i],b=rows[i+1]
 return !b?a.slice(1):a.slice(1).map((n,j)=>lerp(n,b[j+1],u(a[0],b[0],x)))
}
function key(...a){
 let i=0
 while(i+2<a.length&&a[i+2]<=f)i+=2
 return i+2>=a.length?a[i+1]:lerp(a[i+1],a[i+3],u(a[i],a[i+2]))
}
function rand(i){let n=Math.sin(i*78.233+56.89)*43758.5453;return n-Math.floor(n)}
function local(x,y,deg,sx,sy,fn){
 ctx.save();ctx.translate(x,y);ctx.rotate(deg*Math.PI/180);ctx.scale(sx,sy);fn();ctx.restore()
}
function alpha(a,fn){ctx.save();ctx.globalAlpha*=clamp(a);fn();ctx.restore()}
function rect(c,x=0,y=0,w=W,h=H){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function path(c,s,w=0){
 const p=typeof s==='string'?new Path2D(s):s
 if(w){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke(p)}
 else{ctx.fillStyle=c;ctx.fill(p)}
}
function dot(c,x,y,a,b=a,angle=0){
 const p=new Path2D();p.ellipse(x,y,Math.abs(a),Math.abs(b),angle,0,TAU);path(c,p)
}
function stops(g,colors){
 colors.forEach((c,j)=>g.addColorStop(j/(colors.length-1),c));return g
}
function wash(x,y,w,h,...colors){
 local(x,y,0,w,h,()=>rect(stops(ctx.createRadialGradient(0,0,0,0,0,1),colors),-1,-1,2,2))
}
function glow(x,y,w,h,c){wash(x,y,w,h,c,c+'00')}
function icon(name,x,y,w,rot=0,h=w*icons[name].height/icons[name].width,shade=0){
 if(!w||!h)return
 local(x,y,rot,1,1,()=>{
  ctx.imageSmoothingEnabled=false
  ctx.drawImage(icons[name],-w/2,-h/2,w,h)
  if(shade)alpha(shade,()=>ctx.drawImage(shadows[name],-w/2,-h/2,w,h))
 })
}
const shadows={}
for(const [n,i] of Object.entries(icons)){
 const c=shadows[n]=i.cloneNode(),d=c.getContext('2d')
 d.drawImage(i,0,0);d.globalCompositeOperation='source-in';d.fillStyle=dark;d.fillRect(0,0,c.width,c.height)
}
function star(x,y,w,h,deg,c,waist=.11){
 local(x,y,deg,w,h,()=>{
  let p=new Path2D();p.moveTo(0,-1)
  for(let j=0;j<4;j++){
   let a=j*Math.PI/2,X=Math.sin(a),Y=-Math.cos(a)
   p.bezierCurveTo(X*waist,Y*waist,-Y*waist,X*waist,-Y,X)
  }path(c,p)
 })
}
// Pressure-sensitive ink strokes. Samples follow a Catmull-Rom curve.
function brush(points,width,c,start=0,end=1,seed=0){
 let left=[],right=[],prev
 const n=points.length-1,at=i=>points[Math.max(0,Math.min(i,n))]
 for(let j=0;j<=24*n;j++){
   let t=j/(24*n)
   if(t<start||t>end)continue
   let i=Math.floor(t*n),v=t*n-i,a=at(i-1),b=at(i),g=at(i+1),d=at(i+2)
   let xy=b.map((q,k)=>q+v*.5*(g[k]-a[k]+v*(2*a[k]-5*q+4*g[k]-d[k]+v*(3*q-3*g[k]+d[k]-a[k]))))
   if(prev){
    let dx=xy[0]-prev[0],dy=xy[1]-prev[1],len=Math.hypot(dx,dy)||1
    let r=width*(.34+.12*Math.sin(j*.048+seed)+.05*rand(j+seed))*Math.min(1,28*(t-start)+.02,28*(end-t)+.01)
    left.push([xy[0]-dy*r/len,xy[1]+dx*r/len]);right.push([xy[0]+dy*r/len,xy[1]-dx*r/len])
   }
   prev=xy
 }
 if(left.length>1)path(c,'M'+left.concat(right.reverse()).join('L')+'Z')
}
function scrawl(x,y,w,h,ang,seed,c,width){
 let pts=[[0,0]]
 for(let i=1;i<11;i++)pts.push([(rand(seed+i)-.45)*w,(rand(seed+31+i)-.5)*h])
 local(x,y,ang,1,1,()=>brush(pts,width,c))
}
// Geometric lettering in cap-height units. Single-storey a and g, circular bowls.
const bowl='M70 72 A30 30 0 1 1 10 72 A30 30 0 1 1 70 72 Z'
const arch='M10 70 C10 33 64 28 64 68 V112'
const alphabet={
 h:[74,'M10 0V112 '+arch],n:[74,'M10 32V112 '+arch],
 a:[81,bowl+'M71 32V112'],d:[81,bowl+'M71 0V112'],b:[81,bowl+'M10 0V112'],
 o:[82,bowl],g:[81,bowl+' M71 32V108 C71 142 28 149 12 126'],
 e:[80,'M71 91 C53 116 10 106 10 72 C10 31 70 29 70 69 H12'],
 c:[78,'M69 59 C55 27 10 42 10 72 C10 104 55 115 69 85'],
 w:[112,'','M0 32H22L34 86 46 32H66L78 86 90 32H112L91 112H66L56 66 45 112H21Z'],
 m:[118,'M10 32V112 M10 64C10 34 59 33 59 64V112 M59 64C59 33 108 33 108 64V112'],
 u:[74,'M64 32V112 M64 74C64 113 10 113 10 79V32'],
 y:[80,'M10 33L41 107 M71 33L39 115Q29 143 7 133'],
 t:[48,'M19 9V85Q19 105 46 102 M0 42H46'],r:[47,'M10 32V112 M10 68Q16 39 46 42'],
 i:[20,'M10 32V112'],j:[23,'M12 32V115Q12 139 -12 134'],l:[20,'M10 0V112'],
 s:[68,'M55 54 C46 30 4 40 11 60 C16 74 59 69 57 91 C55 110 16 109 9 90'],
 '’':[21,'','M1 12Q1 -2 13 0 Q31 3 10 43H3L10 23Q1 22 1 12'],
 '?':[68,'M9 30C11 0 61 1 59 31 C58 52 33 51 33 77'],
 '.':[21,''],' ':[26,''],L:[65,'M10 0V102H65'],O:[112,'M102 56A46 46 0 1 1 10 56A46 46 0 1 1 102 56Z'],
 V:[102,'','M0 0H24L51 83 78 0H102L63 112H39Z'],E:[71,'M70 10H10V102H70 M12 55H62']
}
function type(s,x,y,w,h,c=black,weight=20){
 const gap=6, measure=ch=>alphabet[ch]?alphabet[ch][0]+gap:76
 const total=[...s].reduce((a,ch)=>a+measure(ch),-gap)
 if(!s)return
 local(x,y,0,w/total,h/112,()=>{
  ctx.lineJoin='miter'
  for(let ch of s){
    let g=alphabet[ch]
    if(!g){ctx.font='bold 148px Arial';ctx.fillStyle=c;ctx.fillText(ch,0,112,70)}
    else {
     if(g[1])path(c,g[1],ch==='s'||ch==='e'?weight*.87:weight)
     if(g[2])path(c,g[2])
     if('ij.?'.includes(ch))dot(c,ch==='?'?33:g[0]/2,'ij'.includes(ch)?10:102,11)
    }
    ctx.translate(measure(ch),0)
  }
 })
}
function cursor(x,y,w,h,c){rect(c,x-w,y-h/2,w,h)}
